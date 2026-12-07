"""Build the first-certificate chart from the all-file evidence scan."""

import argparse
from bisect import bisect_right
from collections import Counter, defaultdict
from datetime import date
import json
from pathlib import Path
import re
from statistics import median, mean

from scan_first_widow_award_dates import APPLICATION, COHORT, DATE, parse

ROOT = Path(__file__).resolve().parents[1]
DIST = ROOT / "sites/pension-delay-story/dist"
REPORT = ROOT / "search_results/widow_first_award_match_audit.json"
FOLLOWUP = ROOT / "search_results/widow_first_award_scan_followup.json"
OUTPUT = DIST / "assets/first-widow-certificate-days.json"
CUTOFFS = ("1836-07-04", "1838-07-07", "1843-03-03", "1844-06-17", "1848-02-02", "1848-07-29", "1853-02-03")
NAME = r"[a-z][a-z'’-]+"
IDENTITY = re.compile(rf"\b((?:{NAME}\s+){{1,3}}{NAME})\s*[,.;]?\s+widow\s+of\s+({NAME}\s+{NAME}(?:\s+{NAME})?)")
ROLL = re.compile(r"inscribed.{0,40}\broll|(?:on|upon) the (?:pension )?roll|at the rate|dollars.{0,25}per annum")
LATER = re.compile(r"\b(?:renew(?:al|ed)|restor(?:ation|ed)|reissu(?:e|ed)|revised|increase(?:d)?|superseded|duplicate|cancelled|canceled|inc\.?\s+from|deduct(?:ing)?\s+(?:the\s+)?payments)\b")
APPEARANCE = re.compile(
    rf"\b(?:on\s+(?:this|the)|this(?:\s+the)?|on)\s+(?P<date>{DATE})[\s.,;:—-]*(?:a[. ]?d[. ]?\s*)?(?:personally\s+appeared|appeared\s+(?:before|in))",
    re.I,
)
NON_NAME = {"a", "an", "and", "as", "being", "claim", "dec", "deceased", "died", "for", "her", "his", "in", "is", "late", "of", "on", "said", "state", "the", "to", "was", "who", "widow"}
PREFIX = {"de", "del", "der", "du", "la", "le", "mc", "st", "van", "von"}
SOURCE_REVIEW = {
    # The two page numbers refer to the dated application/declaration and the
    # first documented certificate. Chloe's office summary gives her application date.
    "111446541": ("Dinah Van Cleef", "1837-03-14", "1837-08-01", 4, 2, "Same widow and veteran under Section 3 of the 1836 act."),
    "144178250": ("Chloe McCullar", "1839-01-22", "1839-02-28", 17, 25, "Pension Office abstract dates Chloe’s allowed application; the first roll entry is under the 1838 act."),
    "53808041": ("Pamela Allen", "1837-02-01", "1849-07-24", 3, 2, "The first certificate awards the benefits owed on Pamela’s claim and names her children as payees."),
    "54688275": ("Rebecca Goode", "1837-01-11", "1838-02-27", 3, 37, "The first 1836-act certificate pays $260 a year; a later revision is a different endpoint."),
    "54364648": ("Esther Damon", "1855-10-25", "1856-04-26", 7, 37, "The declaration and roll entry identify Esther as Noah’s widow under the 1853 act."),
    "196319131": ("Catharine Oakley", "1837-05-12", "1837-07-10", 21, 80, "Both sources concern William Douglass’s service, not her later award on William Oakley’s service."),
    "53866376": ("Mary Walden", "1837-04-29", "1837-06-27", 4, 3, "The declaration and certificate both link the award to Andrew Baker’s service."),
}
SOURCE_CONFLICTS = {
    "53780372": {"pages": [8, 29], "reason": "The 1867 certificate is marked Restoration. The file says she was already on the pension roll and paid through March 4, 1861."},
    "144083992": {"pages": [19, 20, 28], "reason": "The 1867 certificate is for restoration. The file gives only a partial year on the earlier certificate page."},
    "196655259": {"pages": [3, 13, 26, 45, 46], "reason": "The office summary ties the award to an application dated May 23, 1850. The scanned 1843 declaration cites earlier acts, and the file contains several entries under different laws issued November 6, 1852."},
}


