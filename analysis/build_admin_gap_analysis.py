#!/usr/bin/env python3
"""Build a strict administrative-gap dataset for widow pension W files.

The administrative gap is certificate issue date minus pension commencement
date. It is a proxy for delayed administrative access, not an observed payment
receipt interval.
"""

from __future__ import annotations

import argparse
import csv
import json
import re
import statistics
from collections import Counter, defaultdict
from datetime import date
from pathlib import Path


def write_csv(path: Path, rows: list[dict], fields: list[str]):
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open("w", newline="", encoding="utf-8-sig") as handle:
        writer = csv.DictWriter(handle, fieldnames=fields, extrasaction="ignore")
        writer.writeheader()
        writer.writerows(rows)


def percentile(values: list[float], p: int) -> float:
    return statistics.quantiles(values, n=100, method="inclusive")[p - 1]


def parse_pages(value: str) -> set[str]:
    return {part.strip() for part in re.split(r"[|;,]", value or "") if part.strip()}


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--cohort", type=Path, required=True)
    parser.add_argument("--cleaned", type=Path, required=True)
    parser.add_argument("--output-dir", type=Path, required=True)
    args = parser.parse_args()

    with args.cohort.open(newline="", encoding="utf-8-sig") as handle:
        cohort = {row["file_id"]: row for row in csv.DictReader(handle)}

    page_keys = {file_id: parse_pages(row["supporting_page_numbers"]) for file_id, row in cohort.items()}
    page_rows = defaultdict(list)
    with args.cleaned.open(newline="", encoding="utf-8-sig") as handle:
        for row in csv.DictReader(handle):
            file_id = row.get("file_id", "")
            if file_id in cohort and row.get("page_number", "") in page_keys[file_id]:
                page_rows[file_id].append(row)

    records = []
    for file_id, file_row in cohort.items():
        target_amount = float(file_row["annual_amount_numeric"])
        rows = page_rows.get(file_id, [])
        exact_amount_rows = [
            row for row in rows
            if row.get("annual_amount_numeric", "")
            and abs(float(row["annual_amount_numeric"]) - target_amount) < 0.005
        ]
        candidates = exact_amount_rows or rows
        pairs = defaultdict(list)
        for row in candidates:
            commencement = row.get("pension_commencement_date", "")[:10]
            certificate = row.get("certificate_issue_date", "")[:10]
            if commencement and certificate:
                pairs[(commencement, certificate)].append(row)

        base = {
            "claim_id": file_row["claim_id"],
            "file_id": file_id,
            "file_title": file_row["file_title"],
            "annual_pension_amount": target_amount,
            "comparison_period": file_row["comparison_period"],
            "supporting_page_numbers": file_row["supporting_page_numbers"],
            "supporting_page_urls": file_row["supporting_page_urls"],
            "event_pair_count": len(pairs),
            "candidate_event_pairs": " | ".join(f"{a} to {b}" for a, b in sorted(pairs)),
            "widow_name": "",
            "veteran_name": "",
            "page_number": "",
            "source_page_url": "",
            "pension_commencement_date": "",
            "certificate_issue_date": "",
            "administrative_gap_days": "",
            "administrative_gap_years": "",
            "arrears_cue_on_event_page": "",
            "source_text": "",
            "analysis_status": "",
            "analysis_exclusion_reason": "",
            "iqr_long_delay_outlier": "",
            "top_one_percent_delay": "",
            "ten_year_or_longer": "",
            "twenty_year_or_longer": "",
            "review_lead_type": "",
            "inference_limit": "Administrative gap is not an observed payment-receipt interval",
        }

        if not pairs:
            base["analysis_status"] = "Excluded — missing event date pair"
            base["analysis_exclusion_reason"] = "No supporting rate-event page has both a commencement date and certificate issue date"
            records.append(base)
            continue
        if len(pairs) > 1:
            base["analysis_status"] = "Excluded — ambiguous event match"
            base["analysis_exclusion_reason"] = "Supporting rate pages contain multiple commencement/certificate date pairs"
            records.append(base)
            continue

        (commencement, certificate), matched_rows = next(iter(pairs.items()))
        selected = sorted(
            matched_rows,
            key=lambda row: (
                0 if row.get("annual_amount_numeric", "") else 1,
                0 if row.get("can_analyze_amount_by_period", "").lower() == "true" else 1,
                int(row.get("page_number") or 999999),
            ),
        )[0]
        gap_days = (date.fromisoformat(certificate) - date.fromisoformat(commencement)).days
        base.update({
            "widow_name": selected.get("widow_name", ""),
            "veteran_name": selected.get("veteran_name", ""),
            "page_number": selected.get("page_number", ""),
            "source_page_url": selected.get("page_url", ""),
            "pension_commencement_date": commencement,
            "certificate_issue_date": certificate,
            "administrative_gap_days": gap_days,
            "administrative_gap_years": round(gap_days / 365.2425, 4),
            "arrears_cue_on_event_page": "Yes" if re.search(r"\barrear", selected.get("source_text", ""), re.I) else "No",
            "source_text": re.sub(r"\s+", " ", selected.get("source_text", "")).strip(),
        })
        if gap_days < 0:
            base["analysis_status"] = "Excluded — chronology conflict"
            base["analysis_exclusion_reason"] = "Certificate issue date precedes commencement date"
            base["review_lead_type"] = "Chronology conflict"
        else:
            base["analysis_status"] = "Included — nonnegative administrative gap"
        records.append(base)

    included = [row for row in records if row["analysis_status"] == "Included — nonnegative administrative gap"]
    years = [float(row["administrative_gap_years"]) for row in included]
    q1 = percentile(years, 25)
    median = statistics.median(years)
    q3 = percentile(years, 75)
    iqr = q3 - q1
    iqr_cutoff = q3 + 1.5 * iqr
    p90 = percentile(years, 90)
    p95 = percentile(years, 95)
    p99 = percentile(years, 99)

    for row in included:
        gap = float(row["administrative_gap_years"])
        row["iqr_long_delay_outlier"] = "Yes" if gap > iqr_cutoff else "No"
        row["top_one_percent_delay"] = "Yes" if gap >= p99 else "No"
        row["ten_year_or_longer"] = "Yes" if gap >= 10 else "No"
        row["twenty_year_or_longer"] = "Yes" if gap >= 20 else "No"
        lead_types = []
        if gap > iqr_cutoff:
            lead_types.append("Long-delay IQR outlier")
        if gap >= p99:
            lead_types.append("Top 1% delay")
        if row["arrears_cue_on_event_page"] == "Yes" and gap >= 10:
            lead_types.append("Ten-year delay with arrears cue")
        row["review_lead_type"] = "; ".join(lead_types)

    status_counts = Counter(row["analysis_status"] for row in records)
    arrears = [float(row["administrative_gap_years"]) for row in included if row["arrears_cue_on_event_page"] == "Yes"]
    no_arrears = [float(row["administrative_gap_years"]) for row in included if row["arrears_cue_on_event_page"] == "No"]

    metrics = {
        "cohort_files": len(records),
        "included_nonnegative_gaps": len(included),
        "chronology_conflicts": status_counts["Excluded — chronology conflict"],
        "ambiguous_event_matches": status_counts["Excluded — ambiguous event match"],
        "missing_event_date_pairs": status_counts["Excluded — missing event date pair"],
        "mean_gap_years": statistics.mean(years),
        "median_gap_years": median,
        "q1_gap_years": q1,
        "q3_gap_years": q3,
        "iqr_gap_years": iqr,
        "iqr_outlier_cutoff_years": iqr_cutoff,
        "p90_gap_years": p90,
        "p95_gap_years": p95,
        "p99_gap_years": p99,
        "maximum_gap_years": max(years),
        "one_year_or_longer_count": sum(value >= 1 for value in years),
        "three_year_or_longer_count": sum(value >= 3 for value in years),
        "five_year_or_longer_count": sum(value >= 5 for value in years),
        "ten_year_or_longer_count": sum(value >= 10 for value in years),
        "twenty_year_or_longer_count": sum(value >= 20 for value in years),
        "iqr_outlier_count": sum(value > iqr_cutoff for value in years),
        "top_one_percent_count": sum(value >= p99 for value in years),
        "arrears_cue_count": len(arrears),
        "arrears_mean_gap_years": statistics.mean(arrears),
        "arrears_median_gap_years": statistics.median(arrears),
        "no_arrears_count": len(no_arrears),
        "no_arrears_mean_gap_years": statistics.mean(no_arrears),
        "no_arrears_median_gap_years": statistics.median(no_arrears),
    }
    for key in ("one_year_or_longer", "three_year_or_longer", "five_year_or_longer", "ten_year_or_longer", "twenty_year_or_longer", "iqr_outlier", "top_one_percent"):
        metrics[f"{key}_share"] = metrics[f"{key}_count"] / len(included)

    by_period = defaultdict(list)
    for row in included:
        by_period[row["comparison_period"]].append(row)
    period_rows = []
    for period, rows in sorted(by_period.items()):
        values = [float(row["administrative_gap_years"]) for row in rows]
        period_rows.append({
            "comparison_period": period,
            "included_files": len(rows),
            "mean_gap_years": round(statistics.mean(values), 4),
            "median_gap_years": round(statistics.median(values), 4),
            "p90_gap_years": round(percentile(values, 90), 4) if len(values) > 1 else values[0],
            "ten_year_or_longer_count": sum(value >= 10 for value in values),
            "ten_year_or_longer_share": sum(value >= 10 for value in values) / len(values),
            "iqr_outlier_count": sum(value > iqr_cutoff for value in values),
            "arrears_cue_count": sum(row["arrears_cue_on_event_page"] == "Yes" for row in rows),
            "arrears_cue_share": sum(row["arrears_cue_on_event_page"] == "Yes" for row in rows) / len(rows),
        })

    lead_rows = [row for row in records if row["review_lead_type"]]
    lead_rows.sort(key=lambda row: (
        0 if row["review_lead_type"] == "Chronology conflict" else 1,
        -abs(float(row["administrative_gap_years"])) if row["administrative_gap_years"] != "" else 0,
        row["claim_id"],
    ))
    records.sort(key=lambda row: (row["analysis_status"], row["claim_id"]))

    fields = list(records[0].keys())
    write_csv(args.output_dir / "w_admin_gap_records.csv", records, fields)
    write_csv(args.output_dir / "w_admin_gap_review_leads.csv", lead_rows, fields)
    write_csv(args.output_dir / "w_admin_gap_period_summary.csv", period_rows, list(period_rows[0].keys()))
    with (args.output_dir / "w_admin_gap_metrics.json").open("w", encoding="utf-8") as handle:
        json.dump(metrics, handle, indent=2)
    with (args.output_dir / "w_admin_gap_payload.json").open("w", encoding="utf-8") as handle:
        json.dump({"metrics": metrics, "periods": period_rows, "records": records, "leads": lead_rows}, handle)
    print(json.dumps(metrics, indent=2))


if __name__ == "__main__":
    main()
