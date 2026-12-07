import fs from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { Presentation, PresentationFile } from "@oai/artifact-tool";

const workspaceDir = "/Users/catietaras/Desktop/smithsonian_project_ms1";
const SKILL_DIR = "/Users/catietaras/.codex/plugins/cache/openai-primary-runtime/presentations/26.1112.11217/skills/presentations";
const RUNTIME_PYTHON = "/Users/catietaras/.cache/codex-runtimes/codex-primary-runtime/dependencies/python/bin/python3";
const buildDir = path.join(workspaceDir, ".codex-build/smithsonian_preview");
const previewDir = path.join(buildDir, "previews");
const outputDir = path.join(workspaceDir, "deliverables");
const FINAL_PPTX = path.join(outputDir, "smithsonian_presentation_preview_plain_english_2026-11-17_v44.pptx");

const { finalizePresentation, resolvePresentationFont, applyPresentationChartFont } = await import(
  pathToFileURL(path.join(SKILL_DIR, "container_tools/artifact_tool_utils.mjs")).href,
);

const FONT = resolvePresentationFont();
const C = {
  navy: "#17324D",
  teal: "#247F77",
  gold: "#D9A63A",
  rust: "#C95E46",
  blue: "#477BAA",
  ink: "#193147",
  slate: "#647987",
  pale: "#E9EFF0",
  paper: "#F7F5F0",
  white: "#FFFFFF",
  grid: "#D7E0E2",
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
    fontSize: opts.fontSize ?? 20,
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
  addText(slide, title, 64, 66, 1152, 66, { fontSize: 34, bold: true, color: C.navy });
  addLine(slide, 64, 142, 1152, C.grid, 2);
  addText(slide, String(deck.slides.items.length), 1170, 688, 46, 16, { fontSize: 10, color: C.slate, align: "right" });
  return slide;
}

function addStat(slide, value, label, left, top, width, color = C.navy) {
  addText(slide, value, left, top, width, 50, { fontSize: 34, bold: true, color });
  addText(slide, label, left, top + 52, width, 48, { fontSize: 15, color: C.slate });
}

function styleChart(chart) {
  applyPresentationChartFont(chart, { fontFamily: FONT });
  return chart;
}

// 1. Cover
{
  const slide = deck.slides.add();
  slide.background.fill = C.navy;
  addText(slide, "Revolutionary War\nwidow pensions", 76, 174, 840, 160, { fontSize: 50, bold: true, color: C.white });
  addText(slide, "by Catie Taras", 76, 370, 500, 48, { fontSize: 23, color: "#DDE8EC" });
  addLine(slide, 76, 516, 310, C.gold, 6);
  addText(slide, "Statistical anomalies in pension amounts received by widows", 76, 550, 820, 34, { fontSize: 16, color: "#DDE8EC" });
  slide.speakerNotes.text = [
    "This deck presents exploratory findings, not final historical conclusions.",
    "Amounts, identities, legal references, and event classifications remain provisional unless the source page has been reviewed.",
  ];
}

// 2. Research question
{
  const slide = baseSlide("Research question and dataset", "Research question");
  addText(slide, "Which Revolutionary War widows received unusually high or low pension amounts?", 64, 254, 720, 140, { fontSize: 36, bold: true, color: C.ink });
  addText(slide, "Statistical anomalies in pension amounts received by Revolutionary War widows.", 64, 424, 720, 70, { fontSize: 19, color: C.slate });
  addLine(slide, 824, 180, 2, C.grid, 384);
  addStat(slide, "40,058", "candidate pages from widow pension files", 864, 184, 300, C.teal);
  addStat(slide, "20,191", "Revolutionary War pension files containing widow records", 864, 316, 300, C.blue);
  addStat(slide, "15,991", "widow record pages with a possible yearly pension amount", 864, 448, 300, C.gold);
  slide.speakerNotes.text = [
    "Sources: README.md, Parts 1 and 3; outputs/publication_charts/overall_statistics.csv.",
  ];
}

