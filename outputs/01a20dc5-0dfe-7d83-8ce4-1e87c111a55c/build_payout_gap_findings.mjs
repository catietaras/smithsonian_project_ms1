import fs from "node:fs/promises";
import { SpreadsheetFile, Workbook } from "@oai/artifact-tool";

const projectDir = "/Users/catietaras/Desktop/smithsonian_project_ms1";
const outputDir = `${projectDir}/outputs/01a20dc5-0dfe-7d83-8ce4-1e87c111a55c`;
const outputPath = `${outputDir}/pension_delay_findings.xlsx`;
const previewPath = `${outputDir}/pension_delay_findings_preview.png`;
const fontFamily = "Arial";

const adminMetrics = JSON.parse(
  await fs.readFile(`${projectDir}/outputs/w_file_analysis/w_admin_gap_metrics.json`, "utf8"),
);

const periodCsv = await fs.readFile(
  `${projectDir}/outputs/w_file_analysis/w_admin_gap_period_summary.csv`,
  "utf8",
);
const periodBook = await Workbook.fromCSV(periodCsv, { sheetName: "Period" });
const periodValues = periodBook.worksheets.getItem("Period").getUsedRange().values;

const paymentCsv = await fs.readFile(
  `${projectDir}/outputs/w_file_analysis/w_payment_evidence_metrics.csv`,
  "utf8",
);
const paymentBook = await Workbook.fromCSV(paymentCsv, { sheetName: "Payment" });
const paymentRows = paymentBook.worksheets.getItem("Payment").getUsedRange().values;
const paymentMetrics = Object.fromEntries(
  paymentRows.slice(1).map(([metric, value]) => [String(metric), Number(value)]),
);

const workbook = Workbook.create();
const sheet = workbook.worksheets.add("Findings");
sheet.showGridLines = false;
sheet.tabColor = "#1F4E78";

sheet.getRange("A2").values = [["Pension delay and arrears findings"]];
sheet.getRange("A2").format = {
  font: { name: fontFamily, size: 16, bold: true, color: "#17365D" },
};

sheet.getRange("A3").values = [["Scope"]];
sheet.getRange("A3").format.font = { name: fontFamily, size: 10, bold: true, color: "#404040" };
sheet.mergeCells("B3:F3");
sheet.getRange("B3").values = [[
  "Administrative gap = certificate issue date minus pension commencement date. It measures delayed realization of the benefit, not a directly observed payment-receipt interval.",
]];
sheet.getRange("B3:F3").format = {
  font: { name: fontFamily, size: 10, italic: true, color: "#595959" },
  wrapText: true,
  verticalAlignment: "center",
};

sheet.getRange("A5").values = [["Core conclusion"]];
sheet.getRange("A5").format = {
  fill: "#D9EAF7",
  font: { name: fontFamily, size: 10, bold: true, color: "#17365D" },
  verticalAlignment: "center",
};
sheet.mergeCells("B5:F5");
sheet.getRange("B5").values = [[
  "Retroactive entitlement and arrears support an inference of delay between entitlement and certification. The records do not consistently identify when the claimant first received cash or why the delay occurred.",
]];
sheet.getRange("B5:F5").format = {
  fill: "#D9EAF7",
  font: { name: fontFamily, size: 10, bold: true, color: "#17365D" },
  wrapText: true,
  verticalAlignment: "center",
};
sheet.getRange("A5:F5").format.borders = { preset: "outside", style: "thin", color: "#9CC2E5" };

sheet.getRange("A7").values = [["Overall findings"]];
sheet.getRange("A7:F7").format = {
  fill: "#D9E1F2",
  font: { name: fontFamily, size: 11, bold: true, color: "#17365D" },
  borders: { preset: "outside", style: "thin", color: "#A6A6A6" },
};

