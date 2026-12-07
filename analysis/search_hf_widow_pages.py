"""Search every page-level pension row and compare matches by archival file ID."""

import argparse
import collections
import json
from pathlib import Path

import pyarrow.compute as pc
import pyarrow.parquet as pq

from search_hf_widow_files import CLAIM, TEXT_FIELDS, WIDOW


COLUMNS = ("NAID", "title", "naraURL", "pageObjectId", "pageNumber", "pageLink", *TEXT_FIELDS)


def find_matches(batch):
    title = batch.column("title")
    claim = pc.fill_null(pc.match_substring_regex(title, CLAIM.pattern, ignore_case=True), False)
    widow_title = pc.fill_null(pc.match_substring_regex(title, WIDOW.pattern, ignore_case=True), False)
    widow_fields = [pc.fill_null(
        pc.match_substring_regex(batch.column(name), WIDOW.pattern, ignore_case=True), False
    ) for name in TEXT_FIELDS]
    widow_page = widow_fields[0]
    for field in widow_fields[1:]:
        widow_page = pc.or_(widow_page, field)
    keep = pc.or_(pc.or_(claim, widow_title), widow_page)
    return batch.filter(keep).to_pylist()


def retain_hit(matches, row):
    file_id = row["NAID"]
    title = row["title"] or ""
    item = matches.setdefault(file_id, {
        "naid": file_id, "title": title, "file_url": row["naraURL"],
        "w_claim_text": None, "widow_in_title": False,
        "widow_pages": set(), "widow_examples": [],
    })
    if not item["w_claim_text"] and (claim := CLAIM.search(title)):
        item["w_claim_text"] = claim[0]
    if WIDOW.search(title):
        item["widow_in_title"] = True
    for field in TEXT_FIELDS:
        raw = row[field] or ""
        if "widow" not in raw.lower() or not (match := WIDOW.search(raw)):
            continue
        page_id = row["pageObjectId"] or row["pageNumber"] or row["pageLink"]
        if page_id not in item["widow_pages"]:
            item["widow_pages"].add(page_id)
            if len(item["widow_examples"]) < 3:
                excerpt = raw[max(0, match.start() - 90):match.end() + 130]
                item["widow_examples"].append({
                    "field": field, "page": row["pageNumber"],
                    "url": row["pageLink"], "excerpt": " ".join(excerpt.split()),
                })
        break


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--manifest", type=Path, required=True)
    parser.add_argument("--shards", type=Path, required=True)
    parser.add_argument("--file-search", type=Path, required=True)
    parser.add_argument("--output", type=Path, required=True)
    args = parser.parse_args()
    summary_path = args.output.with_suffix(".summary.json")
    if args.output.exists() or summary_path.exists():
        parser.error("Output already exists")
    manifest = json.loads(args.manifest.read_text())
    if manifest.get("pending") or manifest.get("failed") or not manifest["parquet_files"]:
        parser.error("The full Parquet manifest is unavailable")
    shards = []
    for info in manifest["parquet_files"]:
        path = args.shards / info["filename"]
        if path.stat().st_size != info["size"]:
            parser.error(f"Unexpected size for {path.name}")
        shards.append((info, pq.ParquetFile(path)))

    with args.file_search.open(encoding="utf-8") as source:
        prior = {item["naid"]: item for item in map(json.loads, source)}
    all_ids = set()
    matches = {}
    shard_results = []
    pages_searched = 0
    missing_id_rows = 0
    for info, parquet in shards:
        shard_count = 0
        for batch in parquet.iter_batches(columns=COLUMNS, batch_size=2048):
            shard_count += batch.num_rows
            ids = batch.column("NAID")
            missing_id_rows += ids.null_count + (pc.sum(pc.equal(ids, "")).as_py() or 0)
            all_ids.update(file_id for file_id in pc.unique(ids).to_pylist() if file_id)
            for row in find_matches(batch):
                if row["NAID"]:
                    retain_hit(matches, row)
        if shard_count != parquet.metadata.num_rows:
            raise ValueError(f"Incomplete scan of {info['filename']}")
        pages_searched += shard_count
        shard_results.append({"file": info["filename"], "url": info["url"], "rows": shard_count})
        print(f"{info['filename']}: {pages_searched:,} page rows searched", flush=True)

    matches = {file_id: item for file_id, item in matches.items()
               if item["w_claim_text"] or item["widow_in_title"] or item["widow_pages"]}
    categories = collections.Counter()
    new_categories = collections.Counter()
    with args.output.open("x", encoding="utf-8") as output:
        for file_id in sorted(matches, key=int):
            item = matches[file_id]
            item["widow_page_count"] = len(item.pop("widow_pages"))
            widow = item["widow_in_title"] or item["widow_page_count"]
            claim = item["w_claim_text"]
            category = "both" if claim and widow else "w_prefix_only" if claim else "widow_only"
            item["match"] = category
            item["in_file_level_matches"] = file_id in prior
            categories[category] += 1
            if file_id not in prior:
                new_categories[category] += 1
            output.write(json.dumps(item, ensure_ascii=False) + "\n")
    summary = {
        "dataset": "RevolutionCrossroads/nara_revolutionary_war_pension_files",
        "shards": shard_results,
        "page_rows_searched": pages_searched,
        "page_rows_without_file_id": missing_id_rows,
        "distinct_archival_file_ids": len(all_ids),
        "matching_file_ids": len(matches),
        "match_categories": dict(categories),
        "previous_file_level_matches": len(prior),
        "matched_in_both_searches": len(matches.keys() & prior.keys()),
        "matches_added_by_page_search": len(matches.keys() - prior.keys()),
        "added_by_page_search_by_category": dict(new_categories),
        "previous_matches_not_flagged_by_page_search": len(prior.keys() - matches.keys()),
        "previous_matching_file_ids_absent_from_page_dataset": len(prior.keys() - all_ids),
        "union_of_both_searches": len(matches.keys() | prior.keys()),
        "rules": {"w_prefix_in_title": CLAIM.pattern, "widow_word": WIDOW.pattern,
                  "widow_fields": ["title", *TEXT_FIELDS]},
    }
    with summary_path.open("x", encoding="utf-8") as output:
        json.dump(summary, output, indent=2)
    print(json.dumps({key: val for key, val in summary.items() if key != "shards"}, indent=2))


if __name__ == "__main__":
    main()