def contains(text, name):
    return re.search(rf"(?<![a-z]){re.escape(name)}(?![a-z])", text) is not None


def certificate_identities(item):
    text = item["context"].casefold()
    for match in IDENTITY.finditer(text):
        widow_words = match[1].split()
        veteran_words = match[2].split()
        # Require identifying names rather than the roll form's boilerplate.
        for widow_len in (2, 3):
            for veteran_len in (2, 3):
                widow = widow_words[-widow_len:]
                veteran = veteran_words[:veteran_len]
                if len(widow) != widow_len or len(veteran) != veteran_len:
                    continue
                if set(widow + veteran) & NON_NAME:
                    continue
                if widow[0] in PREFIX or veteran[-1] in PREFIX:
                    continue
                yield " ".join(widow), " ".join(veteran)


def application_matches(item, widow, veteran):
    text = item["context"].casefold()
    if not (contains(text, widow) and contains(text, veteran)):
        return False
    for index, pattern in enumerate((APPEARANCE, APPLICATION[1])):
        for match in pattern.finditer(text):
            if parse(match["date"]) != item["date"]:
                continue
            preceding = text[max(0, match.start() - 160):match.start()]
            following = text[match.end():match.end() + 420]
            if index == 0 and contains(following, widow) and re.search(r"her oath|her declaration|widow", text[match.end():]):
                return True
            if index == 1 and re.search(r"\bher\s*$", preceding) and contains(preceding, widow):
                return True
    return False


def source_url(archive_id, page):
    return f"https://catalog.archives.gov/id/{archive_id}?objectPage={page}"


def strip_excerpt(item):
    return {key: item[key] for key in ("date", "page", "source", "field")}


def corroborated(candidates, when, page):
    fields = {item["field"] for item in candidates if item["date"] == when and item["page"] == page}
    pages = {item["page"] for item in candidates if item["date"] == when}
    return len(fields) >= 2 or len(pages) >= 2


