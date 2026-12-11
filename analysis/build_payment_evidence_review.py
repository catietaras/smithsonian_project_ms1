#!/usr/bin/env python3
"""Build a conservative, page-level review queue for pension payment evidence.

The script searches full-file OCR for primary W pension files.  It does not
assert that an OCR match is an actual payment date: all results remain pending
visual verification against the linked source page.
"""

from __future__ import annotations

import argparse
import csv
import json
import re
from collections import Counter, defaultdict
from datetime import datetime
from pathlib import Path


ACTUAL_FIRST_PATTERNS = [
    re.compile(r"\b(?:made|received)\s+the\s+first\s+(?:pension\s+)?payment\b", re.I),
    re.compile(r"\bfirst\s+(?:pension\s+)?payment\s+(?:was\s+)?made\b", re.I),
    re.compile(r"\bfirst\s+(?:was\s+)?paid\b", re.I),
    re.compile(r"\bpayment\s+(?:was\s+)?commenced\b", re.I),
    re.compile(r"\bcommenced\s+(?:her|his|the)?\s*payments?\b", re.I),
]
SCHEDULED_FIRST_PATTERNS = [
    re.compile(r"\bfirst\s+(?:pension\s+)?payment\s+(?:on\s+this\s+certificate\s+)?(?:will|shall)\s+be\s+made\b", re.I),
    re.compile(r"\bfirst\s+(?:pension\s+)?payment\s+(?:is\s+)?to\s+be\s+made\b", re.I),
]
OTHER_FIRST_PATTERNS = [
    re.compile(r"\bfirst\s+(?:pension\s+)?payment\b", re.I),
    re.compile(r"\bon\s+the\s+first\s+payment\b", re.I),
]
FINAL_PATTERNS = [
    re.compile(r"\bfinal\s+(?:pension\s+)?payment\b", re.I),
    re.compile(r"\blast\s+(?:pension\s+)?payment\b", re.I),
    re.compile(r"\blast\s+paid\b", re.I),
    re.compile(r"\bpaid\s+to\s+(?:the\s+)?date\b", re.I),
    re.compile(r"\bfinal\s+voucher\b", re.I),
]
ARREARS_PATTERNS = [
    re.compile(r"\barrear(?:s|ages)?\b", re.I),
]
GENERIC_PATTERNS = [
    re.compile(r"\bpayments?\b", re.I),
    re.compile(r"\bpaid\b", re.I),
    re.compile(r"\breceived\b", re.I),
    re.compile(r"\breceipt\b", re.I),
    re.compile(r"\bvoucher\b", re.I),
]
ROUTING_PATTERNS = [
    re.compile(r"\bsent\s+to\b", re.I),
    re.compile(r"\bpayable\s+to\b", re.I),
]

MONTH = r"(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:t(?:ember)?)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)"
DATE_TEXT = rf"{MONTH}\.?\s+\d{{1,2}}(?:st|nd|rd|th)?[,]?\s+\d{{4}}|\d{{1,2}}(?:st|nd|rd|th)?\s+(?:day\s+of\s+)?{MONTH}\.?[,]?\s+\d{{4}}"
DATE_RE = re.compile(rf"\b(?:{DATE_TEXT})\b", re.I)
ACTUAL_PAYMENT_DATE_PATTERNS = [
    re.compile(
        rf"(?P<phrase>\bfirst\s+(?:pension\s+)?payment\s+(?:was\s+)?made\s+(?:on\s+)?(?P<date>{DATE_TEXT}))",
        re.I,
    ),
    re.compile(
        rf"(?P<phrase>\b(?:made|received)\s+the\s+first\s+(?:pension\s+)?payment[^.\n]{{0,80}}?\bon\s+(?P<date>{DATE_TEXT}))",
        re.I,
    ),
    re.compile(
        rf"(?P<phrase>\bfirst\s+(?:was\s+)?paid\s+(?:on\s+)?(?P<date>{DATE_TEXT}))",
        re.I,
    ),
]
SCHEDULED_PAYMENT_DATE_PATTERNS = [
    re.compile(
        rf"(?P<phrase>\bfirst\s+(?:pension\s+)?payment[^.\n]{{0,60}}?\b(?:will|shall|is\s+to)\s+be\s+made\s+(?:on\s+)?(?P<date>{DATE_TEXT}))",
        re.I,
    ),
]
COMMENCEMENT_DATE_RE = re.compile(
    rf"\bcommenc(?:ing|ed|es?)\s+(?:on\s+)?(?P<date>{DATE_TEXT})",
    re.I,
)


