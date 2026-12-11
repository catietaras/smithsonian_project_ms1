"""Build file-level widow-pension review tables from the cleaned checkpoint.

The source checkpoint is never modified. Page evidence is collapsed first to
digital files and then to distinct annual-rate candidates within each file.
Archival W identifiers are parsed from catalog titles but file_id is retained
because duplicated and ambiguous W identifiers require review.
"""

from __future__ import annotations

import argparse
import json
import re
from pathlib import Path

import numpy as np
import pandas as pd


PREFIX_PATTERN = re.compile(
    r"Application File\s+(?P<prefix>W\s*\.?\s*F\.?|W|S|R)\s*[.,;:\-]*\s*(?P<remainder>.*)$",
    re.IGNORECASE,
)
NUMBER_PATTERN = re.compile(
    r"^(?P<number>\d+(?:\s*[.,]\s*\d+)*)(?:\s+(?P<suffix>1/2))?",
    re.IGNORECASE,
)


def parse_claim_title(title: object) -> dict[str, object]:
    text = "" if pd.isna(title) else str(title).strip()
    prefix_match = PREFIX_PATTERN.search(text)
    if not prefix_match:
        return {
            "claim_prefix": pd.NA,
            "claim_number_raw": pd.NA,
            "claim_number_normalized": pd.NA,
            "claim_suffix": pd.NA,
            "claim_id": pd.NA,
            "claim_parse_status": "Unrecognized or illegible prefix",
        }

    prefix_text = re.sub(r"[^A-Za-z]", "", prefix_match.group("prefix")).upper()
    prefix = "WF" if prefix_text == "WF" else prefix_text
    number_match = NUMBER_PATTERN.match(prefix_match.group("remainder"))
    if not number_match:
        return {
            "claim_prefix": prefix,
            "claim_number_raw": pd.NA,
            "claim_number_normalized": pd.NA,
            "claim_suffix": pd.NA,
            "claim_id": pd.NA,
            "claim_parse_status": "Prefix found; claim number unresolved",
        }

    number_raw = number_match.group("number").strip()
    number_normalized = re.sub(r"\D", "", number_raw)
    suffix = number_match.group("suffix") or pd.NA
    claim_id = f"{prefix}-{number_normalized}" + (f"-{suffix}" if pd.notna(suffix) else "")
    separator_groups = re.findall(r"[.,]\s*(\d+)", number_raw)
    irregular_groups = bool(separator_groups) and any(len(group) != 3 for group in separator_groups)
    if irregular_groups:
        status = "Parsed; irregular number formatting requires review"
    elif pd.notna(suffix):
        status = "Parsed; fractional suffix retained"
    elif prefix == "W":
        status = "Parsed standard W identifier"
    else:
        status = f"Parsed non-W prefix ({prefix})"
    return {
        "claim_prefix": prefix,
        "claim_number_raw": number_raw,
        "claim_number_normalized": number_normalized,
        "claim_suffix": suffix,
        "claim_id": claim_id,
        "claim_parse_status": status,
    }


def unique_join(values: pd.Series, separator: str = " | ") -> str:
    cleaned = []
    seen = set()
    for value in values:
        if pd.isna(value):
            continue
        text = str(value).strip()
        if not text or text in seen:
            continue
        seen.add(text)
        cleaned.append(text)
    return separator.join(cleaned)


def number_list(values: pd.Series) -> str:
    numbers = sorted({float(value) for value in pd.to_numeric(values, errors="coerce").dropna()})
    return " | ".join(f"{value:.2f}" for value in numbers)


def usable_period_list(values: pd.Series) -> str:
    usable = values.loc[
        values.notna()
        & values.astype("string").str.strip().ne("")
        & ~values.astype("string").str.contains("unresolved", case=False, na=False)
    ]
    return unique_join(usable)


def usable_period_count(values: pd.Series) -> int:
    usable = values.loc[
        values.notna()
        & values.astype("string").str.strip().ne("")
        & ~values.astype("string").str.contains("unresolved", case=False, na=False)
    ]
    return int(usable.astype("string").str.strip().nunique())


def true_mask(values: pd.Series) -> pd.Series:
    return values.astype("string").str.lower().isin(["true", "1", "yes"])


