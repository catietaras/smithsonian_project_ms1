import fs from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { Presentation, PresentationFile } from "@oai/artifact-tool";

const workspaceDir = "/Users/catietaras/Desktop/smithsonian_project_ms1";
const SKILL_DIR = "/Users/catietaras/.codex/plugins/cache/openai-primary-runtime/presentations/26.1112.11217/skills/presentations";
const RUNTIME_PYTHON = "/Users/catietaras/.cache/codex-runtimes/codex-primary-runtime/dependencies/python/bin/python3";
const buildDir = path.join(workspaceDir, ".codex-build/smithsonian_progress");
const previewDir = path.join(buildDir, "previews");
const outputDir = path.join(workspaceDir, "deliverables");
const FINAL_PPTX = path.join(outputDir, "smithsonian_progress_and_findings_2026-11-17_v3.pptx");

const { finalizePresentation, resolvePresentationFont, applyPresentationChartFont } = await import(
  pathToFileURL(path.join(SKILL_DIR, "container_tools/artifact_tool_utils.mjs")).href
);

const FONT = resolvePresentationFont();
const C = {
  navy: "#17324D",
  teal: "#247F77",
  gold: "#D9A63A",
  rust: "#C95E46",
  blue: "#477BAA",
  ink: "#193147",
  slate: "#6E8292",
  pale: "#EEF2F3",
  paper: "#F7F5F0",
  white: "#FFFFFF",
  grid: "#DCE4E7",
};

const deck = Presentation.create({ slideSize: { width: 1280, height: 720 } });

function addText(slide, text, left, top, width, height, opts = {}) {
  const shape = slide.shapes.add({
    geometry: "textbox",
    position: { left, top, width, height },
    fill: opts.fill ?? "none",
    line: opts.line ?? { style: "solid", fill: "none", width: 0 },
  });
  shape.text = text;
  shape.text.style = {
    fontFamily: FONT,
    fontSize: opts.fontSize ?? 22,
    bold: opts.bold ?? false,
    color: opts.color ?? C.ink,
    alignment: opts.align ?? "left",
    verticalAlignment: opts.valign ?? "top",
  };
  return shape;
}

function addLine(slide, left, top, width, color = C.grid, height = 2) {
  slide.shapes.add({
    geometry: "rect",
    position: { left, top, width, height },
    fill: color,
    line: { style: "solid", fill: "none", width: 0 },
  });
}

function baseSlide(title, section) {
  const slide = deck.slides.add();
  slide.background.fill = C.paper;
  addText(slide, section.toUpperCase(), 64, 34, 520, 24, { fontSize: 12, bold: true, color: C.teal });
  addText(slide, title, 64, 68, 1152, 74, { fontSize: 34, bold: true, color: C.navy });
  addLine(slide, 64, 145, 1152, C.grid, 2);
  addText(slide, "Smithsonian widow-pension project", 64, 688, 420, 16, { fontSize: 10, color: C.slate });
  addText(slide, String(deck.slides.items.length), 1170, 688, 46, 16, { fontSize: 10, color: C.slate, align: "right" });
  return slide;
}

function addStat(slide, value, label, left, top, width, color = C.navy) {
  addText(slide, value, left, top, width, 58, { fontSize: 36, bold: true, color });
  addText(slide, label, left, top + 60, width, 60, { fontSize: 16, color: C.slate });
}

function addChartFont(chart) {
  applyPresentationChartFont(chart, { fontFamily: FONT });
  return chart;
}

// 1. Cover
{
  const slide = deck.slides.add();
  slide.background.fill = C.navy;
  addText(slide, "SMITHSONIAN RESEARCH PROGRESS", 76, 72, 720, 28, { fontSize: 13, bold: true, color: "#A7D6D0" });
  addText(slide, "Revolutionary War\nwidow pensions", 76, 174, 830, 160, { fontSize: 50, bold: true, color: C.white });
  addText(slide, "Progress, findings, and next steps", 76, 370, 780, 76, { fontSize: 23, color: "#DDE8EC" });
  addLine(slide, 76, 520, 310, C.gold, 6);
  addText(slide, "Progress update, November 2026", 76, 554, 520, 30, { fontSize: 16, color: "#DDE8EC" });
  addText(slide, "Preliminary results from OCR-derived candidate pages", 76, 620, 760, 28, { fontSize: 13, color: "#AFC1CC" });
  slide.speakerNotes.text = [
    "Open by framing this as a progress report, not a final historical conclusion.",
    "The dataset contains OCR-derived candidate pages. Amounts and identities remain provisional.",
  ];
}