def clean_text(value: str) -> str:
    return re.sub(r"\s+", " ", value or "").strip()


def parse_iso_date(value: str) -> datetime | None:
    value = (value or "").strip()
    if not value:
        return None
    try:
        return datetime.strptime(value[:10], "%Y-%m-%d")
    except ValueError:
        return None


def parse_historical_date(value: str) -> datetime | None:
    value = clean_text(value).replace("Sept.", "Sep").replace("Sept ", "Sep ")
    value = re.sub(r"(\d)(?:st|nd|rd|th)\b", r"\1", value, flags=re.I)
    value = re.sub(r"\bday of\s+", "", value, flags=re.I)
    value = value.replace(",", "").replace(".", "")
    for fmt in ("%B %d %Y", "%b %d %Y", "%d %B %Y", "%d %b %Y"):
        try:
            result = datetime.strptime(value, fmt)
            if 1775 <= result.year <= 1910:
                return result
        except ValueError:
            pass
    return None


def load_inventory(path: Path):
    inventory = {}
    with path.open(newline="", encoding="utf-8-sig") as handle:
        for row in csv.DictReader(handle):
            if row.get("is_primary_w_file", "").lower() == "true":
                inventory[row["file_id"]] = row
    return inventory


def load_cohort(path: Path):
    cohort = {}
    with path.open(newline="", encoding="utf-8-sig") as handle:
        for row in csv.DictReader(handle):
            cohort[row["file_id"]] = row
    return cohort


def load_cleaned_dates(path: Path, file_ids: set[str]):
    dates = defaultdict(lambda: {"commencement": set(), "certificate": set(), "widows": set(), "veterans": set()})
    with path.open(newline="", encoding="utf-8-sig") as handle:
        for row in csv.DictReader(handle):
            file_id = row.get("file_id", "")
            if file_id not in file_ids:
                continue
            if parse_iso_date(row.get("pension_commencement_date", "")):
                dates[file_id]["commencement"].add(row["pension_commencement_date"][:10])
            if parse_iso_date(row.get("certificate_issue_date", "")):
                dates[file_id]["certificate"].add(row["certificate_issue_date"][:10])
            if row.get("widow_name", "").strip():
                dates[file_id]["widows"].add(row["widow_name"].strip())
            if row.get("veteran_name", "").strip():
                dates[file_id]["veterans"].add(row["veteran_name"].strip())
    return dates


def all_matches(text: str):
    found = []
    for label, patterns in (
        ("actual first-payment language", ACTUAL_FIRST_PATTERNS),
        ("scheduled first-payment language", SCHEDULED_FIRST_PATTERNS),
        ("other first-payment reference", OTHER_FIRST_PATTERNS),
        ("final/later-payment language", FINAL_PATTERNS),
        ("arrears language", ARREARS_PATTERNS),
        ("generic payment language", GENERIC_PATTERNS),
        ("certificate-routing language", ROUTING_PATTERNS),
    ):
        for pattern in patterns:
            for match in pattern.finditer(text):
                found.append((match.start(), match.end(), label, match.group(0)))
    return sorted(found)


