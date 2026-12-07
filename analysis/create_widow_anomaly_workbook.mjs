import fs from "node:fs/promises";
import path from "node:path";
import { SpreadsheetFile, Workbook } from "@oai/artifact-tool";


const [payloadPath, outputPath, previewDir] = process.argv.slice(2);
if (!payloadPath || !outputPath || !previewDir) {
  throw new Error("Usage: node create_widow_anomaly_workbook.mjs payload.json output.xlsx preview_dir");
}

const payload = JSON.parse(await fs.readFile(payloadPath, "utf8"));
const workbook = Workbook.create();
const summarySheet = workbook.worksheets.add("Summary");
const amountSheet = workbook.worksheets.add("Amount anomalies");
const durationSheet = workbook.worksheets.add("Duration anomalies");
const methodSheet = workbook.worksheets.add("Methodology");

const fontFamily = "Arial";
const colors = {
  navy: "#17365D",
  blue: "#2F75B5",
  paleBlue: "#D9EAF7",
  paleRed: "#FCE4E4",
  paleAmber: "#FFF2CC",
  paleGreen: "#E2F0D9",
  gray: "#666666",
  lightGray: "#E7E6E6",
  white: "#FFFFFF",
  text: "#1F1F1F",
};

for (const sheet of [summarySheet, amountSheet, durationSheet, methodSheet]) {
  sheet.showGridLines = false;
}

function dateValue(value) {
  // Excel's native date serial system cannot represent these pre-1900 dates.
  // Preserve sortable ISO text rather than emitting invalid negative serials.
  return value || null;
}

function setTitle(sheet, title, subtitle, lastColumn) {
  sheet.getRange("A2").values = [[title]];
  sheet.getRange("A2").format.font = { name: fontFamily, size: 15, bold: true, color: colors.navy };
  sheet.getRange("A3").values = [[subtitle]];
  sheet.getRange("A3").format.font = { name: fontFamily, size: 10, italic: true, color: colors.gray };
  sheet.getRange(`A4:${lastColumn}4`).format.borders = {
    bottom: { style: "thin", color: colors.navy },
  };
}

function styleHeader(range) {
  range.format = {
    fill: colors.navy,
    font: { name: fontFamily, size: 10, bold: true, color: colors.white },
    horizontalAlignment: "center",
    verticalAlignment: "center",
    wrapText: true,
    borders: {
      insideVertical: { style: "thin", color: colors.white },
      bottom: { style: "thin", color: colors.navy },
    },
  };
  range.format.rowHeight = 34;
}

function baseTableStyle(sheet, rangeAddress) {
  const range = sheet.getRange(rangeAddress);
  range.format.font = { name: fontFamily, size: 10, color: colors.text };
  range.format.verticalAlignment = "center";
  range.format.rowHeight = 22;
}

function writeRows(sheet, startCell, rows) {
  if (rows.length) {
    sheet.getRange(startCell).write(rows);
  }
}

function addDirectionFormatting(range) {
  range.conditionalFormats.add("containsText", {
    text: "Unusually high",
    format: { fill: colors.paleRed, font: { color: "#9C0006", bold: true } },
  });
  range.conditionalFormats.add("containsText", {
    text: "Unusually low",
    format: { fill: colors.paleBlue, font: { color: "#1F4E78", bold: true } },
  });
}

setTitle(
  summarySheet,
  "Named widow-pension anomaly research leads",
  "Exploratory OCR-derived results from the November 15, 2026 cleaning checkpoint",
  "H",
);

const summaryRows = [
  ["Measure", "Count", "Interpretation"],
  ["Candidate pages in source checkpoint", payload.summary.source_rows, "Preserved source rows"],
  ["Rows used for amount comparisons", payload.summary.amount_comparison_rows, "Included rows with numeric amount and comparison period"],
  ["Amount anomaly leads", payload.summary.amount_anomaly_rows, "All statistical flags, including unresolved names"],
  ["Named amount anomaly leads", payload.summary.named_amount_anomaly_rows, "Listed in Amount anomalies"],
  ["Amount leads with unresolved names", payload.summary.unnamed_amount_anomaly_rows, "Excluded from the named table; require name review"],
  ["Explicit receipt intervals after deduplication", payload.summary.explicit_duration_candidates_after_deduplication, "Start and explicit end evidence parsed from commencement passages"],
  ["Receipt-duration anomaly leads", payload.summary.duration_anomaly_rows, "All statistical flags, including unresolved names"],
  ["Named receipt-duration leads", payload.summary.named_duration_anomaly_rows, "Listed in Duration anomalies"],
  ["Duration leads with unresolved names", payload.summary.unnamed_duration_anomaly_rows, "Excluded from the named table; require name review"],
  ["Named duration leads also flagged for amount", payload.summary.named_both_amount_and_duration_rows, "Cross-flag based on file and provisional widow name"],
];
summarySheet.getRange("A6:C16").values = summaryRows;
styleHeader(summarySheet.getRange("A6:C6"));
baseTableStyle(summarySheet, "A7:C16");
summarySheet.getRange("B7:B16").format.numberFormat = "#,##0";
summarySheet.getRange("A6:C16").format.borders = {
  bottom: { style: "thin", color: colors.lightGray },
};