const overall = [
  ["Finding", "Value", "Context", "What the evidence shows", "Supported interpretation", "Important limitation"],
  ["Analysis cohort", adminMetrics.cohort_files, "files", "Files with a single included annual pension rate", "Defines the denominator for this analysis", "Not the complete universe of all pension files"],
  ["Usable administrative gaps", adminMetrics.included_nonnegative_gaps, `${(adminMetrics.included_nonnegative_gaps / adminMetrics.cohort_files * 100).toFixed(1)}% of the cohort`, "Commencement and certificate dates form a nonnegative interval", "Large quantitative base for studying administrative delay", "Excluded cases include ambiguous, missing, or conflicting dates"],
  ["Median administrative gap", adminMetrics.median_gap_years, "years", "Half of usable files have a shorter gap and half a longer gap", "A typical case involved several years between commencement and certification", "Does not identify the first receipt of money"],
  ["Gap of at least five years", adminMetrics.five_year_or_longer_count, `${(adminMetrics.five_year_or_longer_share * 100).toFixed(1)}% of usable gaps`, "A substantial share has a long commencement-to-certificate interval", "Delayed realization was not confined to rare extremes", "Long gaps may reflect statutory backdating, late application, or adjudication"],
  ["Gap of at least ten years", adminMetrics.ten_year_or_longer_count, `${(adminMetrics.ten_year_or_longer_share * 100).toFixed(1)}% of usable gaps`, "More than one in eight usable gaps reaches a decade", "Very long delays merit targeted file review", "Duration alone does not establish administrative fault"],
  ["Gap of at least twenty years", adminMetrics.twenty_year_or_longer_count, `${(adminMetrics.twenty_year_or_longer_share * 100).toFixed(1)}% of usable gaps`, "A smaller tail reaches two decades or more", "Extreme cases can anchor qualitative case studies", "OCR or event matching should be checked against source images"],
  ["Files with an arrears cue", adminMetrics.arrears_cue_count, `${(adminMetrics.arrears_cue_count / adminMetrics.included_nonnegative_gaps * 100).toFixed(1)}% of usable gaps`, "The event page contains arrears language", "Amounts were treated as owed for an earlier period", "The cue does not always state when funds were received"],
  ["Median gap with arrears", adminMetrics.arrears_median_gap_years, `vs. ${adminMetrics.no_arrears_median_gap_years.toFixed(2)} years without an arrears cue`, "Arrears-coded cases have a longer median gap", "Arrears language is associated with longer administrative intervals", "Association does not establish the cause of the gap"],
  ["Difference in medians", adminMetrics.arrears_median_gap_years - adminMetrics.no_arrears_median_gap_years, "years", "Median gap with arrears minus median gap without an arrears cue", "Supports treating arrears as a marker of delayed realization", "Not a causal estimate"],
];
sheet.getRange("A8:F17").values = overall;
const overallTable = sheet.tables.add("A8:F17", true, "OverallFindings");
overallTable.style = "TableStyleMedium2";

sheet.getRange("A19").values = [["Comparison by legislative period"]];
sheet.getRange("A19:G19").format = {
  fill: "#D9E1F2",
  font: { name: fontFamily, size: 11, bold: true, color: "#17365D" },
  borders: { preset: "outside", style: "thin", color: "#A6A6A6" },
};

const periodHeader = ["Comparison period", "Included files", "Mean gap (years)", "Median gap (years)", "P90 gap (years)", "Ten years or longer", "Arrears cue share"];
const periodBody = periodValues.slice(1).map((row) => [
  String(row[0]),
  Number(row[1]),
  Number(row[2]),
  Number(row[3]),
  Number(row[4]),
  Number(row[6]),
  Number(row[9]),
]);
sheet.getRange(`A20:G${20 + periodBody.length}`).values = [periodHeader, ...periodBody];
const periodTable = sheet.tables.add(`A20:G${20 + periodBody.length}`, true, "PeriodFindings");
periodTable.style = "TableStyleMedium2";

const paymentStart = 22 + periodBody.length;
sheet.getRange(`A${paymentStart}`).values = [["Direct payment evidence and inference limits"]];
sheet.mergeCells(`A${paymentStart}:F${paymentStart}`);
sheet.getRange(`A${paymentStart}:F${paymentStart}`).format = {
  fill: "#FCE4D6",
  font: { name: fontFamily, size: 11, bold: true, color: "#843C0C" },
  borders: { preset: "outside", style: "thin", color: "#F4B183" },
};

