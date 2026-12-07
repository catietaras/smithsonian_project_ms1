"""Prepare named widow-pension amount and receipt-duration anomaly leads.

The script preserves the source checkpoint and writes a JSON intermediate for
the workbook builder. Receipt duration is calculated only where the retained
commencement passage contains an explicit end marker or widow-death phrase.
All names and dates remain OCR-derived candidates requiring source review.
"""

from __future__ import annotations

import argparse
import json
import re
from pathlib import Path

import numpy as np
import pandas as pd


ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "search_results" / "widow_pension_cleaning_checkpoint_20261115_100002.csv"

MONTHS = {
    "january": 1,
    "february": 2,
    "march": 3,
    "april": 4,
    "may": 5,
    "june": 6,
    "july": 7,
    "august": 8,
    "september": 9,
    "october": 10,
    "november": 11,
    "december": 12,
}

MONTH_PATTERN = "|".join(MONTHS)
DAY_MONTH_YEAR = re.compile(
    rf"\b(\d{{1,2}})\s*(?:day\s+of\s+)?({MONTH_PATTERN})\.?"
    rf"\s*[,.:;/—–-]*\s*(\d{{2,4}})\b"
)
MONTH_DAY_YEAR = re.compile(
    rf"\b({MONTH_PATTERN})\.?\s*(\d{{1,2}})\s*[,.:;/—–-]*\s*(\d{{2,4}})\b"
)

LOCATION_PREFIXES = {
    "a",
    "alenac",
    "albany",
    "amount",
    "baltimore",
    "boston",
    "burlington",
    "carolina",
    "city",
    "cincinnati",
    "cin",
    "cinc",
    "columbia",
    "concord",
    "co",
    "connecticut",
    "georgia",
    "hartford",
    "illinois",
    "indiana",
    "island",
    "jersey",
    "kentucky",
    "maine",
    "maryland",
    "massachusetts",
    "militia",
    "mississippi",
    "missouri",
    "mobile",
    "montpelier",
    "nashville",
    "new",
    "new-hampshire",
    "new-jersey",
    "new-york",
    "nio",
    "ohio",
    "pennsylvania",
    "phil",
    "phila",
    "philadelphia",
    "pittsburgh",
    "pittsburg",
    "pulaski",
    "reference",
    "report",
    "reported",
    "reprinted",
    "rhode",
    "richmond",
    "rich",
    "richd",
    "rude",
    "rhode",
    "south",
    "summary",
    "tennessee",
    "vermont",
    "virginia",
    "vt",
    "washington",
    "washville",
    "william",
    "wm",
    "windsor",
    "york",
    "asheville",
    "fayetteville",
    "rhu",
    "wheeling",
    "wisconsin",
    "hampshire",
    "name",
    "mrs",
}


def normalize_date_text(value: object) -> str:
    text = " ".join(str(value if pd.notna(value) else "").split()).lower().replace("’", "'")
    replacements = {
        r"jan(?:uary|[' ]*y)?": "january",
        r"feb(?:ruary|r[' ]*y|[' ]*y|y)?": "february",
        r"mar(?:ch)?": "march",
        r"apr(?:il)?": "april",
        r"jun(?:e)?": "june",
        r"jul(?:y)?": "july",
        r"aug(?:ust|t)?": "august",
        r"sept?(?:ember|r)?": "september",
        r"oct(?:ober|r)?": "october",
        r"nov(?:ember|r)?": "november",
        r"dec(?:ember|r)?": "december",
    }
    for pattern, replacement in replacements.items():
        text = re.sub(rf"\b{pattern}\b", replacement, text)
    text = re.sub(r"\b(\d{1,2})\s*(?:st|nd|rd|th|d)\b", r"\1", text)
    return text


def date_candidates(value: object) -> tuple[str, list[tuple[int, int, pd.Timestamp, str]]]:
    text = normalize_date_text(value)
    found: list[tuple[int, int, str, str, str, str]] = []
    for match in DAY_MONTH_YEAR.finditer(text):
        found.append((match.start(), match.end(), match.group(3), match.group(2), match.group(1), match.group(0)))
    for match in MONTH_DAY_YEAR.finditer(text):
        found.append((match.start(), match.end(), match.group(3), match.group(1), match.group(2), match.group(0)))

    parsed: list[tuple[int, int, pd.Timestamp, str]] = []
    for start, end, year_text, month_text, day_text, raw in sorted(found):
        year = int(year_text)
        if year < 100:
            year += 1800
        try:
            value_date = pd.Timestamp(year=year, month=MONTHS[month_text], day=int(day_text))
        except ValueError:
            continue
        parsed.append((start, end, value_date, raw))
    return text, parsed