summarySheet.getRange("E6:H6").values = [["Important interpretation limits", null, null, null]];
summarySheet.getRange("E6:H6").format = {
  fill: colors.paleAmber,
  font: { name: fontFamily, size: 10, bold: true, color: colors.text },
  borders: { preset: "outside", style: "thin", color: "#BF9000" },
};
const limitRows = [
  ["Names, amounts, dates, and endpoints are provisional OCR extractions."],
  ["Receipt duration is included only when the retained passage contains explicit end evidence."],
  ["The last document date is never treated as the end of benefits."],
  ["Flags are research leads—not proof of error, fraud, preference, or a complete payment history."],
  ["Verify the linked source scan before using any named case in interpretation or publication."],
];
summarySheet.getRange("E7:H11").merge(true);
summarySheet.getRange("E7:E11").values = limitRows;
summarySheet.getRange("E7:H11").format = {
  fill: "#FFFDF3",
  font: { name: fontFamily, size: 10, color: colors.text },
  wrapText: true,
  verticalAlignment: "center",
  borders: { preset: "outside", style: "thin", color: "#D6B656" },
};
summarySheet.getRange("E7:H11").format.rowHeight = 34;
summarySheet.getRange("A18:H18").values = [["Recommended next action", null, null, null, null, null, null, null]];
summarySheet.getRange("A18:H18").format = {
  fill: colors.paleGreen,
  font: { name: fontFamily, size: 10, bold: true, color: "#375623" },
};
summarySheet.getRange("A19:H20").merge(true);
summarySheet.getRange("A19").values = [[
  "Begin with cases flagged in both tables, then verify the highest and lowest amount leads and the longest and shortest receipt-duration leads. Record corrected names and dates in a separate reviewed dataset rather than overwriting the checkpoint.",
]];
summarySheet.getRange("A19:H20").format = {
  font: { name: fontFamily, size: 10, color: colors.text },
  wrapText: true,
  verticalAlignment: "center",
};
summarySheet.getRange("A19:H20").format.rowHeight = 30;
summarySheet.getRange("A:A").format.columnWidth = 39;
summarySheet.getRange("B:B").format.columnWidth = 13;
summarySheet.getRange("C:C").format.columnWidth = 54;
summarySheet.getRange("D:D").format.columnWidth = 3;
summarySheet.getRange("E:H").format.columnWidth = 20;

const amountHeaders = [
  "Widow name candidate",
  "Name status",
  "Annual amount ($)",
  "Anomaly direction",
  "Statistical basis",
  "Certificate period",
  "Comparison n",
  "Group median ($)",
  "Group Q1 ($)",
  "Group Q3 ($)",
  "Event status",
  "Certificate date",
  "Pension start date",
  "Veteran name candidate",
  "Veteran rank candidate",
  "File ID",
  "Event ID",
  "Page",
  "Source page URL",
  "Amount evidence",
  "Manual review status",
];
setTitle(
  amountSheet,
  "Named annual-amount anomaly leads",
  "Rows are compared within certificate periods; use filters to isolate high, low, or consensus flags",
  "U",
);
amountSheet.getRange("A5:U5").values = [amountHeaders];
const amountRows = payload.amount_anomalies.map((row) => [
  row.widow_name_candidate,
  row.name_status,
  row.annual_amount_numeric,
  row.direction,
  row.statistical_basis,
  row.certificate_period_display,
  row.comparison_n,
  row.comparison_median,
  row.comparison_q1,
  row.comparison_q3,
  row.event_status,
  dateValue(row.certificate_issue_date),
  dateValue(row.pension_commencement_date),
  row.veteran_name,
  row.veteran_rank,
  String(row.file_id ?? ""),
  row.event_id,
  row.page_number,
  row.page_url,
  row.amount_evidence,
  row.manual_review_status,
]);
writeRows(amountSheet, "A6", amountRows);
const amountLastRow = 5 + amountRows.length;
styleHeader(amountSheet.getRange("A5:U5"));
baseTableStyle(amountSheet, `A6:U${amountLastRow}`);
amountSheet.getRange(`C6:C${amountLastRow}`).format.numberFormat = "$#,##0.00";
amountSheet.getRange(`G6:G${amountLastRow}`).format.numberFormat = "#,##0";
amountSheet.getRange(`H6:J${amountLastRow}`).format.numberFormat = "$#,##0.00";
amountSheet.getRange(`L6:M${amountLastRow}`).format.numberFormat = "yyyy-mm-dd";
amountSheet.getRange(`R6:R${amountLastRow}`).format.numberFormat = "#,##0";
amountSheet.getRange(`T6:U${amountLastRow}`).format.wrapText = true;
amountSheet.getRange(`T6:U${amountLastRow}`).format.rowHeight = 36;
addDirectionFormatting(amountSheet.getRange(`D6:D${amountLastRow}`));
const amountTable = amountSheet.tables.add(`A5:U${amountLastRow}`, true, "AmountAnomalyLeads");
amountTable.style = "TableStyleMedium2";
amountSheet.freezePanes.freezeRows(5);
amountSheet.freezePanes.freezeColumns(2);

