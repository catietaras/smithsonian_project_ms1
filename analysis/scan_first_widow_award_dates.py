"""Find widow pension declaration and certificate evidence in each plotted file."""

import argparse
from collections import defaultdict
from concurrent.futures import ThreadPoolExecutor
from datetime import date
import json
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parents[1]
COHORT = ROOT / "sites/pension-delay-story/dist/assets/screened-pension-gaps.json"
FIELDS = ("RevX_OCR_text", "fs_extractedText", "transcriptionText")
COLUMNS = ("NAID", "pageNumber", "pageLink", "pageImageURL", *FIELDS)
MONTH = r"(?:jan(?:uary|y)?|feb(?:ruary|r?y)?|mar(?:ch|h)?|apr(?:il|l)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust|t)?|sep(?:t(?:ember|r)?)?|oct(?:ober|r)?|nov(?:ember|r)?|dec(?:ember|r)?)"
DAY = r"(?:0?[1-9]|[12][0-9]|3[01])"
ORDINAL = r"\s*(?:st|nd|rd|th|d)?"
YEAR = r"(?:17|18|19)\d{2}"
SEP = r"[\s.,;:—/-]{1,12}"
DATE = rf"\b(?:{MONTH}{SEP}{DAY}{ORDINAL}{SEP}{YEAR}|{DAY}{ORDINAL}(?:\s+day)?(?:\s+of)?{SEP}{MONTH}{SEP}{YEAR})\b"
DATE_PART = re.compile(r"[a-z]+|\d+", re.I)
MONTHS = {abbr: index for index, abbr in enumerate("jan feb mar apr may jun jul aug sep oct nov dec".split(), 1)}
JOIN = r"[\s.,;:—/-]*(?:(?:on|as of|the|this)\s+){0,3}"
APPLICATION = [
    re.compile(rf"(?P<date>{DATE})[^.;]{{0,120}}?\b(?:personally\s+appeared|appeared\s+(?:before|in))\b", re.I),
    re.compile(rf"\b(?:application|declaration|claim)(?:\s+for\s+(?:(?:a|her|widow'?s)\s+)?pension)?\s+(?:(?:was|is|had been)\s+)?(?:filed|made|received|dated|presented|submitted|sworn|executed){JOIN}(?P<date>{DATE})", re.I),
]
CERTIFICATE = [
    re.compile(rf"\b(?:certificate(?:\s+of\s+pension)?|pension\s+certificate)(?:\s+(?:no\.?|number)\s*[\d,.]+)?[\s.,;:-]+(?:(?:was|is|has been|had been)\s+)?(?:issued|dated|granted){JOIN}(?P<date>{DATE})", re.I),
    re.compile(rf"\b(?:issued|granted)\s+(?:(?:her|the)\s+)?(?:pension certificate|certificate of pension){JOIN}(?P<date>{DATE})", re.I),
]
PENSION = re.compile(r"\b(?:pension|half[ -]pay|annuity)\b", re.I)
WIDOW = re.compile(r"\b(?:widow|widowhood|relict)\b", re.I)
AWARD = re.compile(r"inscribed.{0,40}\broll|on the (?:pension )?roll|per annum|at the rate|certificate of pension", re.I)
LATER_AWARD = re.compile(r"\b(?:renew(?:al|ed)|restor(?:ation|ed)|reissu(?:e|ed)|revised|increase(?:d)?|superseded|duplicate|cancelled|canceled)\b", re.I)
WIDOW_NAME = re.compile(r"\b([a-z]{2,}(?:\s+[a-z]{2,}){1,2})\s*,?\s*(?:is\s+the\s+|the\s+)?widow\s+of\b", re.I)


def parse(raw):
    tokens = DATE_PART.findall(raw.casefold())
    month = next((MONTHS[token[:3]] for token in tokens if token[:3] in MONTHS), None)
    numeric = [int(token) for token in tokens if token.isdigit()]
    if month and len(numeric) == 2 and 1775 <= numeric[1] <= 1910:
        try:
            return date(numeric[1], month, numeric[0]).isoformat()
        except ValueError:
            return None


def collect(raw, field, row):
    text = " ".join(raw.split())
    if not WIDOW.search(text) or not PENSION.search(text):
        return
    page = row["pageNumber"]
    for patterns, kind in ((APPLICATION, "application"), (CERTIFICATE, "certificate")):
        for index, pattern in enumerate(patterns):
            for match in pattern.finditer(text):
                when = parse(match["date"])
                if not when:
                    continue
                left = text[max(0, match.start() - 650):match.start()]
                right = text[match.end():match.end() + 1100]
                if kind == "application":
                    local = (left[-220:] + match[0] + right).casefold()
                    if "declaration" not in local and index == 0:
                        continue
                    if "widow" not in local or not PENSION.search(local):
                        continue
                    if "bounty land" in right[:400].casefold() and "pension" not in right[:650].casefold():
                        continue
                else:
                    local = left + match[0] + right[:240]
                    if not WIDOW.search(local) or not AWARD.search(local):
                        continue
                yield {
                    "kind": kind, "date": when, "page": page,
                    "source": row["pageLink"], "field": field,
                    "revision_signal": kind == "certificate" and bool(LATER_AWARD.search(left[-260:] + match[0] + right[:160])),
                    "context": local,
                }


def scan(shard, ids):
    import pyarrow.compute as pc
    import pyarrow.parquet as pq

    covered = defaultdict(int)
    found = defaultdict(list)
    metadata = defaultdict(dict)
    for batch in pq.ParquetFile(shard).iter_batches(columns=COLUMNS, batch_size=2048):
        covered_rows = batch.filter(pc.is_in(batch.column("NAID"), value_set=ids))
        for row in covered_rows.to_pylist():
            file_id = row["NAID"]
            covered[file_id] += 1
            if row["pageImageURL"]:
                metadata[file_id][row["pageNumber"]] = row["pageImageURL"]
            seen = set()
            for field in FIELDS:
                raw = row[field]
                if not raw or raw in seen:
                    continue
                seen.add(raw)
                found[file_id].extend(collect(raw, field, row))
    print(f"{shard.name}: {len(covered):,} cohort files, {sum(covered.values()):,} pages", flush=True)
    return covered, found, metadata


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("shards", type=Path)
    parser.add_argument("output", type=Path)
    args = parser.parse_args()

    import pyarrow as pa

    cohort = json.loads(COHORT.read_text())["records"]
    expected = {str(row["archive_id"]) for row in cohort}
    assert len(expected) == 8368
    ids = pa.array(sorted(expected))
    covered = defaultdict(int)
    found = defaultdict(list)
    image_urls = defaultdict(dict)
    with ThreadPoolExecutor(max_workers=4) as executor:
        for pages, evidence, images in executor.map(lambda shard: scan(shard, ids), sorted(args.shards.glob("*.parquet"))):
            for file_id, count in pages.items():
                covered[file_id] += count
            for file_id, entries in evidence.items():
                found[file_id].extend(entries)
            for file_id, entry in images.items():
                image_urls[file_id].update(entry)
    if set(covered) != expected:
        raise ValueError(f"Uncovered cohort files: {sorted(expected - set(covered))}")
    print(f"Checked {len(covered):,} files and {sum(covered.values()):,} page records.", flush=True)
    with args.output.open("w") as report:
        json.dump({"pages": dict(covered), "evidence": found, "image_urls": image_urls}, report)


if __name__ == "__main__":
    main()
