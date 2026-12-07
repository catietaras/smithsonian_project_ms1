"""Count dated language in widow-file candidates, keeping page-linked review leads."""

import argparse
import collections
import json
import re
from pathlib import Path

import pyarrow as pa
import pyarrow.compute as pc
import pyarrow.parquet as pq

from build_payment_evidence_review import MONTH, parse_historical_date
from search_hf_widow_files import TEXT_FIELDS


YEAR = r"(?:17\d{2}|18\d{2}|190\d|1910)"
MONTH = rf"(?:{MONTH}|Jan['’]?y|Feb['’]?y|Apr['’]?l|Aug['’]?t|Sept['’]?r|Oct['’]?r|Nov['’]?r|Dec['’]?r)"
ORDINAL = (r"(?:[1-9]|[12]\d|3[01])\s*(?:st|nd|rd|th)?|"
           r"(?:twenty[ -]|thirty[ -])?(?:first|second|third|fourth|fifth|sixth|"
           r"seventh|eighth|ninth)|tenth|eleventh|twelfth|thirteenth|fourteenth|"
           r"fifteenth|sixteenth|seventeenth|eighteenth|nineteenth|twentieth|thirtieth")
DATE = rf"\b(?:{MONTH}[.'’]?\s+(?:{ORDINAL})\s*[,./]?\s*{YEAR}|(?:{ORDINAL})\s+(?:(?:day\s+)?of\s+)?{MONTH}[.'’]?\s*,?\s*{YEAR})\b"
DATE_CUE = re.compile(r"[0-9]{4}")
BETWEEN = r"\s*(?:\([^)\n]{1,30}\)\s*)?(?:[:,]\s*)?(?:(?:the|on|dated|this)\s+){0,3}"
ACT_JOIN = r"(?:\s+(?:of|approved|passed|dated|on|the)){0,5}\s*[,;:]?\s*"
DETECTORS = {
    "eligibility": [
        rf"\b(?:became|was first|is first)\s+(?:eligible for|entitled to)\s+(?:a |her |the )?pension\s+(?:on|from|as of)\s+(?:the\s+)?(?P<date>{DATE})",
        rf"\b(?:entitl\w+|eligibl\w+|qualifi\w+)\b[^;]{{0,100}}?\b(?:under|by virtue of|pursuant to|by)\s+(?:the\s+)?(?:act|law|resolution)(?:\s+of congress)?{ACT_JOIN}(?P<date>{DATE})",
        rf"\b(?:declaration|application)\b[^;]{{0,90}}?\b(?:to obtain|claiming|for)\s+(?:the\s+)?benefit\w*\s+of\s+(?:the\s+)?(?:provision\w*\s+(?:made\s+)?by\s+the\s+)?(?:act|law)(?:\s+of congress)?{ACT_JOIN}(?P<date>{DATE})",
    ],
    "application": [
        rf"\b(?:application|claim)(?:\s+for\s+(?:(?:a|her|widow'?s)\s+)?pension)?\s+(?:(?:was|is|had been)\s+)?(?:filed|made|received|dated|presented|submitted){BETWEEN}(?P<date>{DATE})",
        rf"\bapplied\s+for\s+(?:(?:a|her|the|widow'?s)\s+)?pension{BETWEEN}(?P<date>{DATE})",
        rf"\b(?:declaration|application)\s+(?:was\s+)?(?:sworn|executed|dated|made){BETWEEN}(?P<date>{DATE})",
        rf"\b(?:on\s+)?(?:this\s+|the\s+)(?P<date>{DATE})[^;]{{0,160}}?\b(?:personally\s+appeared|appeared\s+(?:before|in))",
    ],
    "certificate": [
        rf"\b(?:certificate(?:\s+of\s+pension)?|pension\s+certificate)(?:\s+(?:no\.?|number)\s*[\d,.]+)?\s+(?:(?:was|is|had been)\s+)?(?:issued|dated|granted){BETWEEN}(?P<date>{DATE})",
        rf"\b(?:issued|dated|granted)\s+(?:the\s+)?(?:pension\s+certificate|certificate\s+of\s+pension){BETWEEN}(?P<date>{DATE})",
    ],
    "first_payment": [
        rf"\bfirst\s+(?:pension\s+)?payment\s+(?:(?:was|had been)\s+)?(?:made|received|paid){BETWEEN}(?P<date>{DATE})",
        rf"\b(?:made|received|got)\s+(?:her\s+|the\s+|my\s+)?first\s+(?:pension\s+)?payment{BETWEEN}(?P<date>{DATE})",
        rf"\b(?:was\s+first\s+paid|first\s+received\s+(?:(?:her|my|a|the)\s+)?pension){BETWEEN}(?P<date>{DATE})",
        rf"\b(?P<date>{DATE})\s*[:,]?\s+(?:she\s+|i\s+)?(?:received|made)\s+(?:her\s+|my\s+|the\s+)?first\s+(?:pension\s+)?payment\b",
    ],
    "benefit_start": [
        rf"\b(?:to\s+commence|commenc(?:ed|ing|es)|pension\s+(?:to\s+be\s+)?(?:paid|payable)\s+from){BETWEEN}(?P<date>{DATE})",
    ],
    "scheduled_first_payment": [
        rf"\bfirst\s+(?:pension\s+)?payment(?:\s+on\s+this\s+certificate)?\s+(?:will|shall|is\s+to)\s+be\s+made{BETWEEN}(?P<date>{DATE})",
    ],
}
PATTERNS = {name: [re.compile(p, re.I) for p in rules] for name, rules in DETECTORS.items()}
FOUR = ("eligibility", "application", "certificate", "first_payment")
WORDS = {
    "eligibility": ("entitl", "eligibl", "qualifi", "benefit"),
    "application": ("appl", "claim", "declaration", "appeared"),
    "certificate": ("certificate",),
    "first_payment": ("first",),
    "benefit_start": ("commenc", "paid from", "payable from"),
    "scheduled_first_payment": ("payment",),
}
GATE = r"entitl|eligibl|qualifi|benefit|appl|claim|declaration|appeared|certificate|first|commenc|paid from|payable from|payment"
SPACE = re.compile(r"\s+")
PAGE_FIELDS = ("NAID", "pageNumber", "pageLink", *TEXT_FIELDS)