const amountWidths = {
  A: 25, B: 26, C: 15, D: 17, E: 22, F: 29, G: 13, H: 16, I: 14, J: 14,
  K: 29, L: 15, M: 17, N: 24, O: 20, P: 15, Q: 15, R: 9, S: 45, T: 48, U: 46,
};
for (const [column, width] of Object.entries(amountWidths)) {
  amountSheet.getRange(`${column}:${column}`).format.columnWidth = width;
}

const durationHeaders = [
  "Widow name candidate",
  "Name status",
  "Receipt start candidate",
  "Receipt end candidate",
  "Receipt years candidate",
  "Anomaly direction",
  "Statistical basis",
  "Start cohort",
  "Comparison n",
  "Group median years",
  "Endpoint reason candidate",
  "Annual amount ($)",
  "Also amount anomaly",
  "Veteran name candidate",
  "File ID",
  "Event ID",
  "Page",
  "Source page URL",
  "Duration evidence",
  "Manual review status",
];
setTitle(
  durationSheet,
  "Named receipt-duration anomaly leads",
  "Only explicit end evidence is used; every duration and identity requires source-scan verification",
  "T",
);
durationSheet.getRange("A5:T5").values = [durationHeaders];
const durationRows = payload.duration_anomalies.map((row) => [
  row.duration_widow_name_candidate,
  row.duration_name_status,
  dateValue(row.receipt_start_date),
  dateValue(row.receipt_end_date),
  row.receipt_years_candidate,
  row.direction,
  row.statistical_basis,
  row.receipt_cohort,
  row.comparison_n,
  row.comparison_median,
  row.endpoint_reason_candidate,
  row.annual_amount_numeric,
  row.also_amount_anomaly ? "Yes" : "No",
  row.veteran_name,
  String(row.file_id ?? ""),
  row.event_id,
  row.page_number,
  row.page_url,
  row.duration_evidence,
  row.manual_review_status,
]);
writeRows(durationSheet, "A6", durationRows);
const durationLastRow = 5 + durationRows.length;
styleHeader(durationSheet.getRange("A5:T5"));
baseTableStyle(durationSheet, `A6:T${durationLastRow}`);
durationSheet.getRange(`C6:D${durationLastRow}`).format.numberFormat = "yyyy-mm-dd";
durationSheet.getRange(`E6:E${durationLastRow}`).format.numberFormat = "0.00";
durationSheet.getRange(`I6:I${durationLastRow}`).format.numberFormat = "#,##0";
durationSheet.getRange(`J6:J${durationLastRow}`).format.numberFormat = "0.00";
durationSheet.getRange(`L6:L${durationLastRow}`).format.numberFormat = "$#,##0.00";
durationSheet.getRange(`Q6:Q${durationLastRow}`).format.numberFormat = "#,##0";
durationSheet.getRange(`S6:T${durationLastRow}`).format.wrapText = true;
durationSheet.getRange(`S6:T${durationLastRow}`).format.rowHeight = 38;
addDirectionFormatting(durationSheet.getRange(`F6:F${durationLastRow}`));
durationSheet.getRange(`M6:M${durationLastRow}`).conditionalFormats.add("containsText", {
  text: "Yes",
  format: { fill: colors.paleGreen, font: { color: "#375623", bold: true } },
});
const durationTable = durationSheet.tables.add(`A5:T${durationLastRow}`, true, "DurationAnomalyLeads");
durationTable.style = "TableStyleMedium2";
durationSheet.freezePanes.freezeRows(5);
durationSheet.freezePanes.freezeColumns(2);