const paymentFindings = [
  ["Measure", "Value", "Scope", "What it shows", "Supported interpretation", "Limitation"],
  ["Primary W files searched", paymentMetrics["Primary W files in inventory"], "files", "The full primary W-file inventory was searched", "Broad OCR coverage", "Search quality depends on OCR and phrase patterns"],
  ["OCR pages searched", paymentMetrics["OCR pages scanned"], "pages", "Nearly one million pages were checked for payment language", "A negative result is meaningful for machine-readable phrasing", "Handwriting and degraded scans may be missed"],
  ["Possible actual first-payment pages", paymentMetrics["Possible actual first-payment evidence pages"], "pages", "A small review queue contains language that may describe an actual first payment", "Potential qualitative evidence for receipt timing", "Every candidate requires source-page verification"],
  ["Candidates with a linked payment date", paymentMetrics["Possible actual first-payment pages with a machine-readable linked date"], "pages", "Only a few candidates contain a machine-readable date tied to the payment phrase", "Direct timing evidence is sparse", "Too few for population-level estimates"],
  ["Same-page widow payment-gap candidate", paymentMetrics["Widow first-payment gap candidates using dates from the same OCR page"], "candidate", "Only one page links widow scope, commencement, and possible first-payment timing", "Useful as a case-study lead", "Not a generalizable measure"],
];
const paymentEnd = paymentStart + paymentFindings.length;
sheet.getRange(`A${paymentStart + 1}:F${paymentEnd}`).values = paymentFindings;
const paymentTable = sheet.tables.add(`A${paymentStart + 1}:F${paymentEnd}`, true, "PaymentEvidence");
paymentTable.style = "TableStyleMedium9";

const wordingStart = paymentEnd + 2;
sheet.getRange(`A${wordingStart}`).values = [["Recommended wording"]];
sheet.mergeCells(`A${wordingStart}:F${wordingStart}`);
sheet.getRange(`A${wordingStart}:F${wordingStart}`).format = {
  fill: "#E2F0D9",
  font: { name: fontFamily, size: 11, bold: true, color: "#375623" },
  borders: { preset: "outside", style: "thin", color: "#A9D18E" },
};
const wordingRows = [
  ["Claim type", "Confidence", "Recommended wording", "Evidence basis", "Use for", "Do not infer"],
  ["Primary quantitative claim", "High", "The interval measures delayed realization of the pension benefit between its commencement date and certificate issuance.", "4,921 usable administrative gaps", "Population-level commencement-to-certificate patterns", "The precise date cash was first received"],
  ["Arrears interpretation", "Moderate to high", "Where arrears are recorded, amounts were treated as owed for an earlier period before later administrative action.", "1,650 usable files with an arrears cue", "Retroactive amounts and delayed realization", "The cause of the delay or continuous nonpayment"],
  ["Claim to avoid", "Not established", "The widow received no money for the entire interval.", "Only three machine-readable linked first-payment dates", "A verified individual case only", "A general claim about all widows"],
];
sheet.getRange(`A${wordingStart + 1}:F${wordingStart + wordingRows.length}`).values = wordingRows;
const wordingTable = sheet.tables.add(`A${wordingStart + 1}:F${wordingStart + wordingRows.length}`, true, "ResearchWording");
wordingTable.style = "TableStyleMedium4";

const sourceStart = wordingStart + wordingRows.length + 2;
sheet.getRange(`A${sourceStart}`).values = [["Sources"]];
sheet.mergeCells(`B${sourceStart}:F${sourceStart}`);
sheet.getRange(`B${sourceStart}`).values = [["Administrative gap metrics and period summary; payment-evidence metrics. Project outputs generated November 23, 2026."]];
sheet.getRange(`A${sourceStart}:F${sourceStart}`).format = {
  fill: "#F2F2F2",
  font: { name: fontFamily, size: 9, italic: true, color: "#595959" },
  wrapText: true,
  borders: { preset: "outside", style: "thin", color: "#D9D9D9" },
};

