"""Inventory full widow filing dates in the fixed 8,368-file cohort."""

import argparse
from collections import defaultdict
from concurrent.futures import ThreadPoolExecutor
from datetime import date
import json
from pathlib import Path
import re

from scan_first_widow_award_dates import COHORT, FIELDS, MONTH, MONTHS

WORD_DAYS = (
    "first second third fourth fifth sixth seventh eighth ninth tenth eleventh twelfth "
    "thirteenth fourteenth fifteenth sixteenth seventeenth eighteenth nineteenth twentieth"
).split()
DAY_WORDS = {word: index for index, word in enumerate(WORD_DAYS, 1)}
DAY_WORDS.update({f"twenty {word}": index + 20 for index, word in enumerate(WORD_DAYS[:9], 1)})
DAY_WORDS.update({"thirtieth": 30, "thirty first": 31})
DAY = r"(?:\d{1,2}(?:\s*(?:st|nd|rd|th|d))?|(?:three and twentieth|two and twentieth)|" + "|".join(sorted(DAY_WORDS, key=len, reverse=True)).replace(" ", "[- ]") + ")"
YEAR_ONES = "one two three four five six seven eight nine".split()
YEAR_TENS = "twenty thirty forty fifty sixty seventy eighty ninety".split()
YEAR_TEENS = "ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen".split()
YEAR_WORDS = {word: i for i, word in enumerate(YEAR_ONES, 1)}
YEAR_WORDS.update({word: i for i, word in enumerate(YEAR_TEENS, 10)})
for index, tens in enumerate(YEAR_TENS, 2):
    YEAR_WORDS[tens] = index * 10
    YEAR_WORDS.update({f"{tens} {word}": index * 10 + i for i, word in enumerate(YEAR_ONES, 1)})