// 2. Research question and corpus
{
  const slide = baseSlide("Research question and dataset", "Project scope");
  addText(slide, "Which pension-rate candidates remain unusually high or low after accounting for period, rank, and service length?", 64, 182, 720, 120, { fontSize: 28, bold: true, color: C.ink });
  addText(slide, "The project identifies records for source review. A statistical flag does not confirm a pension rate, error, or fraud.", 64, 326, 720, 104, { fontSize: 19, color: C.slate });
  addLine(slide, 826, 182, 2, C.grid, 390);
  addStat(slide, "40,058", "candidate pages retained", 866, 188, 300, C.teal);
  addStat(slide, "20,191", "pension files represented", 866, 324, 300, C.blue);
  addStat(slide, "15,991", "pages with a numeric amount", 866, 460, 300, C.gold);
  addText(slide, "Unit of analysis", 64, 492, 220, 28, { fontSize: 15, bold: true, color: C.teal });
  addText(slide, "One row is one candidate page, not one widow, award, or payment. A file may contain repeated certificates, changes, reissues, or multiple people.", 64, 526, 700, 94, { fontSize: 18, color: C.ink });
  slide.speakerNotes.text = [
    "Sources: README.md, Part 3; outputs/publication_charts/overall_statistics.csv.",
    "Presenter cue: emphasize that the project identifies research leads and preserves uncertainty.",
  ];
}

// 3. Work completed
{
  const slide = baseSlide("Work completed so far", "Progress");
  const steps = [
    ["01", "Structured the OCR results", "Separated dates, law references, event status, rank, service length, and amount evidence."],
    ["02", "Cleaned without deleting", "Kept all 40,058 records and original values. Added provisional name and identity fields."],
    ["03", "Checked the outputs", "Validated IDs, amounts, dates, duration groups, period assignments, missingness, and chart totals."],
    ["04", "Built the historical framework", "Verified seven notebook law boundaries and drafted 21 proposed periods from 1780 onward."],
    ["05", "Rebuilt the charts", "Recomputed every chart from the November 15 checkpoint. All 19 recorded checks passed."],
  ];
  let y = 174;
  for (const [n, head, body] of steps) {
    addText(slide, n, 70, y, 54, 40, { fontSize: 19, bold: true, color: C.gold });
    addText(slide, head, 142, y, 360, 40, { fontSize: 21, bold: true, color: C.navy });
    addText(slide, body, 504, y - 2, 660, 70, { fontSize: 16, color: C.slate });
    if (n !== "05") addLine(slide, 142, y + 72, 1022, C.grid, 1);
    y += 99;
  }
  slide.speakerNotes.text = [
    "Sources: README.md; CHANGELOG.md; outputs/publication_charts/chart_validation.csv.",
    "AI generated portions of the Python code under researcher direction. The researcher reviewed code, counts, sample transformations, and outputs. These checks do not verify every historical value.",
  ];
}

// 4. Methodological guardrails
{
  const slide = baseSlide("Key distinctions", "Method");
  addText(slide, "The analysis now separates dates, legal authority, events, and people.", 64, 178, 1110, 66, { fontSize: 27, bold: true, color: C.ink });
  const items = [
    ["Certificate date", "Dates the document. It does not identify the governing law."],
    ["Governing law", "Needs direct record evidence. A later certificate may cite an earlier law."],
    ["Event status", "Change, reissue, cancellation, and supersession cues remain separate from an initial award."],
    ["Provisional widow group", "Links pages within a file for analysis. It does not verify a person's identity."],
  ];
  let y = 280;
  for (const [head, body] of items) {
    addText(slide, head, 74, y, 280, 38, { fontSize: 19, bold: true, color: C.teal });
    addText(slide, body, 380, y, 790, 54, { fontSize: 18, color: C.ink });
    y += 86;
  }
  addLine(slide, 64, 632, 1152, C.gold, 4);
  addText(slide, "Current summaries use seven certificate-date periods beginning in 1836. The proposed 21-period framework is not yet implemented.", 64, 648, 1090, 34, { fontSize: 15, bold: true, color: C.navy });
  slide.speakerNotes.text = [
    "Sources: README.md, Chronology and analytical periods; research/proposed_period_boundaries_1780_1899.csv; research/widow_pension_legislation_chronology.csv.",
  ];
}