def extract_receipt_interval(value: object) -> tuple[object, object, object, object, object]:
    text = normalize_date_text(value)
    text = re.split(r"\bcertificate\b", text, maxsplit=1)[0]
    _, dates = date_candidates(text)
    if len(dates) < 2:
        return pd.NaT, pd.NaT, np.nan, pd.NA, pd.NA

    end_marker = re.search(r"\b(?:to\s+)?(?:end|ending|ended)\b", text)
    widow_death = re.search(
        r"\bwhen\s+(?:she|her)\s+(?:died|ceased)\b|\bday\s+of\s+her\s+death\b",
        text,
    )

    if end_marker:
        before = [candidate for candidate in dates if candidate[0] < end_marker.start()]
        after = [candidate for candidate in dates if candidate[0] >= end_marker.end()]
        if not before or not after:
            return pd.NaT, pd.NaT, np.nan, pd.NA, pd.NA
        start = before[0][2]
        end = after[0][2]
        trailing = text[after[0][1] : after[0][1] + 60]
        reason = "widow death stated" if re.search(r"when she died|day of her death", trailing) else "explicit end date"
        evidence = text[max(0, before[0][0] - 20) : min(len(text), after[0][1] + 60)]
    elif widow_death:
        before = [candidate for candidate in dates if candidate[1] <= widow_death.start()]
        if len(before) < 2:
            return pd.NaT, pd.NaT, np.nan, pd.NA, pd.NA
        start = before[0][2]
        end = before[-1][2]
        reason = "widow death stated"
        evidence = text[max(0, before[0][0] - 20) : min(len(text), widow_death.end() + 30)]
    else:
        return pd.NaT, pd.NaT, np.nan, pd.NA, pd.NA

    years = (end - start).days / 365.2425
    if years < 0 or years > 70:
        return pd.NaT, pd.NaT, np.nan, pd.NA, pd.NA
    return start, end, years, reason, evidence


def compact_name(value: object, aggressive: bool = False) -> object:
    if pd.isna(value) or not str(value).strip():
        return pd.NA
    tokens = [token.strip(" ,.;:-") for token in str(value).split()]
    tokens = [token for token in tokens if token]
    while len(tokens) > 2 and tokens[-1].lower().strip(".,") in {"co", "dec", "decd", "deceased"}:
        tokens.pop()
    while len(tokens) > 2 and tokens[0].lower().strip(".,") in LOCATION_PREFIXES:
        tokens.pop(0)
    if aggressive and len(tokens) > 2:
        compound = tokens[-2].lower().strip(".") in {"de", "la", "mc", "mac", "van", "von"}
        tokens = tokens[-3:] if len(tokens[-2].strip(".")) <= 1 or compound else tokens[-2:]
    elif len(tokens) > 3:
        tokens = tokens[-3:] if len(tokens[-2].strip(".")) <= 1 else tokens[-2:]
    elif len(tokens) == 3 and tokens[0].lower().strip(".,") in LOCATION_PREFIXES:
        tokens = tokens[-2:]
    if len(tokens) < 2 or tokens[0].lower().strip(".,") in LOCATION_PREFIXES:
        return pd.NA
    if all(len(token.strip(".")) <= 1 for token in tokens):
        return pd.NA
    return " ".join(tokens)


def direct_name_candidate(row: pd.Series) -> tuple[object, str]:
    cleaned = row.get("widow_name_cleaned_candidate")
    if pd.notna(cleaned) and str(cleaned).strip():
        candidate = compact_name(cleaned)
        if pd.notna(candidate):
            return candidate, "Provisional cleaned OCR name"

    original = row.get("widow_name")
    review = str(row.get("widow_name_review") or "")
    if pd.notna(original) and str(original).strip() and review not in {"Missing name", "Possible location in name"}:
        candidate = compact_name(original, aggressive=True)
        if pd.notna(candidate):
            return candidate, "Provisional OCR name"
    return pd.NA, "Name unresolved"


def contextual_name_candidate(row: pd.Series) -> tuple[object, str]:
    name, status = direct_name_candidate(row)
    if pd.notna(name):
        return name, status

    text = " ".join(str(row.get("source_text") or "").split())
    matches = list(
        re.finditer(
            r"([A-Z][A-Za-z.'-]*(?:\s+[A-Z][A-Za-z.'-]*){1,5})\s*,?\s+"
            r"(?:(?:dec|deceas)[A-Za-z.'-]*\s+)?widow\s+of\b",
            text,
        )
    )
    if not matches:
        return pd.NA, "Name unresolved"

    candidate = compact_name(matches[-1].group(1), aggressive=True)
    if pd.isna(candidate):
        return pd.NA, "Name unresolved"
    return candidate, "Context-derived OCR name"