YEAR_TAIL = "|".join(sorted(YEAR_WORDS, key=len, reverse=True)).replace(" ", "[- ]")
YEAR = rf"(?:18\d{{2}}|17\d{{2}}|19\d{{2}}|(?:one thousand )?eight(?:een)? hundred[ ,┃]+(?:(?:and|&) )?(?:{YEAR_TAIL}))"
YEAR_JOIN = r"[ ,.]*(?:(?:a\.?\s*d\.?|anno domini|in the year of our lord|in the year of|in the year)\s*)?"
DATE = re.compile(
    rf"\b(?:(?P<day>{DAY})\s+(?:(?:day\s+)?of\s+)?(?P<month>{MONTH})|(?P<month2>{MONTH})[., ]+(?P<day2>{DAY}))"
    rf"\.?{YEAR_JOIN}(?P<year>{YEAR})\b",
    re.I,
)
FILTER = re.compile(r"\b(?:widow|relict|wife)\b", re.I)
PENSION = re.compile(r"\b(?:pension|half[- ]pay|annuity)\b", re.I)
LAND = re.compile(r"\bbounty[- ]land\b", re.I)
PENSION_CLAIM = re.compile(r"\b(?:pension|half[- ]pay|annuity)\b|benefit.{0,80}act of congress", re.I)
DECLARE = re.compile(r"\b(?:declaration|application|doth on her oath|make oath|she declares)\b", re.I)
APPEARANCE = re.compile(r"^(?P<lead>.{0,125}?)\b(?:personally\s+(?:in open court\s+)?appeared|appeared\s+(?:before|in)|came\s+before)\b", re.I)
SELF_IDENTIFIES = re.compile(r"\b(?:she|i)\s+(?:(?:am|is|was|being)\s+)?(?:the\s+)?(?:lawful\s+)?widow\s+of\b|\bher\s+(?:late\s+)?husband\b", re.I)
SWORN = re.compile(r"\b(?:sworn|oath|affirmed|deposes|deposeth)\b", re.I)
REFERENCED = re.compile(
    r"\b(?P<label>application|declaration|petition|claim)(?:\s+for\s+(?:(?:a|her|widow(?:'s|’s))\s+)?pension)?"
    r"\s+(?:(?:was|had been|is)\s+)?(?P<verb>filed|made|received|dated|presented|submitted|sworn|executed)"
    r"(?:\s+(?:on|as of|this|the|before me))*[\s,:.—-]*$",
    re.I,
)
ATTRIBUTION = re.compile(
    r"\b(?:her|widow(?:'s|’s)|claimant(?:'s|’s)|said widow(?:'s|’s))\s+(?:original\s+)?(?:application|declaration|petition|claim)\b"
    r"|\b(?:she|the widow|the claimant)\s+(?:made|filed|executed|presented|submitted|applied)\b"
    r"|\b(?:application|declaration|petition|claim)\s+(?:of|by)\s+.{0,50}\bwidow\b",
    re.I,
)
DIRECT = re.compile(
    r"\b(?:she|the widow|the claimant)\s+(?:made\s+(?:a|her)\s+(?:application|declaration)|applied(?:\s+for\s+(?:a|her)\s+pension)?|filed(?:\s+(?:a|her)\s+(?:claim|application|declaration))?)(?:\s+(?:on|the|this))*[\s,:.—-]*$",
    re.I,
)
RETRO = re.compile(r"\b(?:declaration|application)\b.{0,100}\b(?:on behalf of|children of|heirs of|bounty land only)\b", re.I)
VETERAN_ROLE = re.compile(r"\b(?:son|daughter|heir|attorney|agent|witness|administrator|executor)\s+(?:of|for)\b", re.I)
LAW_QUOTE = re.compile(r"\b(?:act of congress|act approved|act passed)\s*$", re.I)
DATE_OPENING = re.compile(r"\b(?:on\s+(?:(?:the|this)\s+)?|this\s+(?:the\s+)?)$", re.I)
WIDOW_PRECISION = re.compile(r"\b[a-z][a-z'’-]+(?: [a-z][a-z'’-]+){1,2},\s*(?:the\s+)?widow of\b", re.I)
ALLOWED_APPLICATION = re.compile(r"\bwidow\b.{0,140}\b(?:was|who was|having been)\b.{0,65}\bpension\b.{0,45}\bapplication\b", re.I)
LAND_FORM = re.compile(r"\b(?:for a widow who|in order to obtain|for the purpose of obtaining)\b.{0,100}\bbounty[- ]land\b", re.I)
SUPPORTING_AFFIDAVIT = re.compile(r"\b(?:this affidavit to be filed with|in support of (?:her|the) (?:claim|declaration)|in corroboration of)\b", re.I)
LAW_REQUEST = re.compile(r"\b(?:obtain|claim|secure)\b.{0,140}?\b(?:act of congress|act|resolution)\b", re.I)
COLUMNS = ("NAID", "pageNumber", "pageLink", *FIELDS)


def parse_full_date(match):
    raw_day = (match["day"] or match["day2"]).casefold().replace("-", " ").strip()
    digits = re.match(r"\d+", raw_day)
    day = int(digits[0]) if digits else DAY_WORDS.get(raw_day, {"three and twentieth": 23, "two and twentieth": 22}.get(raw_day))
    raw_year = match["year"].casefold().replace("-", " ")
    suffix = re.sub(r"^(?:one thousand )?eight(?:een)? hundred[ ,┃]+(?:(?:and|&) )?", "", raw_year)
    year = int(raw_year) if raw_year.isdecimal() else 1800 + YEAR_WORDS[suffix]
    if not day or not 1775 <= year <= 1910:
        return None
    try:
        return date(year, MONTHS[(match["month"] or match["month2"]).casefold()[:3]], day).isoformat()
    except ValueError:
        return None