// 5. Analysis readiness
{
  const slide = baseSlide("Only 5.5% of pages contain all four comparison fields", "Finding 1");
  addText(slide, "Detailed comparisons require amount, certificate date, service length, and rank on the same page.", 64, 153, 1110, 42, { fontSize: 17, color: C.slate });
  const categories = ["Rank", "Certificate date", "Widow group", "Numeric amount", "Service duration", "Amount + date", "All four fields"];
  const values = [71.3, 69.2, 69.0, 39.9, 37.3, 27.7, 5.5];
  const chart = slide.charts.add("bar", {
    position: { left: 78, top: 212, width: 1090, height: 398 },
    categories,
    series: [{ name: "Share of all pages", values, fill: C.teal, points: [{ idx: 5, fill: C.blue }, { idx: 6, fill: C.rust }] }],
    barOptions: { direction: "bar", grouping: "clustered", gapWidth: 44 },
    hasLegend: false,
    xAxis: { min: 0, max: 100, majorUnit: 25, numberFormatCode: "0", textStyle: { fill: C.slate, fontSize: 12 }, majorGridlines: { style: "solid", fill: C.grid, width: 1 }, line: { style: "solid", fill: C.grid, width: 1 } },
    yAxis: { textStyle: { fill: C.ink, fontSize: 13 }, line: { style: "solid", fill: C.grid, width: 1 } },
    dataLabels: { showValue: true, position: "outEnd", numberFormatCode: "0.0", textStyle: { fill: C.ink, fontSize: 12, bold: true } },
    chartFill: C.paper,
    chartLine: { style: "solid", fill: "none", width: 0 },
    plotAreaFill: C.paper,
    plotAreaLine: { style: "solid", fill: "none", width: 0 },
  });
  addChartFont(chart);
  addText(slide, "2,192 of 40,058 pages contain all four fields. Missing data does not imply an ordinary record.", 80, 626, 1060, 42, { fontSize: 15, bold: true, color: C.navy });
  slide.speakerNotes.text = [
    "Source: outputs/key_findings_charts/analysis_readiness_summary.csv.",
    "The value-axis labels are percentages of all 40,058 candidate pages.",
  ];
}

// 6. Period patterns
{
  const slide = baseSlide("Means exceed medians in every period", "Finding 2");
  addText(slide, "The consistent gap indicates right skew. Medians are a better starting point for comparison.", 64, 153, 1115, 48, { fontSize: 17, color: C.slate });
  const cats = ["Before 1836", "1836–38", "1838–43", "1843–44", "1844–48", "Early 1848", "1848–53", "1853 onward", "Date unresolved"];
  const means = [88.56, 98.98, 65.02, 65.17, 65.89, 70.88, 86.82, 84.38, 69.20];
  const medians = [66.66, 63.77, 40.47, 43.33, 42.00, 46.66, 60.00, 76.00, 46.66];
  const chart = slide.charts.add("bar", {
    position: { left: 62, top: 220, width: 1150, height: 370 },
    categories: cats,
    series: [
      { name: "Mean", values: means, fill: C.teal },
      { name: "Median", values: medians, fill: C.gold },
    ],
    barOptions: { direction: "column", grouping: "clustered", gapWidth: 46 },
    hasLegend: true,
    legend: { position: "bottom", overlay: false, textStyle: { fill: C.ink, fontSize: 12 } },
    xAxis: { textStyle: { fill: C.slate, fontSize: 10 }, line: { style: "solid", fill: C.grid, width: 1 } },
    yAxis: { min: 0, max: 120, majorUnit: 20, numberFormatCode: "$0", textStyle: { fill: C.slate, fontSize: 11 }, majorGridlines: { style: "solid", fill: C.grid, width: 1 }, line: { style: "solid", fill: C.grid, width: 1 } },
    chartFill: C.paper,
    chartLine: { style: "solid", fill: "none", width: 0 },
    plotAreaFill: C.paper,
    plotAreaLine: { style: "solid", fill: "none", width: 0 },
  });
  addChartFont(chart);
  addText(slide, "Numeric amount coverage ranges from 24.5% to 60.0% by period.", 80, 620, 1060, 34, { fontSize: 15, bold: true, color: C.navy });
  slide.speakerNotes.text = [
    "Source: outputs/key_findings_charts/period_key_findings_summary.csv.",
    "These are extracted annual-rate candidates in historical dollars, not inflation-adjusted or source-confirmed payments.",
  ];
}

