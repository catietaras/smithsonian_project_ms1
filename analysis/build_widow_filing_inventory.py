"""Build the filing-date inventory and broader same-claim chart dataset."""

import argparse
from bisect import bisect_right
from collections import Counter, defaultdict
from datetime import date
import gzip
import json
from pathlib import Path
import re
from statistics import mean, median

from build_first_widow_award_chart import CUTOFFS, LATER, ROLL, certificate_identities, contains
from scan_first_widow_award_dates import COHORT, FIELDS, ROOT
from scan_widow_filing_dates import DATE, parse_full_date

RESULTS = ROOT / "search_results"
ASSETS = COHORT.parent
LEGACY = RESULTS / "widow_application_certificate_match_audit_without_required_law.json"
FIRST = RESULTS / "widow_first_award_match_audit.json"
FILING_AUDIT = RESULTS / "widow_broad_filing_inventory.json"
CHART = ASSETS / "widow-filing-to-certificate.json"
FEATURED = {"W-6353", "W-5363", "W-23428", "W-8855", "W-10711", "W-10833", "W-22524"}
OFFICE_CERTIFICATE = re.compile(r"\bcertificate(?:\s*#|\s+no\.?)\s*[\d,.]+\s+issued\s+", re.I)
ACT = re.compile(r"\bact(?: of congress)?\s*(?:(?:passed|approved|of|on|the)\s*){0,4}", re.I)
LAWS = set(CUTOFFS)
# Source checks from the broader chart's audit. These use the cited scan pages.
CHART_SCAN_CORRECTIONS = {
    "111434135": ("1837-02-16", 25, "1838-01-08", 63,
                  "The Pension Office abstract dates Mary Tuttle’s allowed filing. Her original roll entry shows a January 1838 issue at $216.66. The 1853 entry increased that rate."),
    "196216029": ("1853-12-12", 15, "1854-02-20", 55,
                  "Nancy Lowther’s sworn declaration and her certified copy identify the same 1853-act award. The copy records February 20, 1854."),
}
CHART_SCAN_CONFLICTS = {
    "54894463": {"pages": [37, 2], "note": "John Hodgkins filed in 1844 for himself and his siblings, seeking an increase and arrears on his deceased mother Abigail’s pension. The 1861 certificate shows the increase."},
}


def source(aid, url):
    page = re.search(r"objectPage=(\d+)", url)
    assert page, (aid, url)
    return {"page": int(page[1]), "source": url}


def interval(app, cert, basis, note=None):
    issued = cert["date"]
    days = (date.fromisoformat(issued) - date.fromisoformat(app["date"])).days
    assert days >= 0, (app, cert)
    pair = {
        "filing": app, "certificate": cert, "days": days,
        "period": bisect_right(CUTOFFS, issued), "basis": basis,
    }
    if note:
        pair["note"] = note
    return pair


def prior_interval(aid, item):
    app_date = item["application_or_declaration_date"]
    cert_date = item["certificate_date"]
    sources = item["supporting_pages"]
    first = sources[0]
    return interval(
        {"date": app_date, **source(aid, first["application_source"])},
        {"date": cert_date, **source(aid, first["certificate_source"])},
        "prior_matched_certificate", item["link_evidence"],
    )


def cited_laws(text):
    return {
        when for marker in ACT.finditer(text)
        if (reading := DATE.match(text, marker.end())) and (when := parse_full_date(reading)) in LAWS
    }


def has_competing_certificate(awards, cert, app, widow, veteran):
    for other in awards:
        if other["kind"] != "certificate" or other["date"] == cert["date"]:
            continue
        same_page = other["page"] == cert["page"]
        earlier_roll = app["date"] <= other["date"] < cert["date"] and ROLL.search(other["context"])
        if (same_page or earlier_roll) and (widow, veteran) in certificate_identities(other):
            return True
    for marker in OFFICE_CERTIFICATE.finditer(app["excerpt"]):
        reading = DATE.match(app["excerpt"], marker.end())
        if reading and parse_full_date(reading) != cert["date"]:
            return True
    return False