def classify(matches):
    labels = {m[2] for m in matches}
    if "actual first-payment language" in labels:
        return "Possible actual first-payment evidence"
    if "scheduled first-payment language" in labels:
        return "Scheduled first-payment date — not proof of receipt"
    if "other first-payment reference" in labels:
        return "Other first-payment reference"
    if "final/later-payment language" in labels:
        return "Final or later-payment evidence"
    if "arrears language" in labels and "generic payment language" in labels:
        return "Arrears/payment evidence"
    if "generic payment language" in labels:
        return "Generic payment mention"
    return "Certificate routing only"


def context_for_matches(text: str, matches, radius=260):
    if not matches:
        return ""
    start = max(0, min(m[0] for m in matches) - radius)
    end = min(len(text), max(m[1] for m in matches) + radius)
    return clean_text(text[start:end])


def linked_payment_date(text: str, category: str):
    patterns = ACTUAL_PAYMENT_DATE_PATTERNS if category == "Possible actual first-payment evidence" else SCHEDULED_PAYMENT_DATE_PATTERNS
    for pattern in patterns:
        match = pattern.search(text)
        if match:
            parsed = parse_historical_date(match.group("date"))
            if parsed:
                return parsed.strftime("%Y-%m-%d"), clean_text(match.group("phrase"))
    return "", ""


def same_page_commencement_date(text: str):
    match = COMMENCEMENT_DATE_RE.search(text)
    if not match:
        return "", ""
    parsed = parse_historical_date(match.group("date"))
    if not parsed:
        return "", ""
    return parsed.strftime("%Y-%m-%d"), clean_text(match.group(0))