// 3. Cleanup process
{
  const slide = baseSlide("How I prepared the pension records", "Methods");
  const steps = [
    ["01", "Searched the source files", "Searched the Hugging Face files for \"widow,\" \"per annum,\" and \"dollar.\""],
    ["02", "Kept the original evidence", "Kept all 40,058 pages and the original text, including zero amounts."],
    ["03", "Organized the details", "Separated possible widow names, dates, amounts, rank, service length, laws, and document types."],
    ["04", "Checked for problems", "Checked for missing or repeated IDs, and made sure each date and service length was placed in the correct group."],
    ["05", "Updated the tables and charts", "Created tables and charts from the cleaned data."],
  ];
  let y = 184;
  for (const [number, heading, body] of steps) {
    addText(slide, number, 72, y, 52, 38, { fontSize: 19, bold: true, color: C.gold });
    addText(slide, heading, 142, y, 330, 38, { fontSize: 21, bold: true, color: C.navy });
    addText(slide, body, 486, y - 2, 680, 62, { fontSize: 16, color: C.slate });
    if (number !== "05") addLine(slide, 142, y + 70, 1024, C.grid, 1);
    y += 94;
  }
  slide.speakerNotes.text = [
    "Sources: README.md, Name cleanup, Consistency checks completed, and Publication chart regeneration.",
    "The 10,424 cleaned-name candidates remain provisional and do not merge people.",
  ];
}

// 4. Cleanup findings
{
  const slide = baseSlide("Only 5.5% of pages have all four comparison fields", "Cleanup findings");
  addText(slide, "A full comparison needs a possible yearly amount, certificate date, service length, and rank on the same page.", 64, 154, 1110, 40, { fontSize: 17, color: C.slate });
  const categories = ["Rank found", "Certificate date found", "Pages assigned to a widow group", "Yearly amount found", "Service length found", "Amount + date found", "All four found"];
  const values = [71.3, 69.2, 69.0, 39.9, 37.3, 27.7, 5.5];
  const chart = slide.charts.add("bar", {
    position: { left: 66, top: 210, width: 780, height: 404 },
    categories,
    series: [{ name: "Share of pages", values, fill: C.teal, points: [{ idx: 5, fill: C.blue }, { idx: 6, fill: C.rust }] }],
    barOptions: { direction: "bar", grouping: "clustered", gapWidth: 42 },
    hasLegend: false,
    xAxis: { min: 0, max: 80, majorUnit: 20, numberFormatCode: "0", textStyle: { fill: C.slate, fontSize: 11 }, majorGridlines: { style: "solid", fill: C.grid, width: 1 }, line: { style: "solid", fill: C.grid, width: 1 } },
    yAxis: { textStyle: { fill: C.ink, fontSize: 12 }, line: { style: "solid", fill: C.grid, width: 1 } },
    dataLabels: { showValue: true, position: "outEnd", numberFormatCode: "0.0", textStyle: { fill: C.ink, fontSize: 11, bold: true } },
    chartFill: C.paper,
    chartLine: { style: "solid", fill: "none", width: 0 },
    plotAreaFill: C.paper,
    plotAreaLine: { style: "solid", fill: "none", width: 0 },
  });
  styleChart(chart);
  addStat(slide, "2,192", "pages have amount, date, service length, and rank", 900, 220, 270, C.rust);
  addStat(slide, "11,104", "pages have both an amount and a date", 900, 354, 270, C.blue);
  addStat(slide, "12,340", "pages have no usable certificate date", 900, 488, 270, C.gold);
  slide.speakerNotes.text = [
    "Source: outputs/key_findings_charts/analysis_readiness_summary.csv.",
    "Percentages use all 40,058 candidate pages as the denominator.",
  ];
}

// 5. Law categorization
{
  const slide = baseSlide("Certificate dates grouped between major pension-law changes", "Certificate periods");
  addText(slide, "Each period begins on the date of a major law enactment and ends the day before the next.\nPension laws could change eligibility, payment amounts, or benefit duration.", 64, 154, 1120, 60, { fontSize: 17, color: C.slate });
  const categories = [
    "No certificate date found",
    "February 3, 1853 or later",
    "July 29, 1848 to February 2, 1853",
    "February 2 to July 28, 1848",
    "June 17, 1844 to February 1, 1848",
    "March 3, 1843 to June 16, 1844",
    "July 7, 1838 to March 2, 1843",
    "July 4, 1836 to July 6, 1838",
    "Before July 4, 1836",
  ];
  const values = [12340, 4259, 5675, 1004, 3570, 5669, 4747, 1865, 929];
  const chart = slide.charts.add("bar", {
    position: { left: 62, top: 218, width: 1148, height: 396 },
    categories,
    series: [{ name: "Candidate pages", values, fill: C.teal, points: [{ idx: 0, fill: C.rust }, { idx: 8, fill: C.blue }] }],
    barOptions: { direction: "bar", grouping: "clustered", gapWidth: 34 },
    hasLegend: false,
    xAxis: { min: 0, max: 14000, majorUnit: 2000, numberFormatCode: "#,##0", textStyle: { fill: C.slate, fontSize: 11 }, majorGridlines: { style: "solid", fill: C.grid, width: 1 }, line: { style: "solid", fill: C.grid, width: 1 } },
    yAxis: { textStyle: { fill: C.ink, fontSize: 11 }, line: { style: "solid", fill: C.grid, width: 1 } },
    dataLabels: { showValue: true, position: "outEnd", numberFormatCode: "0", textStyle: { fill: C.ink, fontSize: 11, bold: true } },
    chartFill: C.paper,
    chartLine: { style: "solid", fill: "none", width: 0 },
    plotAreaFill: C.paper,
    plotAreaLine: { style: "solid", fill: "none", width: 0 },
  });
  styleChart(chart);
  slide.speakerNotes.text = [
    "Source: outputs/publication_charts/period_summary.csv.",
    "Boundaries: research/proposed_period_boundaries_1780_1899.csv and README.md, Chronology and analytical periods.",
    "Counts use all 40,058 candidate pages. The seven implemented periods begin July 4, 1836. Earlier and unresolved certificate dates remain separate.",
    "The chart groups pages by extracted certificate issue date, not by governing law or pension commencement date.",
  ];
}