// 7. Overall distribution and group variation
{
  const slide = baseSlide("Amount candidates are right-skewed", "Finding 3");
  addStat(slide, "$75.22", "mean, 15,991 numeric pages", 70, 180, 230, C.teal);
  addStat(slide, "$50.00", "median, numeric pages", 330, 180, 220, C.gold);
  addStat(slide, "$525", "99th percentile", 580, 180, 180, C.blue);
  addStat(slide, "$2,100", "maximum candidate", 790, 180, 210, C.rust);
  addText(slide, "Provisional widow groups", 70, 346, 420, 38, { fontSize: 23, bold: true, color: C.navy });
  const chart = slide.charts.add("doughnut", {
    position: { left: 66, top: 386, width: 530, height: 260 },
    categories: ["No numeric amount", "One distinct amount", "Multiple distinct amounts"],
    series: [{ name: "Provisional widow groups", values: [7815, 6845, 858], points: [{ idx: 0, fill: C.grid }, { idx: 1, fill: C.teal }, { idx: 2, fill: C.rust }] }],
    doughnutOptions: { holeSize: 58 },
    dataLabels: { showPercent: true, position: "bestFit", numberFormatCode: "0.0%", textStyle: { fill: C.ink, fontSize: 11, bold: true } },
    legend: { position: "right", overlay: false, textStyle: { fill: C.ink, fontSize: 11 } },
    chartFill: C.paper,
    chartLine: { style: "solid", fill: "none", width: 0 },
    plotAreaFill: C.paper,
    plotAreaLine: { style: "solid", fill: "none", width: 0 },
  });
  addChartFont(chart);
  addText(slide, "858 groups have multiple amounts", 680, 394, 480, 74, { fontSize: 28, bold: true, color: C.rust });
  addText(slide, "Multiple amounts may reflect a valid increase, reissue, administrative record, or extraction error. Each case needs source review.", 680, 486, 470, 126, { fontSize: 18, color: C.ink });
  slide.speakerNotes.text = [
    "Sources: outputs/publication_charts/overall_statistics.csv; outputs/key_findings_charts/widow_group_amount_status.csv.",
    "The maximum is not the 99th percentile. The 99th percentile is $525; the full observed candidate range is $0 to $2,100.",
  ];
}