def classify(entries):
    grouped = defaultdict(list)
    for item in entries:
        grouped[item["kind"]].append(item)
    if not grouped["application"] or not grouped["certificate"]:
        return "one_or_both_date_cues_missing", None
    certificates = defaultdict(list)
    for item in grouped["certificate"]:
        text = item["context"].casefold()
        if not ROLL.search(text):
            continue
        for identity in sorted(set(certificate_identities(item)), key=lambda names: (len(" ".join(names).split()), names)):
            certificates[identity].append(item)
    pairs = {}
    for (widow, veteran), items in certificates.items():
        earliest = min(item["date"] for item in items)
        first_entries = [item for item in items if item["date"] == earliest]
        if any(item["revision_signal"] or LATER.search(item["context"].casefold()) for item in first_entries):
            continue
        # Set aside a later certificate when the file contains another earlier
        # widow roll entry, even when OCR cannot confirm the name on it.
        if any(item["date"] < earliest and ROLL.search(item["context"].casefold()) for item in grouped["certificate"]):
            continue
        # A near-identical date on another transcription or page may be a misread.
        if any(0 < (date.fromisoformat(item["date"]) - date.fromisoformat(earliest)).days <= 7 for item in items):
            continue
        applications = [
            item for item in grouped["application"]
            if item["date"] <= earliest and application_matches(item, widow, veteran)
        ]
        if len({item["date"] for item in applications}) != 1:
            continue
        applications = [item for item in applications if corroborated(grouped["application"], item["date"], item["page"])]
        first_entries = [item for item in first_entries if corroborated(grouped["certificate"], item["date"], item["page"])]
        if not applications or not first_entries:
            continue
        application = min(applications, key=lambda item: item["page"])
        certificate = min(first_entries, key=lambda item: item["page"])
        key = (application["date"], earliest)
        pairs.setdefault(key, (widow, veteran, application, certificate))
    if len(pairs) != 1:
        return "no_unambiguous_first_award_pair", None
    widow, veteran, application, certificate = next(iter(pairs.values()))
    return "text_match", {
        "widow": widow.title(), "veteran": veteran.title(),
        "application": strip_excerpt(application), "certificate": strip_excerpt(certificate),
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("evidence", type=Path)
    args = parser.parse_args()
    scan = json.loads(args.evidence.read_text())
    followup = json.loads(FOLLOWUP.read_text())["decisions"]
    cohort = json.loads(COHORT.read_text())["records"]
    assert len(cohort) == len(scan["pages"]) == 8368
    outcomes = Counter()
    records = []
    files = {}
    for row in cohort:
        archive_id = str(row["archive_id"])
        assert scan["pages"][archive_id] > 0
        claim = row["claim_id"]
        status, pair = classify(scan["evidence"].get(archive_id, []))
        review = SOURCE_REVIEW.get(archive_id)
        decision = followup.get(archive_id)
        if decision and "match" in decision:
            review = (*decision["match"], decision["note"])
        if review:
            widow, application, certificate, app_page, cert_page, note = review
            status = "scan_checked"
            pair = {
                "widow": widow,
                "application": {"date": application, "page": app_page, "source": source_url(archive_id, app_page)},
                "certificate": {"date": certificate, "page": cert_page, "source": source_url(archive_id, cert_page)},
                "note": note,
            }
        if archive_id in SOURCE_CONFLICTS:
            status, pair = "source_conflict", None
        if decision and "match" not in decision:
            status, pair = "scan_followup_needed", None
        outcomes[status] += 1
        files[claim] = status
        if pair:
            issued = pair["certificate"]["date"]
            days = (date.fromisoformat(issued) - date.fromisoformat(pair["application"]["date"])).days
            assert days >= 0
            records.append((claim, days, bisect_right(CUTOFFS, issued), archive_id, status, pair))
    assert sum(outcomes.values()) == 8368
    assert len({row[0] for row in records}) == len(records)
    durations = [row[1] for row in records]
    summary = {
        "cohort_files": len(cohort), "page_records_screened": sum(scan["pages"].values()),
        "outcomes": outcomes, "plotted_files": len(records),
        "median_days": median(durations), "mean_days": mean(durations),
        "by_certificate_period": [
            {"files": len(group), "median_days": median(group) if group else None,
             "mean_days": mean(group) if group else None}
            for period in range(len(CUTOFFS) + 1)
            for group in [[row[1] for row in records if row[2] == period]]
        ],
    }
    report = {
        "method": "Screen all 8,368 plotted files in the three retained page-text fields for dated widow declarations/applications and pension roll certificate entries. Keep one unambiguous application date and the earliest qualifying certificate date found for the same named widow and veteran. Require two retained text readings on a page or more than one page citation for each date. Set aside textual signs of later awards, earlier widow roll entries, and competing dates. Use the documented source-page pair for cases checked against the scans. Group by first certificate date.",
        "limits": "First identifiable certificate in the available evidence. Text matches were not individually verified against scans; absence from the chart does not establish that dates or an earlier certificate are absent. A declaration may predate receipt by the Pension Office.",
        "summary": summary,
        "files": files,
        "source_conflicts": SOURCE_CONFLICTS,
        "scan_followup": followup,
        "matches": [dict(claim_id=claim, days=days, period=period, archive_id=aid, review=status, **pair)
                    for claim, days, period, aid, status, pair in records],
    }
    REPORT.write_text(json.dumps(report, indent=2, ensure_ascii=False) + "\n")
    OUTPUT.write_text(json.dumps([row[:3] for row in records], separators=(",", ":")) + "\n")
    print(json.dumps(summary, indent=2))
    for claim, days, _, _, status, pair in records:
        if status == "scan_checked":
            print(f"{pair['widow']}: {claim} · {pair['application']['date']} to {pair['certificate']['date']} · {days} days")


if __name__ == "__main__":
    main()