def robust_flags(frame: pd.DataFrame, value_column: str, group_column: str, minimum_n: int = 20) -> pd.DataFrame:
    result = frame.copy()
    for column in ["comparison_n", "comparison_median", "comparison_q1", "comparison_q3", "comparison_p01", "comparison_p99"]:
        result[column] = np.nan
    result["iqr_flag"] = False
    result["mad_flag"] = False
    result["tail_flag"] = False

    for _, group in result.groupby(group_column, dropna=False):
        values = pd.to_numeric(group[value_column], errors="coerce")
        values = values.dropna()
        if len(values) < minimum_n:
            continue
        q1, q3 = values.quantile([0.25, 0.75])
        median = values.median()
        p01, p99 = values.quantile([0.01, 0.99])
        iqr = q3 - q1
        mad = (values - median).abs().median()
        index = values.index
        result.loc[index, ["comparison_n", "comparison_median", "comparison_q1", "comparison_q3", "comparison_p01", "comparison_p99"]] = [
            len(values), median, q1, q3, p01, p99
        ]
        if iqr > 0:
            result.loc[index, "iqr_flag"] = (values < q1 - 1.5 * iqr) | (values > q3 + 1.5 * iqr)
        if mad > 0:
            result.loc[index, "mad_flag"] = (0.6745 * (values - median).abs() / mad) > 3.5
        result.loc[index, "tail_flag"] = (values <= p01) | (values >= p99)

    flagged = result.loc[result[["iqr_flag", "mad_flag", "tail_flag"]].any(axis=1)].copy()
    flagged["direction"] = np.where(
        flagged[value_column] < flagged["comparison_median"], "Unusually low", "Unusually high"
    )

    def basis(row: pd.Series) -> str:
        labels = []
        if row["iqr_flag"]:
            labels.append("IQR fence")
        if row["mad_flag"]:
            labels.append("MAD")
        if row["tail_flag"]:
            labels.append("1% tail")
        return "; ".join(labels)

    flagged["statistical_basis"] = flagged.apply(basis, axis=1)
    return flagged


def receipt_cohort(value: pd.Timestamp) -> str:
    if value.year < 1836:
        return "Before 1836"
    if value.year <= 1842:
        return "1836–1842"
    if value.year <= 1847:
        return "1843–1847"
    if value.year <= 1852:
        return "1848–1852"
    return "1853 onward"


def json_value(value: object) -> object:
    if value is None or value is pd.NA or (isinstance(value, float) and np.isnan(value)):
        return None
    if isinstance(value, pd.Timestamp):
        return value.strftime("%Y-%m-%d")
    if isinstance(value, (np.integer,)):
        return int(value)
    if isinstance(value, (np.floating,)):
        return float(value)
    if isinstance(value, (np.bool_,)):
        return bool(value)
    return value


def records(frame: pd.DataFrame, columns: list[str]) -> list[dict[str, object]]:
    output = []
    for _, row in frame[columns].iterrows():
        output.append({column: json_value(row[column]) for column in columns})
    return output


