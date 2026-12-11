"""Search the Hugging Face file-level pension corpus and retain file-level leads."""

import argparse
import collections
import json
import re
from pathlib import Path

import pyarrow.parquet as pq


CLAIM = re.compile(r"\bfiles?\s*[:#]?\s*W\s*[-.#:]?\s*\d[\d,]*", re.I)
WIDOW = re.compile(r"\bwidow\b", re.I)
NAID = re.compile(rb'^\s*\{\s*"NAID"\s*:\s*"?(\d+)')
TEXT_FIELDS = ("RevX_OCR_text", "fs_extractedText", "transcriptionText")
COLUMNS = ("NAID", "title", "naraURL", "pageNumber", "pageLink", *TEXT_FIELDS)


def widow_hits(record):
    hits = {}
    if match := WIDOW.search(record["title"] or ""):
        hits[None] = ("title", match.string)
    for field in TEXT_FIELDS:
        for index, raw in enumerate(record[field] or []):
            if index in hits or not raw or "widow" not in raw.lower():
                continue
            if match := WIDOW.search(raw):
                excerpt = raw[max(0, match.start() - 90):match.end() + 130]
                hits[index] = (field, " ".join(excerpt.split()))
    return hits


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--manifest", type=Path, required=True)
    parser.add_argument("--shards", type=Path, required=True)
    parser.add_argument("--previous", type=Path, required=True)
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
            parser.error(f"Unexpected file size for {path.name}")
        shards.append((info, pq.ParquetFile(path)))

    with args.previous.open("rb") as source:
        previous_ids = {match[1].decode() for line in source if (match := NAID.match(line))}

    coverage = collections.Counter()
    categories = collections.Counter()
    new_categories = collections.Counter()
    matched_ids = set()
    seen = set()
    shard_results = []
    with args.output.open("x", encoding="utf-8") as output:
        for info, parquet in shards:
            shard_count = 0
            for batch in parquet.iter_batches(columns=COLUMNS, batch_size=128):
                for record in batch.to_pylist():
                    shard_count += 1
                    file_id = record["NAID"]
                    if not file_id or file_id in seen:
                        raise ValueError(f"Missing or repeated NAID: {file_id!r}")
                    seen.add(file_id)
                    title = record["title"] or ""
                    claim = CLAIM.search(title)
                    hits = widow_hits(record)
                    if not hits and not claim:
                        continue
                    category = "both" if claim and hits else "w_prefix_only" if claim else "widow_only"
                    categories[category] += 1
                    matched_ids.add(file_id)
                    if file_id not in previous_ids:
                        new_categories[category] += 1
                    page_numbers = record["pageNumber"] or []
                    page_links = record["pageLink"] or []
                    pages = sorted(page for page in hits if page is not None)
                    snippets = []
                    for index in ([None] if None in hits else []) + pages[:3]:
                        field, excerpt = hits[index]
                        number = page_numbers[index] if index is not None and index < len(page_numbers) else None
                        url = page_links[index] if index is not None and index < len(page_links) else record["naraURL"]
                        snippets.append({"field": field, "page": number, "url": url, "excerpt": excerpt})
                    output.write(json.dumps({
                        "naid": file_id, "title": title, "file_url": record["naraURL"],
                        "match": category, "w_claim_text": claim[0] if claim else None,
                        "in_previous_extract": file_id in previous_ids,
                        "widow_page_count": len(pages), "widow_examples": snippets,
                    }, ensure_ascii=False) + "\n")
            if shard_count != parquet.metadata.num_rows:
                raise ValueError(f"Incomplete scan of {info['filename']}")
            coverage["files_searched"] += shard_count
            shard_results.append({"file": info["filename"], "url": info["url"], "rows": shard_count})
            print(f"{info['filename']}: {coverage['files_searched']:,} files searched", flush=True)

    summary = {
        "dataset": "RevolutionCrossroads/nara_revolutionary_war_pension_files_PDFs",
        "shards": shard_results,
        "files_searched": coverage["files_searched"],
        "matches": len(matched_ids),
        "match_categories": dict(categories),
        "previous_extract_ids": len(previous_ids),
        "previous_extract_ids_present_in_dataset": len(seen & previous_ids),
        "matches_already_in_previous_extract": len(matched_ids & previous_ids),
        "matches_outside_previous_extract": len(matched_ids - previous_ids),
        "outside_previous_extract_by_category": dict(new_categories),
        "rules": {"w_prefix_in_title": CLAIM.pattern, "widow_word": WIDOW.pattern,
                  "widow_fields": ["title", *TEXT_FIELDS]},
    }
    with summary_path.open("x", encoding="utf-8") as output:
        json.dump(summary, output, indent=2)
    print(json.dumps({k: v for k, v in summary.items() if k not in {"shards", "rules"}}, indent=2))


if __name__ == "__main__":
    main()