def filing_candidates(raw):
    if not FILTER.search(raw) or not PENSION.search(raw):
        return
    text = " ".join(raw.split())
    for match in DATE.finditer(text):
        before = text[max(0, match.start() - 425):match.start()]
        after = text[match.end():match.end() + 950]
        local = before[-220:] + match[0] + after[:550]
        if LAW_QUOTE.search(before[-85:]):
            continue
        when = parse_full_date(match)
        if not when:
            continue
        appearance = APPEARANCE.match(after)
        reference = REFERENCED.search(before)
        direct = DIRECT.search(before)
        if appearance:
            lead = appearance["lead"]
            if not DATE_OPENING.search(before) or DATE.search(lead):
                continue
            if re.search(r"\b(?:act of congress|passed|approved|as amended)\b|\b(?:1[789]\d{2})\b", lead, re.I):
                continue
            testimony = after[appearance.end():]
            if not (DECLARE.search(testimony) and SWORN.search(testimony) and PENSION_CLAIM.search(testimony) and FILTER.search(testimony)):
                continue
            if LAND_FORM.search(before[-220:] + testimony[:450]) or SUPPORTING_AFFIDAVIT.search(testimony[:750]):
                continue
            if LAND.search(testimony[:450]) and not PENSION.search(testimony[:450]):
                continue
            if VETERAN_ROLE.search(testimony[:180]):
                continue
            kind = "sworn_declaration"
            identifies_widow = SELF_IDENTIFIES.search(testimony) or WIDOW_PRECISION.search(testimony[:450])
            support = "attributed" if identifies_widow else "possible"
            request = LAW_REQUEST.search(testimony[:620])
            if request:
                law_date = DATE.search(testimony[request.end():request.end() + 100])
                law_day = parse_full_date(law_date) if law_date else None
                if law_day and law_day > when and law_date.start() < 45:
                    support = "possible"
        elif reference or direct:
            if not FILTER.search(local) or not PENSION.search(local) or RETRO.search(local):
                continue
            kind = "pension_office_received" if reference and reference["verb"].lower() == "received" else "reported_filing"
            filing_context = before + match[0] + after[:180]
            support = "attributed" if ATTRIBUTION.search(filing_context) or ALLOWED_APPLICATION.search(filing_context) else "possible"
        else:
            continue
        yield when, kind, support, local.strip()


def scan_shard(shard, ids):
    import pyarrow.compute as pc
    import pyarrow.parquet as pq

    covered = defaultdict(int)
    found = defaultdict(dict)
    populated = defaultdict(int)
    for batch in pq.ParquetFile(shard).iter_batches(columns=COLUMNS, batch_size=2048):
        rows = batch.filter(pc.is_in(batch.column("NAID"), value_set=ids))
        for row in rows.to_pylist():
            aid = row["NAID"]
            covered[aid] += 1
            if any(row[field] for field in FIELDS):
                populated[aid] += 1
            for field in FIELDS:
                for when, kind, support, excerpt in filing_candidates(row[field] or ""):
                    key = (when, kind, row["pageNumber"])
                    item = found[aid].setdefault(key, {
                        "date": when, "kind": kind, "support": support, "page": row["pageNumber"],
                        "source": row["pageLink"], "fields": [], "excerpt": excerpt,
                    })
                    if support == "attributed" and item["support"] != "attributed":
                        item.update(support=support, excerpt=excerpt)
                    if field not in item["fields"]:
                        item["fields"].append(field)
    return covered, found, populated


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
    pages, populated = defaultdict(int), defaultdict(int)
    evidence = defaultdict(list)
    shards = sorted(args.shards.glob("*.parquet"))
    with ThreadPoolExecutor(max_workers=4) as executor:
        results = executor.map(lambda shard: scan_shard(shard, ids), shards)
        for shard, (covered, found, text_pages) in zip(shards, results, strict=True):
            for aid, count in covered.items():
                pages[aid] += count
                populated[aid] += text_pages[aid]
                evidence[aid].extend(found.get(aid, {}).values())
            print(f"{shard.name} · {sum(pages.values()):,} page records searched so far · {len(pages):,} distinct files", flush=True)
    assert set(pages) == expected
    args.output.write_text(json.dumps({"pages": pages, "text_pages": populated, "evidence": evidence}, ensure_ascii=False))
    print(f"Searched {len(pages):,} files across {sum(pages.values()):,} page records.", flush=True)


if __name__ == "__main__":
    main()