// 8. Rank and duration
{
  const slide = baseSlide("Early comparisons vary by service length and rank", "Finding 4");
  addText(slide, "1836–1838 certificate period", 64, 154, 520, 34, { fontSize: 18, bold: true, color: C.teal });
  const durationChart = slide.charts.add("bar", {
    position: { left: 64, top: 214, width: 550, height: 330 },
    title: "Median by service duration",
    titleTextStyle: { fill: C.navy, fontSize: 16, bold: true },
    categories: ["6 to <12 months", "12 to <24 months", "24 months or more"],
    series: [{ name: "Median candidate", values: [30.00, 57.56, 80.00], fill: C.teal }],
    barOptions: { direction: "bar", grouping: "clustered", gapWidth: 52 },
    hasLegend: false,
    xAxis: { min: 0, max: 100, majorUnit: 20, numberFormatCode: "$0", textStyle: { fill: C.slate, fontSize: 11 }, majorGridlines: { style: "solid", fill: C.grid, width: 1 }, line: { style: "solid", fill: C.grid, width: 1 } },
    yAxis: { textStyle: { fill: C.ink, fontSize: 12 }, line: { style: "solid", fill: C.grid, width: 1 } },
    dataLabels: { showValue: true, position: "outEnd", numberFormatCode: "$0.00", textStyle: { fill: C.ink, fontSize: 11, bold: true } },
    chartFill: C.paper, chartLine: { style: "solid", fill: "none", width: 0 }, plotAreaFill: C.paper, plotAreaLine: { style: "solid", fill: "none", width: 0 },
  });
  addChartFont(durationChart);
  const rankChart = slide.charts.add("bar", {
    position: { left: 672, top: 214, width: 540, height: 330 },
    title: "Selected rank medians",
    titleTextStyle: { fill: C.navy, fontSize: 16, bold: true },
    categories: ["Private (n=450)", "Sergeant (n=27)", "Captain (n=16)"],
    series: [{ name: "Median candidate", values: [45.25, 108.00, 273.34], fill: C.gold, points: [{ idx: 2, fill: C.rust }] }],
    barOptions: { direction: "bar", grouping: "clustered", gapWidth: 52 },
    hasLegend: false,
    xAxis: { min: 0, max: 320, majorUnit: 80, numberFormatCode: "$0", textStyle: { fill: C.slate, fontSize: 11 }, majorGridlines: { style: "solid", fill: C.grid, width: 1 }, line: { style: "solid", fill: C.grid, width: 1 } },
    yAxis: { textStyle: { fill: C.ink, fontSize: 12 }, line: { style: "solid", fill: C.grid, width: 1 } },
    dataLabels: { showValue: true, position: "outEnd", numberFormatCode: "$0.00", textStyle: { fill: C.ink, fontSize: 11, bold: true } },
    chartFill: C.paper, chartLine: { style: "solid", fill: "none", width: 0 }, plotAreaFill: C.paper, plotAreaLine: { style: "solid", fill: "none", width: 0 },
  });
  addChartFont(rankChart);
  addText(slide, "These groups differ in other ways, and some samples are small. The results are descriptive, not causal.", 72, 586, 1090, 54, { fontSize: 17, bold: true, color: C.navy });
  slide.speakerNotes.text = [
    "Sources: outputs/publication_charts/period_duration_summary.csv; outputs/rank_service_group_summary.csv.",
    "Duration chart omits the under-six-month and unresolved groups for clarity. Rank chart shows selected groups with at least 10 numeric candidates.",
  ];
}

// 9. Historical framework
{
  const slide = baseSlide("Historical framework: 21 proposed periods, 7 in current analysis", "Historical context");
  addText(slide, "1780", 74, 178, 110, 50, { fontSize: 31, bold: true, color: C.gold });
  addText(slide, "First national authority in scope. Limited to qualifying officers and state implementation.", 190, 180, 900, 58, { fontSize: 18, color: C.ink });
  addLine(slide, 74, 250, 1090, C.grid, 2);
  addText(slide, "1836", 74, 282, 110, 50, { fontSize: 31, bold: true, color: C.teal });
  addText(slide, "Broad federal Revolutionary widow-pension sequence begins.", 190, 284, 900, 58, { fontSize: 18, color: C.ink });
  addLine(slide, 74, 354, 1090, C.grid, 2);
  addText(slide, "1848", 74, 386, 110, 50, { fontSize: 31, bold: true, color: C.blue });
  addText(slide, "Life benefits and wider marriage-date eligibility expand coverage.", 190, 388, 900, 58, { fontSize: 18, color: C.ink });
  addLine(slide, 74, 458, 1090, C.grid, 2);
  addText(slide, "1867–78", 74, 490, 160, 50, { fontSize: 31, bold: true, color: C.rust });
  addText(slide, "Rate equalization, an $8 monthly floor, consolidation, and wider eligibility change the comparison context.", 244, 492, 880, 64, { fontSize: 18, color: C.ink });
  addText(slide, "Why this matters", 74, 596, 190, 30, { fontSize: 16, bold: true, color: C.teal });
  addText(slide, "An amount may look unusual across the full dataset but ordinary within the correct legal context.", 274, 594, 855, 54, { fontSize: 18, bold: true, color: C.navy });
  slide.speakerNotes.text = [
    "Sources: research/widow_pension_legislation_chronology.csv; research/proposed_period_boundaries_1780_1899.csv.",
    "The 21-period framework is proposed only. Two early boundaries include an unknown day in 1794, and the 1899 endpoint is unverified and likely an OCR error.",
  ];
}

