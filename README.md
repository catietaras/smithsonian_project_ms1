# How Long Did Revolutionary War Widows Wait for a Pension, and Why?

An interactive story by Catie Taras. It follows seven Revolutionary War widows through the pension laws that shaped their claims. Their stories sit alongside two charts that measure different parts of the process, from the date benefits counted to the date a certificate was issued, and from filing to certificate.

[Open the interactive project](https://catietaras.github.io/smithsonian_project_ms1/)

## Abstract

How long did Revolutionary War widows wait for a pension, and why? I searched transcriptions of 78,745 Revolutionary War pension files from the National Archives for widows’ claims. I identified 8,368 files with a benefit start date and a certificate date, then matched an application date to a certificate in 1,427 of those files. The first scatter plot shows how far back benefits counted. The second shows how long it took to issue a certificate after a widow filed. The certificate date is the endpoint in both plots because first-payment dates were rarely documented.

The median gap from benefit start to certificate was 3.63 years, and the median from filing to certificate was 146 days. I chose seven files with enough evidence to follow the widows’ claims on a timeline of pension laws. Mary Walden waited nearly 12 years after her second husband died before a new law let her apply. Her certificate was issued 59 days after she filed. Pamela Allen died while her claim was pending, and her certificate named her surviving children six years later. Their files show how eligibility, required evidence, and decisions by officials could affect when a widow received a certificate.

## Screenshots

1. Project opening

   ![Project title on the opening screen](screenshots/01-project-opening.png)

2. Benefit start to certificate

   ![Scatter plot of benefit-start-to-certificate gaps for 8,368 files, grouped by legal period](screenshots/02-benefit-start-to-certificate.png)

3. Application to certificate

   ![Scatter plot of application-to-certificate gaps for 1,427 matched files](screenshots/03-application-to-certificate.png)

4. Dinah Van Cleef and the 1836 law

   ![Timeline showing Dinah Van Cleef’s open record box, testimony, and why she qualified in 1836](screenshots/04-dinah-van-cleef.png)

5. Esther Damon and the conclusion

   ![Timeline ending with Esther Damon’s pension increase and death, followed by the conclusion](screenshots/05-esther-damon-and-conclusion.png)

## From the archive to the website

![Historical records are cleaned and grouped by file. Screening yields 8,368 benefit-start and certificate pairs. Filing dates can be matched to certificates for 1,427 of those files. Original scans and laws document seven widows’ stories. Both datasets and the stories feed the website.](sites/pension-delay-story/data-architecture.svg)

The research starts with National Archives M804 pension files. The site also draws on statutes and congressional records. [File-level transcriptions](https://huggingface.co/datasets/RevolutionCrossroads/nara_revolutionary_war_pension_files_PDFs) and [page-level transcriptions](https://huggingface.co/datasets/RevolutionCrossroads/nara_revolutionary_war_pension_files) are available from Revolution Crossroads.

1. **Organize the records.** Search the transcriptions for names and dates, review the extracted fields, and group pages by their National Archives file ID. The file inventory identifies standard widow claim numbers and flags identifiers shared by multiple digital files.
2. **Measure benefit start to certificate.** Combine the cleaned records with the file inventory and keep one usable date pair per file. The screening step produces [the site’s chart data](sites/pension-delay-story/dist/gap-screened.js) for **8,368 files** and [a JSON export of the same cohort](sites/pension-delay-story/dist/assets/screened-pension-gaps.json).
3. **Measure filing to certificate.** Search filing and certificate text, consult earlier audits and original-page checks where available, and set aside unresolved conflicts. This produces [matched dates for 1,427 of those files](sites/pension-delay-story/dist/assets/widow-filing-to-certificate.json). Of those pairs, **44** were checked against original scans.
4. **Document the seven cases.** The timeline’s dates, laws, and stories are written into the HTML using citations to original records. Selected page images let readers inspect supporting evidence alongside the story.

Each chart groups files by the issue date of the certificate it uses. A file can contain several certificates, so the two charts can use different certificates for the same file. The benefit start is the date from which benefits counted, and the filing date may come from a sworn declaration. Neither interval measures when payment arrived.

## Rebuild the chart data

Both chart datasets can be rebuilt offline with Python 3.10 or newer. Start at the repository root. These commands write to a temporary directory for comparison with the files already used by the site.

```sh
rebuild=$(mktemp -d)

python3 sites/pension-delay-story/scripts/build-screened-gap-data.py \
  --output "$rebuild/gap-screened.js" \
  --download "$rebuild/screened-pension-gaps.json"

python3 analysis/build_widow_filing_inventory.py \
  search_results/scan_evidence/filing.json.gz \
  search_results/scan_evidence/certificate.json.gz \
  --output "$rebuild/widow-filing-to-certificate.json" \
  --audit-output "$rebuild/widow-broad-filing-inventory.json"

cmp "$rebuild/gap-screened.js" sites/pension-delay-story/dist/gap-screened.js
cmp "$rebuild/screened-pension-gaps.json" sites/pension-delay-story/dist/assets/screened-pension-gaps.json
cmp "$rebuild/widow-filing-to-certificate.json" sites/pension-delay-story/dist/assets/widow-filing-to-certificate.json
cmp "$rebuild/widow-broad-filing-inventory.json" search_results/widow_broad_filing_inventory.json
```

The first script reads the [cleaned checkpoint](search_results/widow_pension_cleaning_checkpoint_20261115_100002.csv) and the [file inventory](outputs/w_file_analysis/w_file_inventory.csv). The second uses the checked-in copy of the first cohort, the [saved filing and certificate scans](search_results/scan_evidence), the [earlier match audit](search_results/widow_application_certificate_match_audit_without_required_law.json), and the [first-award match audit](search_results/widow_first_award_match_audit.json). Its output audit records how each plotted pair was matched and why other files were set aside.

The [cleaning notebook](smithsonian_pensions_cleaning.ipynb) documents the original extraction and manual review. [The inventory builder](analysis/build_w_file_tables.py) uses NumPy and pandas to build file-level tables. The search and scan scripts in [`analysis/`](analysis) use PyArrow to read the external Parquet files. The match rebuild uses the saved scan evidence, so it does not need the Parquet corpus. The compressed search results and their summaries document how the candidate files and dates were found. The original bulk candidate extract is kept locally.

## How the website works

![HTML supplies the story and timeline, CSS styles the page, and JavaScript loads chart data and handles interactions. Together they let readers compare the plots and follow the seven dots into the timeline.](sites/pension-delay-story/website-architecture.svg)

The site runs in the browser from static files in [`sites/pension-delay-story/dist/`](sites/pension-delay-story/dist). The data processing happens ahead of time. Previewing the site uses the prepared assets already in that folder.

| Layer | Where to look | What it does |
| --- | --- | --- |
| HTML | [`index.html`](sites/pension-delay-story/dist/index.html) | Holds the title, story, widow and claim IDs, dated timeline events, legal milestones, source links, and scan images. |
| CSS | [`styles.css`](sites/pension-delay-story/dist/styles.css), [`plot-opening.css`](sites/pension-delay-story/dist/plot-opening.css), [`seven-widows.css`](sites/pension-delay-story/dist/seven-widows.css) | Sets typography, responsive layout, colors, chart labels, and timeline marker styles. |
| JavaScript | [`plot-opening.js`](sites/pension-delay-story/dist/plot-opening.js), [`seven-widows.js`](sites/pension-delay-story/dist/seven-widows.js) | Draws the two plots, opens pension boxes, animates the seven rings into the timeline, and makes timeline events interactive. |

[`site.js`](sites/pension-delay-story/dist/site.js) starts the timeline and both linked plots. [`pension-chart-data.js`](sites/pension-delay-story/dist/pension-chart-data.js) defines the legal periods and loads the chart dataset. The plots join the records by claim number and archive file ID, and the seven featured claim IDs in the HTML connect the dots to their timeline markers.

Each event in [`index.html`](sites/pension-delay-story/dist/index.html) contains its timeline copy, date, record box, and source links. [`seven-widows.js`](sites/pension-delay-story/dist/seven-widows.js) draws the lines, aligns them with the markers, and handles opening records and updating the sticky captions.

### Preview locally

From the repository root, run:

```sh
python3 -m http.server 8000 --directory sites/pension-delay-story/dist
```

Open [the local preview](http://localhost:8000/). Serving over HTTP lets the browser fetch the filing-date JSON. The HTML, styles, and scripts run directly from `dist/` without a frontend build step.

## Research files and archive

| Folder | Contents |
| --- | --- |
| [`analysis/`](analysis) | Corpus search, file inventory, date screening, and matching code. |
| [`search_results/`](search_results) and [`outputs/`](outputs) | Search evidence, cleaned records, audits, file inventories, and figures. |
| [`research/`](research) and [`validation/`](validation) | Legal chronology, period boundaries, and records used for validation. |
| [`screenshots/`](screenshots) | The five submission screenshots shown above. |

The [pre-submission archive branch](https://github.com/catietaras/smithsonian_project_ms1/tree/codex/research-archive-before-submission) preserves the earlier CSV drafts and duplicate snapshots. The [research checkpoint](https://github.com/catietaras/smithsonian_project_ms1/tree/codex/pension-site-before-simplification) has earlier analyses, workbooks, and site packages.