def main(output_path: Path) -> None:
    data = pd.read_csv(SOURCE, low_memory=False)
    names = data.apply(direct_name_candidate, axis=1, result_type="expand")
    names.columns = ["widow_name_candidate", "name_status"]
    data = pd.concat([data, names], axis=1)

    amount_base = data.loc[
        data["analysis_inclusion"].eq(True)
        & data["annual_amount_numeric"].notna()
        & data["certificate_period_display"].notna()
    ].copy()
    amount_flagged = robust_flags(amount_base, "annual_amount_numeric", "certificate_period_display")
    amount_flagged["manual_review_status"] = "OCR-derived amount and name; verify source scan"
    amount_named = amount_flagged.loc[amount_flagged["widow_name_candidate"].notna()].copy()

    duration_values = data["pension_commencement_date_raw"].apply(extract_receipt_interval).apply(pd.Series)
    duration_values.columns = [
        "receipt_start_date",
        "receipt_end_date",
        "receipt_years_candidate",
        "endpoint_reason_candidate",
        "duration_evidence",
    ]
    duration = pd.concat([data, duration_values], axis=1)
    context_names = duration.apply(contextual_name_candidate, axis=1, result_type="expand")
    context_names.columns = ["duration_widow_name_candidate", "duration_name_status"]
    duration = pd.concat([duration, context_names], axis=1)
    duration = duration.loc[duration["receipt_years_candidate"].notna()].copy()
    duration["receipt_cohort"] = duration["receipt_start_date"].apply(receipt_cohort)
    duration["name_present_sort"] = duration["duration_widow_name_candidate"].notna().astype(int)
    duration["amount_present_sort"] = duration["annual_amount_numeric"].notna().astype(int)
    duration = duration.sort_values(
        ["name_present_sort", "amount_present_sort"], ascending=[False, False]
    ).drop_duplicates(["file_id", "receipt_start_date", "receipt_end_date"], keep="first")
    duration_flagged = robust_flags(duration, "receipt_years_candidate", "receipt_cohort")
    duration_flagged["manual_review_status"] = (
        "OCR-derived start/end evidence; verify endpoint and widow identity in source scan"
    )
    duration_named = duration_flagged.loc[duration_flagged["duration_widow_name_candidate"].notna()].copy()

    amount_keys = set(
        zip(
            amount_named["file_id"].astype(str),
            amount_named["widow_name_candidate"].astype(str).str.lower(),
        )
    )
    duration_named["also_amount_anomaly"] = [
        (str(file_id), str(name).lower()) in amount_keys
        for file_id, name in zip(duration_named["file_id"], duration_named["duration_widow_name_candidate"])
    ]

    amount_columns = [
        "widow_name_candidate",
        "name_status",
        "annual_amount_numeric",
        "direction",
        "statistical_basis",
        "certificate_period_display",
        "comparison_n",
        "comparison_median",
        "comparison_q1",
        "comparison_q3",
        "event_status",
        "certificate_issue_date",
        "pension_commencement_date",
        "veteran_name",
        "veteran_rank",
        "file_id",
        "event_id",
        "page_number",
        "page_url",
        "amount_evidence",
        "manual_review_status",
    ]
    duration_columns = [
        "duration_widow_name_candidate",
        "duration_name_status",
        "receipt_start_date",
        "receipt_end_date",
        "receipt_years_candidate",
        "direction",
        "statistical_basis",
        "receipt_cohort",
        "comparison_n",
        "comparison_median",
        "endpoint_reason_candidate",
        "annual_amount_numeric",
        "also_amount_anomaly",
        "veteran_name",
        "file_id",
        "event_id",
        "page_number",
        "page_url",
        "duration_evidence",
        "manual_review_status",
    ]

    summary = {
        "source_rows": len(data),
        "amount_comparison_rows": len(amount_base),
        "amount_anomaly_rows": len(amount_flagged),
        "named_amount_anomaly_rows": len(amount_named),
        "unnamed_amount_anomaly_rows": int(amount_flagged["widow_name_candidate"].isna().sum()),
        "explicit_duration_candidates_before_deduplication": int(duration_values["receipt_years_candidate"].notna().sum()),
        "explicit_duration_candidates_after_deduplication": len(duration),
        "duration_anomaly_rows": len(duration_flagged),
        "named_duration_anomaly_rows": len(duration_named),
        "unnamed_duration_anomaly_rows": int(duration_flagged["duration_widow_name_candidate"].isna().sum()),
        "named_both_amount_and_duration_rows": int(duration_named["also_amount_anomaly"].sum()),
    }

    payload = {
        "source": str(SOURCE.relative_to(ROOT)),
        "summary": summary,
        "amount_anomalies": records(
            amount_named.sort_values(["direction", "annual_amount_numeric", "widow_name_candidate"]),
            amount_columns,
        ),
        "duration_anomalies": records(
            duration_named.sort_values(["direction", "receipt_years_candidate", "duration_widow_name_candidate"]),
            duration_columns,
        ),
        "methodology": [
            "Amount leads use included numeric candidates grouped by certificate-period display. A row is flagged by a 1.5×IQR fence, a modified MAD score above 3.5, or the lowest/highest 1% within a group of at least 20 records.",
            "Receipt-duration leads require an explicit end/ending marker or widow-death phrase in the retained commencement passage. Exact file/start/end repeats are collapsed before comparison.",
            "Receipt-duration leads are compared within commencement cohorts: before 1836, 1836–1842, 1843–1847, 1848–1852, and 1853 onward. The same IQR, MAD, and 1% tail rules apply with at least 20 records.",
            "Names, amounts, start dates, and endpoints remain provisional OCR extractions. Every listed lead requires source-scan verification before historical interpretation.",
            "A statistical flag is a research lead, not evidence of error, fraud, preferential treatment, or a confirmed payment history.",
        ],
    }
    output_path.parent.mkdir(parents=True, exist_ok=True)
    output_path.write_text(json.dumps(payload, indent=2, ensure_ascii=False), encoding="utf-8")
    print(json.dumps(summary, indent=2))


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("output", type=Path)
    arguments = parser.parse_args()
    main(arguments.output)