def detect(raw, field, row, hits):
    normalized = SPACE.sub(" ", raw)
    lowered = normalized.lower()
    for name, patterns in PATTERNS.items():
        if not any(word in lowered for word in WORDS[name]):
            continue
        if len(hits.get(name, ())) >= 2:
            continue
        for index, pattern in enumerate(patterns):
            match = pattern.search(normalized)
            if not match:
                continue
            date = match["date"]
            # A hearing date is an application lead only in a widow pension declaration.
            if name == "application" and index == 3:
                following = lowered[match.end():match.end() + 1150]
                if not all(word in following for word in ("widow", "declaration")):
                    continue
                if not any(word in following for word in ("pension", "act of congress")):
                    continue
            # Avoid counting statutory or scheduled instructions as receipt.
            if name == "first_payment":
                preceding = lowered[max(0, match.start() - 35):match.start()]
                if re.search(r"\b(?:until|when|before|if|shall|will|would|should|may|never|not)\b", preceding):
                    continue
            items = hits.setdefault(name, [])
            if any(item["page"] == row["pageNumber"] for item in items):
                break
            parsed = parse_historical_date(date)
            items.append({
                "date_text": date, "date_iso": parsed.date().isoformat() if parsed else None,
                "page": row["pageNumber"], "url": row["pageLink"], "text_field": field,
                "rule": ("dated_personal_entitlement" if index == 0 else "dated_law_cited")
                if name == "eligibility" else name,
                "excerpt": normalized[max(0, match.start() - 75):match.end() + 100],
            })
            break


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--manifest", type=Path, required=True)
    parser.add_argument("--shards", type=Path, required=True)
    parser.add_argument("--candidates", type=Path, required=True)
    parser.add_argument("--output", type=Path, required=True)
    args = parser.parse_args()
    summary_path = args.output.with_suffix(".summary.json")
    if args.output.exists() or summary_path.exists():
        parser.error("Output already exists")
    manifest = json.loads(args.manifest.read_text())
    if manifest.get("pending") or manifest.get("failed") or not manifest["parquet_files"]:
        parser.error("The full Parquet manifest is unavailable")
    shards = []
    for item in manifest["parquet_files"]:
        path = args.shards / item["filename"]
        if path.stat().st_size != item["size"]:
            parser.error(f"Unexpected size for {path.name}")
        shards.append((path.name, pq.ParquetFile(path)))
    with args.candidates.open(encoding="utf-8") as f:
        candidates = {row["naid"]: row["title"] for row in map(json.loads, f)}
    covered = set()
    leads = collections.defaultdict(dict)
    rows_total = rows_candidates = 0
    for name, parquet in shards:
        for batch in parquet.iter_batches(columns=PAGE_FIELDS, batch_size=2048):
            rows_total += batch.num_rows
            ids = batch.column("NAID").to_pylist()
            # Rows are clustered by file. Skip other files before scanning text.
            keep = [file_id in candidates for file_id in ids]
            covered.update(file_id for file_id, included in zip(ids, keep) if included)
            if not any(keep):
                continue
            batch = batch.filter(pa.array(keep))
            rows_candidates += batch.num_rows
            text_gate = pc.fill_null(pc.match_substring_regex(batch.column(TEXT_FIELDS[0]), GATE, ignore_case=True), False)
            for field in TEXT_FIELDS[1:]:
                field_gate = pc.fill_null(pc.match_substring_regex(batch.column(field), GATE, ignore_case=True), False)
                text_gate = pc.or_(text_gate, field_gate)
            for row in batch.filter(text_gate).to_pylist():
                hits = leads[row["NAID"]]
                seen_text = set()
                for field in TEXT_FIELDS:
                    raw = row[field]
                    if raw and raw not in seen_text and DATE_CUE.search(raw):
                        detect(raw, field, row, hits)
                        seen_text.add(raw)
        print(f"{name}: {rows_total:,} page rows passed; {len(covered):,} candidate files reached", flush=True)
    if covered != candidates.keys():
        raise ValueError("Some candidate file IDs were not found")

    exact = collections.Counter()
    counts = collections.Counter()
    per_date = collections.Counter()
    supplemental = collections.Counter()
    with args.output.open("x", encoding="utf-8") as out:
        for fid, title in candidates.items():
            hits = leads.get(fid, {})
            fields = [name for name in FOUR if hits.get(name)]
            exact[" + ".join(fields) or "none"] += 1
            counts[len(fields)] += 1
            per_date.update(fields)
            supplemental.update(name for name in ("benefit_start", "scheduled_first_payment") if name in hits)
            if any(item["rule"] == "dated_personal_entitlement" for item in hits.get("eligibility", [])):
                supplemental["explicit_personal_eligibility_date"] += 1
            if hits:
                out.write(json.dumps({"naid": fid, "title": title, "fields": fields, "evidence": hits},
                                     ensure_ascii=False) + "\n")
    summary = {
        "eligible_search_pool": len(candidates), "candidate_files_searched": len(covered),
        "total_page_rows_traversed": rows_total, "page_rows_in_candidates": rows_candidates,
        "files_by_date_count": dict(sorted(counts.items())), "files_by_field": dict(per_date),
        "exact_combinations": dict(exact), "supplemental": dict(supplemental),
        "unit": "candidate archival file with dated text; source review and cross-event linkage pending",
        "eligibility_definition": "dated eligibility or claim language linked to a dated law, not the benefit start",
    }
    with summary_path.open("x", encoding="utf-8") as f:
        json.dump(summary, f, indent=2)
    print(json.dumps(summary, indent=2))


if __name__ == "__main__":
    main()