def write_csv(path: Path, rows, fields):
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open("w", newline="", encoding="utf-8-sig") as handle:
        writer = csv.DictWriter(handle, fieldnames=fields, extrasaction="ignore")
        writer.writeheader()
        writer.writerows(rows)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--inventory", type=Path, required=True)
    parser.add_argument("--cohort", type=Path, required=True)
    parser.add_argument("--cleaned", type=Path, required=True)
    parser.add_argument("--jsonl", type=Path, required=True)
    parser.add_argument("--output-dir", type=Path, required=True)
    args = parser.parse_args()

    inventory = load_inventory(args.inventory)
    cohort = load_cohort(args.cohort)
    known = load_cleaned_dates(args.cleaned, set(inventory))
    evidence = []
    scanned_files = 0
    scanned_pages = 0

    with args.jsonl.open(encoding="utf-8") as handle:
        for line in handle:
            record = json.loads(line)
            file_id = str(record.get("NAID", ""))
            if file_id not in inventory:
                continue
            scanned_files += 1
            texts = record.get("RevX_OCR_text") or record.get("fs_extractedText") or []
            page_numbers = record.get("pageNumber") or []
            page_links = record.get("pageLink") or []
            image_links = record.get("pageImageURL") or []
            for index, raw_text in enumerate(texts):
                scanned_pages += 1
                text = raw_text or ""
                matches = all_matches(text)
                if not matches:
                    continue
                category = classify(matches)
                context = context_for_matches(text, matches)
                candidate_date, candidate_basis = linked_payment_date(context, category)
                same_page_commencement, same_page_commencement_basis = same_page_commencement_date(context)
                commencement_dates = sorted(known[file_id]["commencement"])
                certificate_dates = sorted(known[file_id]["certificate"])
                commencement_date = commencement_dates[0] if len(commencement_dates) == 1 else ""
                certificate_date = certificate_dates[0] if len(certificate_dates) == 1 else ""
                payment_dt = parse_iso_date(candidate_date)
                commencement_dt = parse_iso_date(commencement_date)
                certificate_dt = parse_iso_date(certificate_date)
                same_page_commencement_dt = parse_iso_date(same_page_commencement)
                commencement_gap = (payment_dt - commencement_dt).days if payment_dt and commencement_dt else ""
                certificate_gap = (payment_dt - certificate_dt).days if payment_dt and certificate_dt else ""
                recipient_scope = "Widow named in OCR context" if re.search(r"\bwidow\b", context, re.I) else "Recipient unclear — verify"
                first_date_usable = category == "Possible actual first-payment evidence" and bool(candidate_date)
                widow_gap_usable = first_date_usable and bool(same_page_commencement) and recipient_scope.startswith("Widow")
                same_page_gap = (payment_dt - same_page_commencement_dt).days if widow_gap_usable else ""
                chronology = ""
                if payment_dt and same_page_commencement_dt and payment_dt < same_page_commencement_dt:
                    chronology = "Payment candidate predates same-page commencement date"
                elif payment_dt and certificate_dt and payment_dt < certificate_dt:
                    chronology = "Payment candidate predates certificate date"
                date_join_flag = ""
                if same_page_commencement_dt and commencement_dt and abs((same_page_commencement_dt - commencement_dt).days) > 31:
                    date_join_flag = "Same-page commencement differs from cleaned commencement; do not combine without review"
                inv = inventory[file_id]
                co = cohort.get(file_id, {})
                evidence.append({
                    "claim_id": inv.get("claim_id", ""),
                    "file_id": file_id,
                    "file_title": inv.get("file_title", ""),
                    "widow_name_candidates": "; ".join(sorted(known[file_id]["widows"])),
                    "veteran_name_candidates": "; ".join(sorted(known[file_id]["veterans"])),
                    "page_number": page_numbers[index] if index < len(page_numbers) else index + 1,
                    "evidence_category": category,
                    "matched_cues": "; ".join(sorted({m[3].lower() for m in matches})),
                    "ocr_context": context,
                    "payment_date_candidate": candidate_date,
                    "payment_date_candidate_basis": candidate_basis,
                    "possible_actual_payment_date_extracted": "Yes — pending verification" if first_date_usable else "No",
                    "recipient_scope": recipient_scope,
                    "same_page_commencement_date_candidate": same_page_commencement,
                    "same_page_commencement_basis": same_page_commencement_basis,
                    "widow_first_payment_gap_calculable": "Yes — pending verification" if widow_gap_usable else "No",
                    "same_page_commencement_to_payment_days": same_page_gap,
                    "same_page_commencement_to_payment_years": round(same_page_gap / 365.2425, 2) if same_page_gap != "" else "",
                    "cleaned_pension_commencement_date": commencement_date,
                    "all_commencement_dates": "; ".join(commencement_dates),
                    "cleaned_certificate_issue_date": certificate_date,
                    "all_certificate_issue_dates": "; ".join(certificate_dates),
                    "cleaned_commencement_to_payment_days": commencement_gap if first_date_usable else "",
                    "cleaned_commencement_to_payment_years": round(commencement_gap / 365.2425, 2) if first_date_usable and commencement_gap != "" else "",
                    "cleaned_certificate_to_payment_days": certificate_gap if first_date_usable else "",
                    "cleaned_certificate_to_payment_years": round(certificate_gap / 365.2425, 2) if first_date_usable and certificate_gap != "" else "",
                    "date_join_flag": date_join_flag,
                    "chronology_flag": chronology,
                    "analysis_ready_rate_cohort": "Yes" if file_id in cohort else "No",
                    "annual_pension_amount": co.get("annual_amount_numeric", ""),
                    "source_page_url": page_links[index] if index < len(page_links) else "",
                    "source_image_url": image_links[index] if index < len(image_links) else "",
                    "manual_review_status": "Pending source-page verification",
                    "verified_first_payment_date": "",
                    "verification_note": "",
                })

    priority = {
        "Possible actual first-payment evidence": 0,
        "Scheduled first-payment date — not proof of receipt": 1,
        "Other first-payment reference": 2,
        "Arrears/payment evidence": 3,
        "Generic payment mention": 4,
        "Final or later-payment evidence": 5,
        "Certificate routing only": 6,
    }
    evidence.sort(key=lambda r: (priority[r["evidence_category"]], r["claim_id"], int(r["page_number"] or 0)))
    review_categories = {
        "Possible actual first-payment evidence",
        "Scheduled first-payment date — not proof of receipt",
        "Other first-payment reference",
        "Arrears/payment evidence",
    }
    review_evidence = [row for row in evidence if row["evidence_category"] in review_categories]
    evidence_fields = list(review_evidence[0].keys()) if review_evidence else []
    write_csv(args.output_dir / "w_payment_evidence_review.csv", review_evidence, evidence_fields)

    by_file = defaultdict(list)
    for row in review_evidence:
        by_file[row["file_id"]].append(row)
    file_summary = []
    for file_id, rows in by_file.items():
        inv = inventory[file_id]
        cats = Counter(row["evidence_category"] for row in rows)
        best = min(rows, key=lambda r: priority[r["evidence_category"]])
        dated_first = sum(1 for r in rows if r["possible_actual_payment_date_extracted"].startswith("Yes"))
        widow_gaps = sum(1 for r in rows if r["widow_first_payment_gap_calculable"].startswith("Yes"))
        file_summary.append({
            "claim_id": inv.get("claim_id", ""),
            "file_id": file_id,
            "file_title": inv.get("file_title", ""),
            "best_evidence_category": best["evidence_category"],
            "candidate_pages": len(rows),
            "possible_actual_first_payment_pages": cats["Possible actual first-payment evidence"],
            "scheduled_first_payment_pages": cats["Scheduled first-payment date — not proof of receipt"],
            "other_first_payment_reference_pages": cats["Other first-payment reference"],
            "dated_first_payment_candidates": dated_first,
            "widow_gap_candidates": widow_gaps,
            "arrears_payment_pages": cats["Arrears/payment evidence"],
            "generic_payment_pages": cats["Generic payment mention"],
            "final_later_payment_pages": cats["Final or later-payment evidence"],
            "routing_only_pages": cats["Certificate routing only"],
            "analysis_ready_rate_cohort": "Yes" if file_id in cohort else "No",
            "manual_review_status": "Pending source-page verification",
            "best_source_page_url": best["source_page_url"],
        })
    file_summary.sort(key=lambda r: (priority[r["best_evidence_category"]], r["claim_id"]))
    summary_fields = list(file_summary[0].keys()) if file_summary else []
    write_csv(args.output_dir / "w_payment_evidence_file_summary.csv", file_summary, summary_fields)

    counts = Counter(row["evidence_category"] for row in evidence)
    metrics = [
        {"metric": "Primary W files in inventory", "value": len(inventory)},
        {"metric": "Primary W files found in full OCR", "value": scanned_files},
        {"metric": "OCR pages scanned", "value": scanned_pages},
        {"metric": "Files with at least one payment-related clue", "value": len(file_summary)},
        {"metric": "Focused review pages (first-payment or arrears)", "value": len(review_evidence)},
        {"metric": "Possible actual first-payment evidence pages", "value": counts["Possible actual first-payment evidence"]},
        {"metric": "Possible actual first-payment pages with a machine-readable linked date", "value": sum(1 for r in evidence if r["possible_actual_payment_date_extracted"].startswith("Yes"))},
        {"metric": "Widow first-payment gap candidates using dates from the same OCR page", "value": sum(1 for r in evidence if r["widow_first_payment_gap_calculable"].startswith("Yes"))},
        {"metric": "Scheduled first-payment pages (not proof of receipt)", "value": counts["Scheduled first-payment date — not proof of receipt"]},
        {"metric": "Other first-payment reference pages", "value": counts["Other first-payment reference"]},
        {"metric": "Arrears/payment evidence pages", "value": counts["Arrears/payment evidence"]},
        {"metric": "Generic payment mention pages", "value": counts["Generic payment mention"]},
        {"metric": "Final or later-payment evidence pages", "value": counts["Final or later-payment evidence"]},
        {"metric": "Certificate-routing-only pages", "value": counts["Certificate routing only"]},
    ]
    write_csv(args.output_dir / "w_payment_evidence_metrics.csv", metrics, ["metric", "value"])
    print(json.dumps({row["metric"]: row["value"] for row in metrics}, indent=2))


if __name__ == "__main__":
    main()
