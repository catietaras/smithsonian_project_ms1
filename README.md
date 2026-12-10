# How Long Did Revolutionary War Widows Wait for a Pension, and Why?

An interactive story by Catie Taras. It follows seven Revolutionary War widows through the pension laws that shaped their claims. Their stories sit alongside two charts that measure different parts of the process, from the date benefits counted to the date a certificate was issued, and from filing to certificate.

## From the archive to the website

![Historical records are cleaned and grouped by file. Screening yields 8,368 benefit-start and certificate pairs. Filing dates can be matched to certificates for 1,427 of those files. Original scans and laws document seven widows’ stories. Both datasets and the stories feed the website.](sites/pension-delay-story/data-architecture.svg)

The research starts with National Archives M804 pension files, available as scans and searchable transcriptions in the Revolution Crossroads corpus. The site also draws on statutes and congressional records.

1. **Organize the records.** Search the transcriptions for names and dates, review the extracted fields, and group pages by their National Archives file ID. The file inventory identifies standard widow claim numbers and flags identifiers shared by multiple digital files.
2. **Measure benefit start to certificate.** Combine the cleaned records with the file inventory and keep one usable date pair per file. The screening step produces [the site’s chart data](sites/pension-delay-story/dist/gap-screened.js) for **8,368 files** and [a JSON export of the same cohort](sites/pension-delay-story/dist/assets/screened-pension-gaps.json).
3. **Measure filing to certificate.** Search filing and certificate text, consult earlier audits and original-page checks where available, and set aside unresolved conflicts. This produces [matched dates for 1,427 of those files](sites/pension-delay-story/dist/assets/widow-filing-to-certificate.json). Of those pairs, **44** were checked against original scans.
4. **Document the seven cases.** The timeline’s dates, laws, and stories are written into the HTML using citations to original records. Selected page images let readers inspect supporting evidence alongside the story.

Each chart groups files by the issue date of the certificate it uses. A file can contain several certificates, so the two charts can use different certificates for the same file. The benefit start is the date from which benefits counted, and the filing date may come from a sworn declaration. Neither interval measures when payment arrived.

## How the website works

![HTML supplies the story and timeline, CSS styles the page, and JavaScript loads chart data and handles interactions. Together they let readers compare the plots and follow the seven dots into the timeline.](sites/pension-delay-story/website-architecture.svg)

The site runs in the browser from static files in [`sites/pension-delay-story/dist/`](sites/pension-delay-story/dist). The data processing happens ahead of time. Previewing the site uses the prepared assets already in that folder.

| Layer | Where to look | What it does |
| --- | --- | --- |
| HTML | [`index.html`](sites/pension-delay-story/dist/index.html) | Holds the title, story, widow and claim IDs, dated timeline events, legal milestones, source links, and scan images. |
| CSS | [`styles.css`](sites/pension-delay-story/dist/styles.css), [`plot-opening.css`](sites/pension-delay-story/dist/plot-opening.css), [`seven-widows.css`](sites/pension-delay-story/dist/seven-widows.css) | Sets typography, responsive layout, colors, chart labels, and timeline marker styles. |
| JavaScript | [`plot-opening.js`](sites/pension-delay-story/dist/plot-opening.js), [`seven-widows.js`](sites/pension-delay-story/dist/seven-widows.js) | Draws the two plots, opens pension boxes, animates the seven rings into the timeline, and makes timeline events interactive. |

The chart code joins the two datasets by widow claim number and archive file ID, so a matched file can move from its position in the first plot to its position in the second. The seven rings use the featured claim IDs in the HTML to find their timeline markers. [`site.js`](sites/pension-delay-story/dist/site.js) starts the appropriate view. The main story uses the two linked plots and the seven-widow timeline. The full timeline, presentation mode, and editorial previews use the separate explorer and scroll controllers in [`app.js`](sites/pension-delay-story/dist/app.js), [`application-comparison.js`](sites/pension-delay-story/dist/application-comparison.js), and [`narrative-scroll.js`](sites/pension-delay-story/dist/narrative-scroll.js).

[`pension-chart-data.js`](sites/pension-delay-story/dist/pension-chart-data.js) defines the legal periods and decodes the shared chart data. [`timeline-content.js`](sites/pension-delay-story/dist/timeline-content.js) holds the law captions, timeline copy, and testimony by event ID.

### Preview locally

From the repository root, run:

```sh
python3 -m http.server 8000 --directory sites/pension-delay-story/dist
```

Open [the local preview](http://localhost:8000/). Serving over HTTP lets the browser fetch the filing-date JSON. The HTML, styles, and scripts run directly from `dist/` without a frontend build step.

## Other project folders

| Folder | Contents |
| --- | --- |
| [`analysis/`](analysis) | Research analysis. The separate research checkout also has data preparation and site data generation scripts. |
| [`search_results/`](search_results) and [`outputs/`](outputs) | Research extracts, matching audits, file inventories, workbooks, and charts. |
| [`research/`](research) and [`validation/`](validation) | Legal chronology, period boundaries, and records used for validation. |
| [`archive/`](archive) | Earlier research snapshots. The [cleanup inventory](CLEANUP_INVENTORY.md) describes those files. |

Depending on the checkout, `deliverables/` and `output/` may hold presentation and PDF exports, while `concepts/` and `work/` may hold design drafts and previews.