def matched_new_filing(candidates, awards, plotted):
    """Require both names on filing and matched certificate text, with one filing date."""
    certs = [
        record for record in awards
        if record["kind"] == "certificate" and record["date"] == plotted
        and ROLL.search(record["context"].casefold())
        and not record["revision_signal"] and not LATER.search(record["context"].casefold())
    ]
    # Several dated versions on the same page can be transcription conflicts.
    readings = defaultdict(set)
    supports = defaultdict(set)
    for item in candidates:
        if item["support"] == "attributed" and item["kind"] != "pension_office_received":
            readings[item["page"]].add(item["date"])
            supports[item["date"]].update((item["page"], field) for field in item["fields"])
    possibilities = defaultdict(list)
    for cert in certs:
        for widow, veteran in certificate_identities(cert):
            for candidate in candidates:
                excerpt = candidate["excerpt"].casefold()
                if (candidate["support"] == "attributed" and candidate["kind"] != "pension_office_received"
                        and candidate["date"] <= plotted and contains(excerpt, widow) and contains(excerpt, veteran)):
                    possibilities[candidate["date"]].append((candidate, cert, widow, veteran))
    if len(possibilities) != 1:
        return None
    possibilities_for_date = next(iter(possibilities.values()))
    owners = {(widow, veteran) for _, _, widow, veteran in possibilities_for_date}
    if len(owners) != 1:
        return None
    strongest = []
    for app, cert, widow, veteran in possibilities_for_date:
        app_laws, cert_laws = cited_laws(app["excerpt"]), cited_laws(cert["context"])
        if len(readings[app["page"]]) != 1 or len(supports[app["date"]]) <= 1:
            continue
        if app_laws and cert_laws and not app_laws & cert_laws:
            continue
        if len(cert_laws) == 1 and app["date"] < min(cert_laws):
            continue
        if has_competing_certificate(awards, cert, app, widow, veteran):
            continue
        strongest.append((app, cert, widow, veteran))
    if not strongest:
        return None
    app, cert, _, _ = min(strongest, key=lambda value: (value[0]["page"], value[1]["page"]))
    return interval(
        {key: app[key] for key in ("date", "page", "source", "fields", "kind")},
        {key: cert[key] for key in ("date", "page", "source", "field")},
        "new_text_matched_certificate", "The filing date has multiple supporting text readings or pages. The filing and the plotted certificate identify the same widow and veteran.",
    )


def build(scan, certificate_scan, legacy_data, earlier_audit):
    records, chart = [], []
    previous = {item["claim_id"]: item for item in legacy_data["matches"]}
    first = {item["claim_id"]: item for item in earlier_audit["matches"]}
    conflicted = earlier_audit["source_conflicts"] | CHART_SCAN_CONFLICTS | {
        aid: decision for aid, decision in earlier_audit["scan_followup"].items() if "match" not in decision
    }
    for row in json.loads(COHORT.read_text())["records"]:
        claim, aid = row["claim_id"], str(row["archive_id"])
        candidates = sorted(scan["evidence"][aid], key=lambda item: (item["date"], item["page"], item["kind"]))
        eligible = [item for item in candidates if item["support"] == "attributed" and item["kind"] != "pension_office_received"]
        earlier = first.get(claim)
        prior = previous.get(claim)
        plotted = row["certificate_issue"]
        match = None
        if aid in CHART_SCAN_CORRECTIONS:
            app_date, app_page, certificate, cert_page, note = CHART_SCAN_CORRECTIONS[aid]
            match = interval(
                {"date": app_date, "page": app_page, "source": f"https://catalog.archives.gov/id/{aid}?objectPage={app_page}"},
                {"date": certificate, "page": cert_page, "source": f"https://catalog.archives.gov/id/{aid}?objectPage={cert_page}"},
                "scan_checked_pair", note,
            )
        elif earlier and earlier["review"] == "scan_checked":
            match = interval(earlier["application"], earlier["certificate"], "scan_checked_pair", earlier.get("note"))
        elif aid not in conflicted:
            if prior:
                match = prior_interval(aid, prior)
            elif earlier:
                match = interval(earlier["application"], earlier["certificate"], "prior_text_first_certificate")
            else:
                match = matched_new_filing(candidates, certificate_scan["evidence"].get(aid, []), plotted)
        if match:
            status = "matched_to_certificate"
            match["claim_id"] = claim
            match["archive_id"] = aid
            match["uses_plotted_certificate_date"] = match["certificate"]["date"] == plotted
            chart.append(match)
        elif eligible:
            status = "attributed_filing_without_chart_pair"
        elif prior:
            status = "prior_filing_with_source_conflict"
        elif candidates:
            status = "unresolved_date_lead"
        else:
            status = "no_date_found"
        record = {
            "claim_id": claim, "archive_id": aid, "source": f"https://catalog.archives.gov/id/{aid}",
            "pages_searched": scan["pages"][aid], "pages_with_text": scan["text_pages"][aid],
            "plotted_certificate_date": plotted, "status": status, "filing_evidence": candidates,
        }
        if match:
            record["chart_pair"] = match
        if aid in conflicted:
            record["source_review_note"] = conflicted[aid].get("note") or conflicted[aid]["reason"]
        if prior:
            record["prior_filing_date"] = prior["application_or_declaration_date"]
            record["prior_filing_page"] = prior["supporting_pages"][0]["application_source"]
        records.append(record)
    return records, chart