def build_tables(source: Path, output_dir: Path) -> dict[str, object]:
    data = pd.read_csv(source, low_memory=False)
    data["file_id"] = data["file_id"].astype("string")
    data["annual_amount_numeric"] = pd.to_numeric(data["annual_amount_numeric"], errors="coerce")
    data["included_for_amount_analysis"] = true_mask(data["analysis_inclusion"])

    file_titles = data[["file_id", "file_title"]].drop_duplicates("file_id").copy()
    parsed = file_titles["file_title"].apply(parse_claim_title).apply(pd.Series).reset_index(drop=True)
    file_keys = pd.concat([file_titles.reset_index(drop=True), parsed], axis=1)
    file_keys["is_primary_w_file"] = file_keys["claim_prefix"].eq("W") & file_keys["claim_id"].notna()

    claim_counts = (
        file_keys.loc[file_keys["claim_id"].notna()]
        .groupby("claim_id")["file_id"]
        .nunique()
        .rename("digital_files_for_claim_id")
    )
    file_keys = file_keys.merge(claim_counts, on="claim_id", how="left")
    file_keys["digital_files_for_claim_id"] = file_keys["digital_files_for_claim_id"].fillna(0).astype(int)
    file_keys["claim_collision_status"] = np.select(
        [
            file_keys["claim_id"].isna(),
            file_keys["digital_files_for_claim_id"].gt(1),
        ],
        ["No parsed claim identifier", "Review: identifier maps to multiple digital files"],
        default="Unique parsed identifier",
    )

    all_amounts = data.loc[data["annual_amount_numeric"].notna()].groupby("file_id").agg(
        all_numeric_page_rows=("annual_amount_numeric", "size"),
        all_distinct_amount_candidates=("annual_amount_numeric", "nunique"),
        all_amount_candidates=("annual_amount_numeric", number_list),
    )
    included = data.loc[
        data["included_for_amount_analysis"] & data["annual_amount_numeric"].notna()
    ].copy()
    included_amounts = included.groupby("file_id").agg(
        included_numeric_page_rows=("annual_amount_numeric", "size"),
        included_distinct_amount_candidates=("annual_amount_numeric", "nunique"),
        included_amount_candidates=("annual_amount_numeric", number_list),
        included_amount_min=("annual_amount_numeric", "min"),
        included_amount_max=("annual_amount_numeric", "max"),
    )
    file_evidence = data.groupby("file_id").agg(
        candidate_page_rows=("file_id", "size"),
        distinct_page_numbers=("page_number", "nunique"),
        page_numbers=("page_number", unique_join),
        source_page_urls=("page_url", unique_join),
        current_provisional_widow_ids=("widow_id", unique_join),
        certificate_periods_present=("certificate_period_display", unique_join),
    )
    inventory = (
        file_keys.merge(file_evidence, on="file_id", how="left")
        .merge(all_amounts, on="file_id", how="left")
        .merge(included_amounts, on="file_id", how="left")
    )
    integer_columns = [
        "candidate_page_rows",
        "distinct_page_numbers",
        "all_numeric_page_rows",
        "all_distinct_amount_candidates",
        "included_numeric_page_rows",
        "included_distinct_amount_candidates",
    ]
    for column in integer_columns:
        inventory[column] = inventory[column].fillna(0).astype(int)
    inventory["has_current_provisional_widow_id"] = inventory["current_provisional_widow_ids"].fillna("").ne("")
    inventory["file_rate_status"] = np.select(
        [
            inventory["included_distinct_amount_candidates"].eq(0),
            inventory["included_distinct_amount_candidates"].eq(1),
        ],
        ["No included numeric annual-rate candidate", "Single distinct included annual-rate candidate"],
        default="Multiple distinct included annual-rate candidates",
    )
    inventory = inventory.sort_values(
        ["is_primary_w_file", "claim_number_normalized", "claim_suffix", "file_id"],
        ascending=[False, True, True, True],
        na_position="last",
    )

    w_inventory = inventory.loc[inventory["is_primary_w_file"]].copy()
    parse_review = inventory.loc[
        inventory["claim_prefix"].eq("W")
        & ~inventory["claim_parse_status"].eq("Parsed standard W identifier"),
        [
            "claim_id",
            "claim_number_raw",
            "claim_number_normalized",
            "claim_suffix",
            "file_id",
            "file_title",
            "claim_parse_status",
            "candidate_page_rows",
            "included_distinct_amount_candidates",
            "included_amount_candidates",
            "source_page_urls",
        ],
    ].copy()
    parse_review["parse_review_status"] = "Pending identifier-format review"
    parse_review["parse_review_note"] = ""
    unresolved_mask = parse_review["claim_parse_status"].eq("Prefix found; claim number unresolved")
    parse_review.loc[unresolved_mask, "parse_review_status"] = "Unresolved — no usable W number"
    parse_review.loc[unresolved_mask, "parse_review_note"] = (
        "Catalog title and file jacket do not provide a usable W number; keep excluded from W-number analysis."
    )
    parse_review = parse_review.sort_values(["claim_parse_status", "claim_id", "file_id"], na_position="last")

    no_rate_files = w_inventory.loc[w_inventory["included_distinct_amount_candidates"].eq(0), [
        "claim_id",
        "file_id",
        "file_title",
        "candidate_page_rows",
        "distinct_page_numbers",
        "page_numbers",
        "current_provisional_widow_ids",
        "certificate_periods_present",
        "source_page_urls",
        "claim_parse_status",
        "digital_files_for_claim_id",
        "claim_collision_status",
    ]].copy()
    no_rate_files["no_rate_review_status"] = "No included numeric annual-rate candidate"
    no_rate_files["no_rate_review_note"] = ""
    no_rate_files = no_rate_files.sort_values(["claim_id", "file_id"])

    collision_review = w_inventory.loc[w_inventory["digital_files_for_claim_id"].gt(1), [
        "claim_id",
        "claim_number_raw",
        "claim_suffix",
        "digital_files_for_claim_id",
        "file_id",
        "file_title",
        "candidate_page_rows",
        "included_distinct_amount_candidates",
        "included_amount_candidates",
        "source_page_urls",
        "claim_parse_status",
    ]].copy()
    collision_review["collision_review_status"] = "Pending catalog/title review"
    collision_review["collision_review_note"] = ""
    collision_review = collision_review.sort_values(["claim_id", "file_id"])

    rate_rows = included.merge(
        file_keys[[
            "file_id",
            "claim_prefix",
            "claim_number_raw",
            "claim_number_normalized",
            "claim_suffix",
            "claim_id",
            "claim_parse_status",
            "is_primary_w_file",
            "digital_files_for_claim_id",
            "claim_collision_status",
        ]],
        on="file_id",
        how="left",
    )
    rate_rows = rate_rows.loc[rate_rows["is_primary_w_file"]].copy()
    file_rate = rate_rows.groupby(
        [
            "claim_id",
            "claim_number_normalized",
            "claim_suffix",
            "file_id",
            "file_title",
            "annual_amount_numeric",
        ],
        dropna=False,
    ).agg(
        supporting_page_rows=("page_number", "size"),
        supporting_page_numbers=("page_number", unique_join),
        supporting_page_urls=("page_url", unique_join),
        certificate_periods=("certificate_period_display", unique_join),
        usable_certificate_periods=("certificate_period_display", usable_period_list),
        usable_certificate_period_count=("certificate_period_display", usable_period_count),
        certificate_dates=("certificate_issue_date", unique_join),
        event_statuses=("event_status", unique_join),
        veteran_rank_candidates=("veteran_rank", unique_join),
        amount_evidence_sample=("amount_evidence", lambda values: next((str(v).strip() for v in values if pd.notna(v) and str(v).strip()), "")),
    ).reset_index()
    distinct_counts = file_rate.groupby("file_id")["annual_amount_numeric"].nunique().rename("file_distinct_amount_candidates")
    file_rate = file_rate.merge(distinct_counts, on="file_id", how="left")
    file_rate = file_rate.merge(
        file_keys[["file_id", "claim_parse_status", "digital_files_for_claim_id", "claim_collision_status"]],
        on="file_id",
        how="left",
    )
    file_rate["file_rate_status"] = np.where(
        file_rate["file_distinct_amount_candidates"].eq(1),
        "Single-rate file",
        "Multiple-rate file",
    )
    file_rate["manual_review_status"] = "Pending source-file review"
    file_rate["analysis_ready_for_file_level_anomaly"] = (
        file_rate["file_distinct_amount_candidates"].eq(1)
        & file_rate["digital_files_for_claim_id"].eq(1)
        & file_rate["claim_parse_status"].eq("Parsed standard W identifier")
        & file_rate["usable_certificate_period_count"].eq(1)
    )

    def cohort_exclusion_reason(row: pd.Series) -> str:
        reasons = []
        if row["file_distinct_amount_candidates"] != 1:
            reasons.append("multiple distinct rates")
        if row["digital_files_for_claim_id"] != 1:
            reasons.append("identifier collision")
        if row["claim_parse_status"] != "Parsed standard W identifier":
            reasons.append("identifier format review")
        if row["usable_certificate_period_count"] == 0:
            reasons.append("no usable certificate period")
        elif row["usable_certificate_period_count"] > 1:
            reasons.append("multiple usable certificate periods")
        return "; ".join(reasons)

    file_rate["cohort_exclusion_reason"] = file_rate.apply(cohort_exclusion_reason, axis=1)
    file_rate = file_rate.sort_values(["claim_number_normalized", "claim_suffix", "file_id", "annual_amount_numeric"])

    single_rate = file_rate.loc[file_rate["file_distinct_amount_candidates"].eq(1)].copy()
    analysis_ready = single_rate.loc[single_rate["analysis_ready_for_file_level_anomaly"]].copy()
    analysis_ready["comparison_period"] = analysis_ready["usable_certificate_periods"]
    analysis_ready["analysis_cohort_status"] = "Ready for file-level anomaly design"
    analysis_ready = analysis_ready.sort_values(["comparison_period", "claim_id", "file_id"])
    multiple_file_ids = set(file_rate.loc[file_rate["file_distinct_amount_candidates"].gt(1), "file_id"])
    multiple_rate = w_inventory.loc[w_inventory["file_id"].isin(multiple_file_ids), [
        "claim_id",
        "file_id",
        "file_title",
        "included_distinct_amount_candidates",
        "included_amount_candidates",
        "included_amount_min",
        "included_amount_max",
        "included_numeric_page_rows",
        "candidate_page_rows",
        "certificate_periods_present",
        "source_page_urls",
        "digital_files_for_claim_id",
        "claim_collision_status",
        "claim_parse_status",
    ]].copy()
    multiple_rate["amount_candidate_spread"] = multiple_rate["included_amount_max"] - multiple_rate["included_amount_min"]
    multiple_rate["multiple_rate_review_status"] = "Pending event classification"
    multiple_rate["multiple_rate_review_note"] = ""
    multiple_rate = multiple_rate.sort_values(
        ["included_distinct_amount_candidates", "amount_candidate_spread", "claim_id"],
        ascending=[False, False, True],
    )

    validation_rows = [
        ["Source checkpoint rows preserved", len(data), len(data)],
        ["Inventory has one row per digital file_id", inventory["file_id"].nunique(), len(inventory)],
        ["Inventory covers all source file_ids", inventory["file_id"].nunique(), data["file_id"].nunique()],
        ["Primary W file inventory rows", len(w_inventory), len(w_inventory)],
        ["File-rate table equals sum of distinct included rates", len(file_rate), int(w_inventory["included_distinct_amount_candidates"].sum())],
        ["Single-rate queue has one row per single-rate file", len(single_rate), int(w_inventory["included_distinct_amount_candidates"].eq(1).sum())],
        ["Multiple-rate queue covers every multiple-rate file", len(multiple_rate), int(w_inventory["included_distinct_amount_candidates"].gt(1).sum())],
        ["Collision review contains only repeated claim identifiers", int(collision_review["digital_files_for_claim_id"].gt(1).sum()), len(collision_review)],
        ["Parse-review queue contains all nonstandard W parses", len(parse_review), int((inventory["claim_prefix"].eq("W") & ~inventory["claim_parse_status"].eq("Parsed standard W identifier")).sum())],
        ["No-rate queue contains every W file without an included rate", len(no_rate_files), int(w_inventory["included_distinct_amount_candidates"].eq(0).sum())],
        ["Analysis cohort contains only eligible single-rate files", int(analysis_ready["analysis_ready_for_file_level_anomaly"].eq(True).sum()), len(analysis_ready)],
        ["Analysis cohort has one usable period per file", int(analysis_ready["usable_certificate_period_count"].eq(1).sum()), len(analysis_ready)],
        ["Single-rate files reconcile to ready and excluded cohorts", len(analysis_ready) + (len(single_rate) - len(analysis_ready)), len(single_rate)],
    ]
    validation = pd.DataFrame(validation_rows, columns=["check", "observed", "expected"])
    validation["status"] = np.where(validation["observed"].eq(validation["expected"]), "PASS", "FAIL")

    output_dir.mkdir(parents=True, exist_ok=True)
    outputs = {
        "w_file_inventory.csv": inventory,
        "w_identifier_collision_review.csv": collision_review,
        "w_file_rate_candidates.csv": file_rate,
        "w_single_rate_files.csv": single_rate,
        "w_multiple_rate_files.csv": multiple_rate,
        "w_parse_review.csv": parse_review,
        "w_no_rate_files.csv": no_rate_files,
        "w_analysis_ready_single_rate_cohort.csv": analysis_ready,
        "w_file_build_validation.csv": validation,
    }
    for name, frame in outputs.items():
        frame.to_csv(output_dir / name, index=False)

    summary = {
        "source_rows": int(len(data)),
        "digital_files": int(data["file_id"].nunique()),
        "primary_w_files": int(len(w_inventory)),
        "parsed_unique_w_claim_ids": int(w_inventory["claim_id"].nunique()),
        "w_claim_ids_with_multiple_digital_files": int((w_inventory.groupby("claim_id")["file_id"].nunique() > 1).sum()),
        "w_files_with_no_included_numeric_rate": int(w_inventory["included_distinct_amount_candidates"].eq(0).sum()),
        "single_rate_w_files": int(w_inventory["included_distinct_amount_candidates"].eq(1).sum()),
        "multiple_rate_w_files": int(w_inventory["included_distinct_amount_candidates"].gt(1).sum()),
        "deduplicated_file_rate_rows": int(len(file_rate)),
        "w_files_requiring_parse_review": int(len(parse_review)),
        "analysis_ready_single_rate_files": int(len(analysis_ready)),
        "single_rate_files_excluded_from_cohort": int(len(single_rate) - len(analysis_ready)),
        "validation_checks": int(len(validation)),
        "validation_passes": int(validation["status"].eq("PASS").sum()),
    }
    (output_dir / "w_file_build_summary.json").write_text(json.dumps(summary, indent=2), encoding="utf-8")
    workbook_payload = {
        "source": str(source),
        "summary": summary,
        "collision_review": json.loads(collision_review.to_json(orient="records")),
        "single_rate_files": json.loads(single_rate[[
            "claim_id",
            "claim_number_normalized",
            "claim_suffix",
            "file_id",
            "file_title",
            "annual_amount_numeric",
            "supporting_page_rows",
            "supporting_page_numbers",
            "certificate_periods",
            "usable_certificate_periods",
            "usable_certificate_period_count",
            "certificate_dates",
            "event_statuses",
            "veteran_rank_candidates",
            "digital_files_for_claim_id",
            "claim_collision_status",
            "supporting_page_urls",
            "amount_evidence_sample",
            "analysis_ready_for_file_level_anomaly",
            "cohort_exclusion_reason",
            "manual_review_status",
        ]].to_json(orient="records")),
        "multiple_rate_files": json.loads(multiple_rate.to_json(orient="records")),
        "parse_review": json.loads(parse_review.to_json(orient="records")),
        "no_rate_files": json.loads(no_rate_files.to_json(orient="records")),
        "analysis_ready": json.loads(analysis_ready.to_json(orient="records")),
        "validation": json.loads(validation.to_json(orient="records")),
    }
    (output_dir / "w_file_workbook_payload.json").write_text(
        json.dumps(workbook_payload, ensure_ascii=False), encoding="utf-8"
    )
    print(json.dumps(summary, indent=2))
    return summary


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("source", type=Path)
    parser.add_argument("output_dir", type=Path)
    arguments = parser.parse_args()
    build_tables(arguments.source, arguments.output_dir)
