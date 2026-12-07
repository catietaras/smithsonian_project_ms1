"""Join the existing application-date review to the widow grid."""

import json
from datetime import date
from pathlib import Path
from urllib.parse import parse_qs, urlsplit

ROOT = Path(__file__).resolve().parents[3]
ASSETS = ROOT / "sites/pension-delay-story/dist/assets"
AUDIT = ROOT / "search_results/widow_application_certificate_match_audit_without_required_law.json"
PATTERNS = ROOT / "search_results/widow_legal_period_pattern_review.json"


def main():
    people = json.loads((ASSETS / "widow-period-records.json").read_text())
    by_id = {person["id"]: person for person in people}
    audit = json.loads(AUDIT.read_text())
    waits = {}
    for match in audit["matches"]:
        archive_id = match["archive_id"]
        person = by_id.get(archive_id)
        if not person or person["file"] != match["claim_id"]:
            continue
        start = match["application_or_declaration_date"]
        end = match["certificate_date"]
        if date.fromisoformat(end) < date.fromisoformat(start) or archive_id in waits:
            raise ValueError(f"Invalid or duplicate date pair for {archive_id}")
        pdf = next(
            source["url"].split("#")[0]
            for law in person["laws"]
            for source in law["sources"]
            if urlsplit(source["url"]).hostname == "huggingface.co"
            and urlsplit(source["url"]).path.endswith(f"/{archive_id}.pdf")
        )
        pages = {"application_source": set(), "certificate_source": set()}
        for pair in match["supporting_pages"]:
            for key in pages:
                parsed = urlsplit(pair[key])
                if parsed.path == f"/id/{archive_id}":
                    pages[key].update(parse_qs(parsed.query).get("objectPage", []))
        sources = [
            [f"{pdf}#page={page}", label]
            for key, label in [
                ("application_source", "Application evidence"),
                ("certificate_source", "Certificate evidence"),
            ]
            for page in sorted(pages[key], key=int)
        ]
        waits[archive_id] = {"start": start, "end": end, "sources": sources}
    plot = json.loads((ASSETS / "screened-pension-gaps.json").read_text())
    awards = {}
    for record in plot["records"]:
        archive_id = record["archive_id"]
        person = by_id.get(archive_id)
        if not person or person["file"] != record["claim_id"]:
            continue
        page = parse_qs(urlsplit(record["source_page"]).query).get("objectPage", [None])[0]
        awards[archive_id] = [record["benefit_start"], record["certificate_issue"], page]
    if awards.keys() != by_id.keys():
        raise ValueError("Every playable widow needs a matching scatter plot record")

    branches = {}
    for pattern in json.loads(PATTERNS.read_text())["patterns"]:
        year = pattern["legal_period"]
        ids = sorted({
            entry["archive_id"]
            for entry in pattern["evidence"]
            if entry["archive_id"] in by_id
            and by_id[entry["archive_id"]]["file"] == entry["claim_id"]
            and any(law["year"] == year for law in by_id[entry["archive_id"]]["laws"])
        })
        if ids:
            branches[pattern["pattern_id"]] = {"year": year, "ids": ids}

    data = {"applications": waits, "awards": awards, "branches": branches}
    (ASSETS / "widow-claim-waits.json").write_text(json.dumps(data, separators=(",", ":")) + "\n")
    print(f"{len(awards):,} awards, {len(waits):,} application matches, {len(branches)} reviewed branches")


if __name__ == "__main__":
    main()