def read_json(path):
    open_json = gzip.open if path.suffix == ".gz" else open
    with open_json(path, "rt", encoding="utf-8") as file:
        return json.load(file)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("filing_scan", type=Path)
    parser.add_argument("certificate_scan", type=Path)
    parser.add_argument("--output", type=Path, default=CHART)
    parser.add_argument("--audit-output", type=Path, default=FILING_AUDIT)
    args = parser.parse_args()
    scan, certificate_scan, legacy_data, earlier_audit = [
        read_json(path) for path in (args.filing_scan, args.certificate_scan, LEGACY, FIRST)
    ]
    assert scan["pages"] == certificate_scan["pages"]
    records, chart = build(scan, certificate_scan, legacy_data, earlier_audit)
    assert len(records) == len({row["claim_id"] for row in records}) == 8368
    assert len(chart) == len({row["claim_id"] for row in chart})
    assert FEATURED <= {row["claim_id"] for row in chart if row["basis"] == "scan_checked_pair"}
    days = [item["days"] for item in chart]
    summary = {
        "files": len(records), "pages_searched": sum(scan["pages"].values()),
        "pages_with_text": sum(scan["text_pages"].values()),
        "files_with_no_text": sum(not row["pages_with_text"] for row in records),
        "filing_date_status": Counter(row["status"] for row in records),
        "files_with_multiple_attributed_filing_dates": sum(len({
            item["date"] for item in row["filing_evidence"]
            if item["support"] == "attributed" and item["kind"] != "pension_office_received"
        }) > 1 for row in records),
        "chart_pairs": len(chart), "chart_pair_basis": Counter(row["basis"] for row in chart),
        "files_with_attributed_filing_date": sum(row["status"] in {
            "matched_to_certificate", "attributed_filing_without_chart_pair",
        } for row in records),
        "chart_uses_plotted_certificate_date": sum(row["uses_plotted_certificate_date"] for row in chart),
        "chart_by_certificate_period": {
            label: sum(row["period"] == index for row in chart)
            for index, label in enumerate(("before 1836-07-04", *CUTOFFS))
        },
        "chart_median_days": median(days), "chart_mean_days": mean(days),
    }
    methods = {
        "source": "Revolution Crossroads M804 page-level data for the fixed cohort from screened-pension-gaps.json.",
        "fields_searched": list(FIELDS),
        "filing_date": "An exact calendar date attached to a sworn pension declaration, an application, or an explicit account of filing. Receipt-only dates are kept as leads. Military service, marriage, death, approval, laws and benefit commencement dates are not filing dates.",
        "chart_pair": "Use original scan-checked pairs where available. Retain previously matched dates unless original scans raised a conflict or unresolved question, retain separate first-certificate text matches, and add new pairs with one corroborated filing date and both the widow and veteran named in the filing and plotted certificate text. Set aside competing certificates and clear law or date conflicts. Group by the matched certificate's issue date.",
        "limits": "The corpus-wide pass is a text search. Attributed dates and most pairs still depend on transcription. Files can contain multiple applications. A date in this inventory is not a payment date, and undetected dates may survive in original scans.",
    }
    args.audit_output.write_text(json.dumps({"methods": methods, "summary": summary, "files": records}, ensure_ascii=False, separators=(",", ":")) + "\n")
    args.output.write_text(json.dumps(chart, ensure_ascii=False, separators=(",", ":")) + "\n")
    print(json.dumps(summary, indent=2))


if __name__ == "__main__":
    main()