sheet.getUsedRange().format.font = { name: fontFamily, size: 10, color: "#262626" };
sheet.getRange("A2").format.font = { name: fontFamily, size: 16, bold: true, color: "#17365D" };
sheet.getRange("A7:F7").format.font = { name: fontFamily, size: 11, bold: true, color: "#17365D" };
sheet.getRange("A19:G19").format.font = { name: fontFamily, size: 11, bold: true, color: "#17365D" };
sheet.getRange(`A${paymentStart}:F${paymentStart}`).format.font = { name: fontFamily, size: 11, bold: true, color: "#843C0C" };
sheet.getRange(`A${wordingStart}:F${wordingStart}`).format.font = { name: fontFamily, size: 11, bold: true, color: "#375623" };
sheet.getRange("A8:F8").format.font = { name: fontFamily, size: 10, bold: true, color: "#FFFFFF" };
sheet.getRange("A20:G20").format.font = { name: fontFamily, size: 10, bold: true, color: "#FFFFFF" };
sheet.getRange(`A${paymentStart + 1}:F${paymentStart + 1}`).format.font = { name: fontFamily, size: 10, bold: true, color: "#FFFFFF" };
sheet.getRange(`A${wordingStart + 1}:F${wordingStart + 1}`).format.font = { name: fontFamily, size: 10, bold: true, color: "#FFFFFF" };

sheet.getRange("A:A").format.columnWidth = 27;
sheet.getRange("B:B").format.columnWidth = 15;
sheet.getRange("C:C").format.columnWidth = 24;
sheet.getRange("D:D").format.columnWidth = 35;
sheet.getRange("E:E").format.columnWidth = 35;
sheet.getRange("F:F").format.columnWidth = 35;
sheet.getRange("G:G").format.columnWidth = 19;
sheet.getRange(`A8:G${sourceStart}`).format.verticalAlignment = "top";
sheet.getRange(`A8:G${sourceStart}`).format.wrapText = true;
sheet.getRange("B9:B10").format.numberFormat = "#,##0";
sheet.getRange("B11").format.numberFormat = "0.00";
sheet.getRange("B12:B15").format.numberFormat = "#,##0";
sheet.getRange("B16:B17").format.numberFormat = "0.00";
sheet.getRange(`B21:B${20 + periodBody.length}`).format.numberFormat = "#,##0";
sheet.getRange(`C21:E${20 + periodBody.length}`).format.numberFormat = "0.00";
sheet.getRange(`F21:G${20 + periodBody.length}`).format.numberFormat = "0.0%";
sheet.getRange(`B${paymentStart + 2}:B${paymentEnd}`).format.numberFormat = "#,##0";
sheet.getRange("A3:F3").format.rowHeight = 34;
sheet.getRange("A5:F5").format.rowHeight = 48;
sheet.getRange("A8:F8").format.rowHeight = 34;
sheet.getRange(`A20:G20`).format.rowHeight = 32;
sheet.getRange(`A${paymentStart + 1}:F${paymentStart + 1}`).format.rowHeight = 34;
sheet.getRange(`A${wordingStart + 1}:F${wordingStart + 1}`).format.rowHeight = 34;
sheet.getRange(`A${wordingStart + 2}:F${wordingStart + wordingRows.length}`).format.rowHeight = 64;
sheet.getRange(`A${sourceStart}:F${sourceStart}`).format.rowHeight = 30;
sheet.freezePanes.freezeRows(8);

workbook.recalculate();

const findingsCheck = await workbook.inspect({
  kind: "table",
  range: "Findings!A8:F17",
  include: "values,formulas",
  tableMaxRows: 12,
  tableMaxCols: 6,
  maxChars: 12000,
});
console.log(findingsCheck.ndjson);

const periodCheck = await workbook.inspect({
  kind: "table",
  range: `Findings!A20:G${20 + periodBody.length}`,
  include: "values,formulas",
  tableMaxRows: 12,
  tableMaxCols: 7,
  maxChars: 12000,
});
console.log(periodCheck.ndjson);

const errors = await workbook.inspect({
  kind: "match",
  searchTerm: "#REF!|#DIV/0!|#VALUE!|#NAME\\?|#N/A|#NUM!|#NULL!|#SPILL!|#CALC!",
  options: { useRegex: true, maxResults: 100 },
  summary: "final formula error scan",
});
console.log(errors.ndjson);

const preview = await workbook.render({
  sheetName: "Findings",
  range: `A1:G${sourceStart}`,
  scale: 1.2,
  format: "png",
});
await fs.writeFile(previewPath, new Uint8Array(await preview.arrayBuffer()));

const output = await SpreadsheetFile.exportXlsx(workbook);
await output.save(outputPath);
console.log(JSON.stringify({ outputPath, previewPath, sourceStart }));