// 10. Next steps
{
  const slide = baseSlide("Next steps", "Next steps");
  addText(slide, "Build a source-linked anomaly table that separates statistical rarity from historical explanation.", 64, 174, 1110, 70, { fontSize: 27, bold: true, color: C.ink });
  const next = [
    ["1", "Update anomaly candidates", "Flag high and low values overall and within comparison groups. Label groups that cannot be assessed."],
    ["2", "Align historical periods", "Map the proposed 21 periods to current summaries without treating certificate date as governing law."],
    ["3", "Review source pages", "Check amounts, event status, names, service details, and context for the strongest leads."],
    ["4", "Test extraction quality", "Complete the candidate page and rejected file samples before reporting extraction accuracy or estimating missed awards."],
    ["5", "Build an interactive view", "Link each distribution and filter to its source passage and page."],
  ];
  let y = 274;
  for (const [n, head, body] of next) {
    addText(slide, n, 72, y, 40, 38, { fontSize: 20, bold: true, color: C.gold });
    addText(slide, head, 132, y, 350, 38, { fontSize: 20, bold: true, color: C.navy });
    addText(slide, body, 500, y - 2, 650, 58, { fontSize: 16, color: C.slate });
    y += 76;
  }
  addLine(slide, 64, 654, 1152, C.gold, 4);
  addText(slide, "Next review question: Which candidates remain unusual after using the correct comparison group and source context?", 64, 666, 1100, 34, { fontSize: 15, bold: true, color: C.navy });
  slide.speakerNotes.text = [
    "Sources: README.md, Anomaly-candidate analysis and Challenges and remaining questions; validation/REVIEW_GUIDE.md.",
  ];
}

async function writeBlob(filePath, blob) {
  await fs.writeFile(filePath, new Uint8Array(await blob.arrayBuffer()));
}

await fs.mkdir(previewDir, { recursive: true });
await fs.mkdir(outputDir, { recursive: true });

for (const [index, slide] of deck.slides.items.entries()) {
  const stem = `slide-${String(index + 1).padStart(2, "0")}`;
  await writeBlob(path.join(previewDir, `${stem}.png`), await deck.export({ slide, format: "png", scale: 1 }));
}
await writeBlob(path.join(buildDir, "deck-montage.webp"), await deck.export({ format: "webp", montage: true }));

const stagingDir = path.join(buildDir, "finalizer");
await fs.mkdir(stagingDir, { recursive: true });
const candidatePath = path.join(stagingDir, "candidate.pptx");
await (await PresentationFile.exportPptx(deck)).save(candidatePath);

const result = await finalizePresentation({
  workspaceDir,
  candidatePath,
  finalPath: FINAL_PPTX,
  pythonExecutable: RUNTIME_PYTHON,
  integrityValidatorPath: path.join(SKILL_DIR, "container_tools/inspect_presentation_package_integrity.py"),
  layoutValidatorPath: path.join(SKILL_DIR, "container_tools/inspect_presentation_layout_geometry.py"),
  layoutArgs: ["--expected-slide-size-emu", "12192000,6858000", "--validate-heading-fit"],
  explicitTotalSlideCount: 10,
  requiredNativeTableOwnerSlides: [],
  requiredNativeChartOwnerSlides: [5, 6, 7, 8],
  materializeLiteralChartWorkbooks: true,
  fontPolicy: { basis: "design", families: [FONT, "Arial"] },
  verifyArtifactToolImport: true,
  receiptPath: path.join(stagingDir, "smithsonian_progress_and_findings_v3.validation.json"),
});

console.log(JSON.stringify({ finalPath: FINAL_PPTX, font: FONT, validation: result }, null, 2));