// 6. Top findings
{
  const slide = baseSlide("Findings from the pension records cleanup", "What we found");
  const findings = [
    ["01", "A few high amounts raise the overall average", "Yearly amounts average $75.22, while half are $50 or less. Only 1% exceed $525. The maximum is $2,100.", C.teal],
    ["02", "Longer service and captain rank show higher amounts in one period", "For certificates dated 1836 to 1838, median amounts are $30 for 6 to 12 months of service and $80 for 24 months or more. The 16 captain pages have a median of $273.33.", C.rust],
    ["03", "Records for 858 widows contain more than one yearly amount", "The reason is not yet known. Reviewing the original pages may show a pension change, repeated paperwork, an extraction error, or pages linked to the wrong widow.", C.gold],
  ];
  let y = 182;
  for (const [number, heading, body, color] of findings) {
    addText(slide, number, 70, y, 60, 44, { fontSize: 22, bold: true, color });
    addText(slide, heading, 150, y, 1000, 46, { fontSize: 27, bold: true, color: C.navy });
    addText(slide, body, 150, y + 54, 990, 74, { fontSize: 17, color: C.slate });
    if (number !== "03") addLine(slide, 150, y + 146, 1000, C.grid, 2);
    y += 166;
  }
  slide.speakerNotes.text = [
    "Sources: README.md, Page-level and provisional widow-level results; outputs/publication_charts/overall_statistics.csv; outputs/key_findings_charts/widow_group_amount_status.csv; outputs/rank_service_group_summary.csv.",
  ];
}

// 7. Questions raised by the cleanup
{
  const slide = baseSlide("Questions raised by the data cleanup", "Next work");
  const next = [
    ["1", "Which pages belong to each widow?", "Check names and page links before comparing amounts."],
    ["2", "What does each amount represent?", "Review the scan to confirm an annual pension amount and whether the record shows an initial award, change, reissue, or cancellation."],
    ["3", "Why does a widow's record show several amounts?", "Determine whether the difference reflects a pension change, repeated paperwork, an extraction error, or pages linked to the wrong widow."],
    ["4", "Which date and law apply?", "Keep the certificate date, payment start date, and governing law separate."],
    ["5", "Which amounts remain unusual?", "Compare verified amounts among widows from the same period with similar rank and service."],
  ];
  let y = 190;
  for (const [number, heading, body] of next) {
    addText(slide, number, 72, y, 42, 36, { fontSize: 19, bold: true, color: C.gold });
    addText(slide, heading, 132, y, 390, 56, { fontSize: 20, bold: true, color: C.navy });
    addText(slide, body, 536, y - 2, 620, 66, { fontSize: 16, color: C.slate });
    y += 88;
  }
  addLine(slide, 64, 648, 1152, C.gold, 4);
  slide.speakerNotes.text = [
    "Sources: README.md, Anomaly-candidate analysis, Challenges and remaining questions; validation/REVIEW_GUIDE.md.",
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
  explicitTotalSlideCount: 7,
  requiredNativeTableOwnerSlides: [],
  requiredNativeChartOwnerSlides: [4, 5],
  materializeLiteralChartWorkbooks: true,
  fontPolicy: { basis: "design", families: [FONT, "Arial"] },
  verifyArtifactToolImport: true,
  receiptPath: path.join(stagingDir, "smithsonian_presentation_preview_plain_english_v44.validation.json"),
});

console.log(JSON.stringify({ finalPath: FINAL_PPTX, font: FONT, validation: result }, null, 2));