const durationWidths = {
  A: 25, B: 26, C: 18, D: 18, E: 18, F: 17, G: 22, H: 17, I: 13, J: 18,
  K: 24, L: 15, M: 18, N: 24, O: 15, P: 15, Q: 9, R: 45, S: 54, T: 50,
};
for (const [column, width] of Object.entries(durationWidths)) {
  durationSheet.getRange(`${column}:${column}`).format.columnWidth = width;
}

setTitle(
  methodSheet,
  "Methodology and source",
  "Definitions and limitations for reproducing or reviewing the anomaly tables",
  "H",
);
methodSheet.getRange("A6:B6").values = [["Item", "Description"]];
const methodRows = [
  ["Source", payload.source],
  ["Analysis unit", "Candidate page/event evidence. Named leads have not been proven to be unique historical people or complete payment histories."],
  ["Amount method", payload.methodology[0]],
  ["Duration evidence rule", payload.methodology[1]],
  ["Duration comparison", payload.methodology[2]],
  ["Verification status", payload.methodology[3]],
  ["Interpretation limit", payload.methodology[4]],
  ["Name handling", "Uses the existing cleaned-name candidate when available; otherwise uses a conservative OCR name candidate. Rows without a usable name are counted on Summary but excluded from the named tables."],
  ["Receipt-duration meaning", "Elapsed time between an OCR-derived commencement date and an explicit OCR-derived end date. It is not accepted as actual payment duration until the scan and endpoint meaning are verified."],
];
methodSheet.getRange("A7:B15").values = methodRows;
styleHeader(methodSheet.getRange("A6:B6"));
baseTableStyle(methodSheet, "A7:B15");
methodSheet.getRange("B7:B15").format.wrapText = true;
methodSheet.getRange("A7:B15").format.rowHeight = 54;
methodSheet.getRange("A:A").format.columnWidth = 25;
methodSheet.getRange("B:B").format.columnWidth = 105;
methodSheet.freezePanes.freezeRows(6);

summarySheet.tabColor = colors.navy;
amountSheet.tabColor = colors.blue;
durationSheet.tabColor = colors.blue;
methodSheet.tabColor = "#A5A5A5";

workbook.recalculate();

const summaryInspect = await workbook.inspect({
  kind: "table",
  sheetId: summarySheet.name,
  range: "A1:H20",
  include: "values,formulas",
  tableMaxRows: 20,
  tableMaxCols: 8,
  maxChars: 6000,
});
console.log(summaryInspect.ndjson);

const amountInspect = await workbook.inspect({
  kind: "table",
  sheetId: amountSheet.name,
  range: `A5:J${Math.min(amountLastRow, 12)}`,
  include: "values,formulas",
  tableMaxRows: 8,
  tableMaxCols: 10,
  maxChars: 5000,
});
console.log(amountInspect.ndjson);

const durationInspect = await workbook.inspect({
  kind: "table",
  sheetId: durationSheet.name,
  range: `A5:M${Math.min(durationLastRow, 15)}`,
  include: "values,formulas",
  tableMaxRows: 11,
  tableMaxCols: 13,
  maxChars: 5000,
});
console.log(durationInspect.ndjson);

const errors = await workbook.inspect({
  kind: "match",
  searchTerm: "#REF!|#DIV/0!|#VALUE!|#NAME\\?|#N/A|#NUM!|#NULL!|#SPILL!|#CALC!",
  options: { useRegex: true, maxResults: 100 },
  summary: "final formula error scan",
});
console.log(errors.ndjson);

await fs.mkdir(previewDir, { recursive: true });
const previews = [
  ["summary.png", await workbook.render({ sheetName: "Summary", range: "A1:H20", scale: 1.4, format: "png" })],
  ["amount.png", await workbook.render({ sheetName: "Amount anomalies", range: "A1:K18", scale: 1.2, format: "png" })],
  ["duration.png", await workbook.render({ sheetName: "Duration anomalies", range: "A1:M22", scale: 1.2, format: "png" })],
  ["methodology.png", await workbook.render({ sheetName: "Methodology", range: "A1:B15", scale: 1.2, format: "png" })],
];
for (const [name, blob] of previews) {
  await fs.writeFile(path.join(previewDir, name), new Uint8Array(await blob.arrayBuffer()));
}

await fs.mkdir(path.dirname(outputPath), { recursive: true });
const output = await SpreadsheetFile.exportXlsx(workbook);
await output.save(outputPath);
console.log(JSON.stringify({ outputPath, amountRows: amountRows.length, durationRows: durationRows.length }));
