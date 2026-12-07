import fs from "node:fs/promises";
import path from "node:path";
import { SpreadsheetFile, Workbook } from "@oai/artifact-tool";

const [payloadPath, outputPath, previewDir] = process.argv.slice(2);
if (!payloadPath || !outputPath || !previewDir) {
  throw new Error("Usage: node create_w_file_review_workbook.mjs payload.json output.xlsx preview_dir");
}

const payload = JSON.parse(await fs.readFile(payloadPath, "utf8"));
const workbook = Workbook.create();
const summarySheet = workbook.worksheets.add("Summary");
const cohortSheet = workbook.worksheets.add("Analysis cohort");
const collisionSheet = workbook.worksheets.add("Identifier review");
const parseSheet = workbook.worksheets.add("Parse review");
const singleSheet = workbook.worksheets.add("Single-rate files");
const multipleSheet = workbook.worksheets.add("Multiple-rate files");
const noRateSheet = workbook.worksheets.add("No-rate files");
const methodSheet = workbook.worksheets.add("Methodology");

const font = "Arial";
const colors = {
  navy: "#18344A",
  blue: "#2C6684",
  paleBlue: "#E7F1F6",
  paleAmber: "#FFF2CC",
  paleRed: "#FCE4E4",
  paleGreen: "#E2F0D9",
  gray: "#5E6870",
  lightGray: "#D9E1E5",
  white: "#FFFFFF",
  text: "#1F2933",
};

for (const sheet of [summarySheet, cohortSheet, collisionSheet, parseSheet, singleSheet, multipleSheet, noRateSheet, methodSheet]) {
  sheet.showGridLines = false;
}

function setTitle(sheet, title, subtitle, lastColumn) {
  sheet.getRange("A2").values = [[title]];
  sheet.getRange("A2").format.font = { name: font, size: 15, bold: true, color: colors.navy };
  sheet.getRange("A3").values = [[subtitle]];
  sheet.getRange("A3").format.font = { name: font, size: 10, italic: true, color: colors.gray };
  sheet.getRange(`A4:${lastColumn}4`).format.borders = { bottom: { style: "thin", color: colors.navy } };
}

function styleHeader(range) {
  range.format = {
    fill: colors.navy,
    font: { name: font, size: 10, bold: true, color: colors.white },
    horizontalAlignment: "center",
    verticalAlignment: "center",
    wrapText: true,
    borders: { insideVertical: { style: "thin", color: colors.white } },
  };
  range.format.rowHeight = 34;
}

function writeTable(sheet, headers, rows, lastColumn, tableName) {
  sheet.getRange(`A5:${lastColumn}5`).values = [headers];
  styleHeader(sheet.getRange(`A5:${lastColumn}5`));
  if (rows.length) sheet.getRange("A6").write(rows);
  const lastRow = 5 + rows.length;
  if (rows.length) {
    const body = sheet.getRange(`A6:${lastColumn}${lastRow}`);
    body.format.font = { name: font, size: 9, color: colors.text };
    body.format.verticalAlignment = "center";
    body.format.rowHeight = 20;
    const table = sheet.tables.add(`A5:${lastColumn}${lastRow}`, true, tableName);
    table.style = "TableStyleMedium2";
  }
  sheet.freezePanes.freezeRows(5);
  sheet.freezePanes.freezeColumns(2);
  return lastRow;
}

setTitle(
  summarySheet,
  "Widow-pension W-file review tables",
  "File-level preparation from the November 15, 2026 cleaned checkpoint; no anomaly flags have been recalculated",
  "H",
);
const s = payload.summary;
const summaryRows = [
  ["Measure", "Count", "Meaning"],
  ["Source checkpoint rows", s.source_rows, "Candidate page/event evidence preserved in the source"],
  ["Digital files", s.digital_files, "One inventory row per file_id"],
  ["Parsed W files", s.primary_w_files, "Standard W prefix with a parsed claim number"],
  ["Unique parsed W identifiers", s.parsed_unique_w_claim_ids, "Before resolving repeated identifiers"],
  ["W identifiers linked to multiple digital files", s.w_claim_ids_with_multiple_digital_files, "Listed on Identifier review; no automatic merge"],
  ["W files with no included numeric rate", s.w_files_with_no_included_numeric_rate, "Retained in inventory but absent from rate queues"],
  ["Single-rate W files", s.single_rate_w_files, "One distinct included annual-rate candidate per file"],
  ["Multiple-rate W files", s.multiple_rate_w_files, "Require event classification before anomaly analysis"],
  ["Deduplicated file-rate rows", s.deduplicated_file_rate_rows, "One row per digital file and distinct included rate"],
  ["W files requiring parse review", s.w_files_requiring_parse_review, "Nonstandard W title formats retained for manual review"],
  ["Analysis-ready single-rate files", s.analysis_ready_single_rate_files, "One file, one rate, one usable certificate period"],
  ["Single-rate files excluded from cohort", s.single_rate_files_excluded_from_cohort, "Retained with an explicit exclusion reason"],
  ["Validation checks passed", `${s.validation_passes} of ${s.validation_checks}`, "Reconciles source, inventory, and review queues"],
];
summarySheet.getRange("A6:C19").values = summaryRows;
styleHeader(summarySheet.getRange("A6:C6"));
summarySheet.getRange("A7:C19").format.font = { name: font, size: 10, color: colors.text };
summarySheet.getRange("A7:C19").format.rowHeight = 26;
summarySheet.getRange("B7:B18").format.numberFormat = "#,##0";
summarySheet.getRange("A:A").format.columnWidth = 42;
summarySheet.getRange("B:B").format.columnWidth = 15;
summarySheet.getRange("C:C").format.columnWidth = 58;
summarySheet.getRange("D:D").format.columnWidth = 13;

summarySheet.getRange("E6:H6").values = [["Interpretation and next step", null, null, null]];
summarySheet.getRange("E6:H6").format = {
  fill: colors.paleAmber,
  font: { name: font, size: 10, bold: true, color: colors.text },
  borders: { preset: "outside", style: "thin", color: "#BF9000" },
};
summarySheet.getRange("E7:H12").merge(true);
summarySheet.getRange("E7:E12").values = [
  ["The archival W identifier is parsed from the catalog title; file_id remains the technical key."],
  ["Repeated page evidence is collapsed before rates enter the file-level tables."],
  ["Single-rate files are ready for group-design review, not yet for historical interpretation."],
  ["Multiple-rate files require event classification; the rates are not averaged."],
  ["Repeated W identifiers require catalog/title review before any files are merged."],
  ["All names, rates, dates, and classifications remain provisional until the source scan is checked."],
];
summarySheet.getRange("E7:H12").format = {
  fill: "#FFFDF3",
  font: { name: font, size: 10, color: colors.text },
  wrapText: true,
  verticalAlignment: "center",
  borders: { preset: "outside", style: "thin", color: "#D6B656" },
};
summarySheet.getRange("E7:H12").format.rowHeight = 34;
summarySheet.getRange("E:H").format.columnWidth = 21;

summarySheet.getRange("A22:D22").values = [["Validation check", "Observed", "Expected", "Status"]];
styleHeader(summarySheet.getRange("A22:D22"));
const validationRows = payload.validation.map(row => [row.check, row.observed, row.expected, row.status]);
summarySheet.getRange("A23").write(validationRows);
summarySheet.getRange(`A23:D${22 + validationRows.length}`).format.font = { name: font, size: 9, color: colors.text };
summarySheet.getRange(`D23:D${22 + validationRows.length}`).conditionalFormats.add("containsText", {
  text: "FAIL",
  format: { fill: colors.paleRed, font: { color: "#9C0006", bold: true } },
});

const cohortHeaders = [
  "Claim ID", "File ID", "File title", "Annual rate candidate ($)", "Comparison period",
  "Supporting page rows", "Supporting pages", "Certificate dates", "Event statuses", "Veteran rank candidates",
  "Files for claim ID", "Identifier status", "Parse status", "Source page URLs", "Amount evidence sample",
  "Cohort status", "Review status",
];
const cohortRows = payload.analysis_ready.map(row => [
  row.claim_id, String(row.file_id ?? ""), row.file_title, row.annual_amount_numeric, row.comparison_period,
  row.supporting_page_rows, row.supporting_page_numbers, row.certificate_dates, row.event_statuses,
  row.veteran_rank_candidates, row.digital_files_for_claim_id, row.claim_collision_status, row.claim_parse_status,
  row.supporting_page_urls, row.amount_evidence_sample, row.analysis_cohort_status, row.manual_review_status,
]);
setTitle(cohortSheet, "Analysis-ready single-rate cohort", "Strict design cohort: one standard W identifier, one digital file, one included annual rate, and one usable certificate period", "Q");
const cohortLast = writeTable(cohortSheet, cohortHeaders, cohortRows, "Q", "AnalysisReadyCohort");
cohortSheet.getRange(`D6:D${cohortLast}`).format.numberFormat = "$#,##0.00";
cohortSheet.getRange(`F6:F${cohortLast}`).format.numberFormat = "#,##0";
cohortSheet.getRange(`K6:K${cohortLast}`).format.numberFormat = "#,##0";
const cohortWidths = [16,16,50,18,28,16,18,22,26,24,14,31,34,46,48,31,28];
cohortWidths.forEach((width, index) => cohortSheet.getRangeByIndexes(0, index, cohortLast, 1).format.columnWidth = width);

const collisionHeaders = [
  "Claim ID", "Claim number as written", "Suffix", "Digital files for claim ID", "File ID", "File title",
  "Candidate page rows", "Distinct included rates", "Included rate candidates", "Source page URLs",
  "Parse status", "Review status", "Review note",
];
const collisionRows = payload.collision_review.map(row => [
  row.claim_id, row.claim_number_raw, row.claim_suffix, row.digital_files_for_claim_id, String(row.file_id ?? ""),
  row.file_title, row.candidate_page_rows, row.included_distinct_amount_candidates, row.included_amount_candidates,
  row.source_page_urls, row.claim_parse_status, row.collision_review_status, row.collision_review_note,
]);
setTitle(collisionSheet, "Repeated W-identifier review", "Review before merging digital files that share a parsed W identifier", "M");
const collisionLast = writeTable(collisionSheet, collisionHeaders, collisionRows, "M", "WIdentifierReview");
collisionSheet.getRange(`D6:D${collisionLast}`).format.numberFormat = "#,##0";
collisionSheet.getRange(`G6:H${collisionLast}`).format.numberFormat = "#,##0";
collisionSheet.getRange("A:A").format.columnWidth = 16;
collisionSheet.getRange("B:B").format.columnWidth = 18;
collisionSheet.getRange("C:C").format.columnWidth = 10;
collisionSheet.getRange("D:D").format.columnWidth = 16;
collisionSheet.getRange("E:E").format.columnWidth = 16;
collisionSheet.getRange("F:F").format.columnWidth = 54;
collisionSheet.getRange("G:I").format.columnWidth = 18;
collisionSheet.getRange("J:J").format.columnWidth = 50;
collisionSheet.getRange("K:M").format.columnWidth = 34;
collisionSheet.getRange(`L6:L${collisionLast}`).conditionalFormats.add("containsText", {
  text: "Pending",
  format: { fill: colors.paleAmber, font: { color: "#7F6000", bold: true } },
});

const parseHeaders = [
  "Claim ID", "Claim number as written", "Normalized number", "Suffix", "File ID", "File title",
  "Parse status", "Candidate page rows", "Distinct included rates", "Included rate candidates",
  "Source page URLs", "Review status", "Review note",
];
const parseRows = payload.parse_review.map(row => [
  row.claim_id, row.claim_number_raw, row.claim_number_normalized, row.claim_suffix, String(row.file_id ?? ""),
  row.file_title, row.claim_parse_status, row.candidate_page_rows, row.included_distinct_amount_candidates,
  row.included_amount_candidates, row.source_page_urls, row.parse_review_status, row.parse_review_note,
]);
setTitle(parseSheet, "W-identifier parse review", "Nonstandard, fractional, or unresolved W title formats are retained here; no identifier is silently corrected", "M");
const parseLast = writeTable(parseSheet, parseHeaders, parseRows, "M", "WParseReview");
parseSheet.getRange(`H6:I${parseLast}`).format.numberFormat = "#,##0";
const parseWidths = [18,18,18,10,16,54,36,16,17,26,50,28,36];
parseWidths.forEach((width, index) => parseSheet.getRangeByIndexes(0, index, parseLast, 1).format.columnWidth = width);
parseSheet.getRange(`L6:L${parseLast}`).conditionalFormats.add("containsText", {
  text: "Pending",
  format: { fill: colors.paleAmber, font: { color: "#7F6000", bold: true } },
});
parseSheet.getRange(`L6:L${parseLast}`).conditionalFormats.add("containsText", {
  text: "Unresolved",
  format: { fill: colors.paleRed, font: { color: "#9C0006", bold: true } },
});

const singleHeaders = [
  "Claim ID", "Normalized number", "Suffix", "File ID", "File title", "Annual rate candidate ($)",
  "Supporting page rows", "Supporting pages", "Certificate periods", "Usable certificate periods", "Usable period count",
  "Certificate dates", "Event statuses", "Veteran rank candidates", "Files for claim ID", "Identifier status",
  "Source page URLs", "Amount evidence sample", "Analysis ready", "Cohort exclusion reason", "Review status",
];
const singleRows = payload.single_rate_files.map(row => [
  row.claim_id, row.claim_number_normalized, row.claim_suffix, String(row.file_id ?? ""), row.file_title,
  row.annual_amount_numeric, row.supporting_page_rows, row.supporting_page_numbers, row.certificate_periods,
  row.usable_certificate_periods, row.usable_certificate_period_count, row.certificate_dates, row.event_statuses,
  row.veteran_rank_candidates, row.digital_files_for_claim_id, row.claim_collision_status, row.supporting_page_urls,
  row.amount_evidence_sample, row.analysis_ready_for_file_level_anomaly, row.cohort_exclusion_reason, row.manual_review_status,
]);
setTitle(singleSheet, "Single-rate W files", "All files with one included annual-rate candidate; analysis-cohort eligibility and exclusions are explicit", "U");
const singleLast = writeTable(singleSheet, singleHeaders, singleRows, "U", "SingleRateWFiles");
singleSheet.getRange(`F6:F${singleLast}`).format.numberFormat = "$#,##0.00";
singleSheet.getRange(`G6:G${singleLast}`).format.numberFormat = "#,##0";
singleSheet.getRange(`K6:K${singleLast}`).format.numberFormat = "#,##0";
singleSheet.getRange(`O6:O${singleLast}`).format.numberFormat = "#,##0";
const singleWidths = [16,16,9,16,48,18,16,19,28,28,14,22,26,24,14,31,46,48,15,40,28];
singleWidths.forEach((width, index) => singleSheet.getRangeByIndexes(0, index, singleLast, 1).format.columnWidth = width);
singleSheet.getRange(`P6:P${singleLast}`).conditionalFormats.add("containsText", {
  text: "multiple",
  format: { fill: colors.paleAmber, font: { color: "#7F6000", bold: true } },
});
singleSheet.getRange(`S6:S${singleLast}`).conditionalFormats.add("containsText", {
  text: "TRUE",
  format: { fill: colors.paleGreen, font: { color: "#375623", bold: true } },
});

const multipleHeaders = [
  "Claim ID", "File ID", "File title", "Distinct included rates", "Rate candidates ($)", "Minimum ($)",
  "Maximum ($)", "Spread ($)", "Included numeric page rows", "Candidate page rows", "Certificate periods",
  "Source page URLs", "Files for claim ID", "Identifier status", "Parse status", "Review status", "Review note",
];
const multipleRows = payload.multiple_rate_files.map(row => [
  row.claim_id, String(row.file_id ?? ""), row.file_title, row.included_distinct_amount_candidates,
  row.included_amount_candidates, row.included_amount_min, row.included_amount_max, row.amount_candidate_spread,
  row.included_numeric_page_rows, row.candidate_page_rows, row.certificate_periods_present, row.source_page_urls,
  row.digital_files_for_claim_id, row.claim_collision_status, row.claim_parse_status,
  row.multiple_rate_review_status, row.multiple_rate_review_note,
]);
setTitle(multipleSheet, "Multiple-rate W files", "Do not average these rates; classify the underlying events before anomaly analysis", "Q");
const multipleLast = writeTable(multipleSheet, multipleHeaders, multipleRows, "Q", "MultipleRateWFiles");
multipleSheet.getRange(`D6:D${multipleLast}`).format.numberFormat = "#,##0";
multipleSheet.getRange(`F6:H${multipleLast}`).format.numberFormat = "$#,##0.00";
multipleSheet.getRange(`I6:J${multipleLast}`).format.numberFormat = "#,##0";
multipleSheet.getRange(`M6:M${multipleLast}`).format.numberFormat = "#,##0";
const multipleWidths = [16,16,50,17,28,14,14,14,18,17,28,48,14,32,34,28,32];
multipleWidths.forEach((width, index) => multipleSheet.getRangeByIndexes(0, index, multipleLast, 1).format.columnWidth = width);
multipleSheet.getRange(`P6:P${multipleLast}`).conditionalFormats.add("containsText", {
  text: "Pending",
  format: { fill: colors.paleAmber, font: { color: "#7F6000", bold: true } },
});

const noRateHeaders = [
  "Claim ID", "File ID", "File title", "Candidate page rows", "Distinct pages", "Page numbers",
  "Current provisional widow IDs", "Certificate periods", "Source page URLs", "Parse status",
  "Files for claim ID", "Identifier status", "Review status", "Review note",
];
const noRateRows = payload.no_rate_files.map(row => [
  row.claim_id, String(row.file_id ?? ""), row.file_title, row.candidate_page_rows, row.distinct_page_numbers,
  row.page_numbers, row.current_provisional_widow_ids, row.certificate_periods_present, row.source_page_urls,
  row.claim_parse_status, row.digital_files_for_claim_id, row.claim_collision_status,
  row.no_rate_review_status, row.no_rate_review_note,
]);
setTitle(noRateSheet, "W files with no included numeric rate", "Retained for source review; absence from a rate table is not treated as evidence of no pension", "N");
const noRateLast = writeTable(noRateSheet, noRateHeaders, noRateRows, "N", "NoRateWFiles");
noRateSheet.getRange(`D6:E${noRateLast}`).format.numberFormat = "#,##0";
noRateSheet.getRange(`K6:K${noRateLast}`).format.numberFormat = "#,##0";
const noRateWidths = [16,16,52,16,14,20,28,28,50,34,14,31,34,38];
noRateWidths.forEach((width, index) => noRateSheet.getRangeByIndexes(0, index, noRateLast, 1).format.columnWidth = width);

setTitle(methodSheet, "Methodology and field definitions", "Rules used to move from page evidence to file-level review tables", "H");
methodSheet.getRange("A6:B6").values = [["Item", "Definition"]];
styleHeader(methodSheet.getRange("A6:B6"));
const methodRows = [
  ["Source", "November 15, 2026 cleaned checkpoint; the source file is not modified."],
  ["Historical identifier", "The W number is parsed from file_title and normalized for matching. Original punctuation is retained separately."],
  ["Technical identifier", "file_id remains the technical key because repeated and ambiguous W identifiers are not automatically merged."],
  ["Primary population", "Files with a parsed standard W prefix and claim number."],
  ["File inventory", "One row per digital file_id, including files without an included numeric annual-rate candidate."],
  ["File-rate candidate", "One row per digital W file and distinct included annual-rate candidate. Repeated supporting pages do not create repeated rate observations."],
  ["Single-rate queue", "Files containing exactly one distinct included annual-rate candidate."],
  ["Analysis-ready cohort", "A single-rate file enters the design cohort only when its W identifier is standard, the identifier maps to one digital file, and exactly one usable certificate period is available."],
  ["Cohort exclusions", "Single-rate files that fail a cohort rule remain in Single-rate files with an explicit exclusion reason; no record is deleted."],
  ["Multiple-rate queue", "Files containing two or more distinct included annual-rate candidates. Rates are preserved and not averaged."],
  ["Identifier review", "Every parsed W identifier associated with more than one digital file_id; manual review is required before merging."],
  ["Parse review", "W-prefixed titles with nonstandard, fractional, or unresolved identifier formats; original text is preserved for manual review."],
  ["No-rate files", "W files with no included numeric annual-rate candidate. They remain in the file inventory and are not interpreted as zero-rate awards."],
  ["Included rate", "A numeric annual_amount_numeric value on a row where analysis_inclusion is true."],
  ["Interpretation limit", "Rates, names, dates, and event labels remain provisional OCR-derived evidence until the source file is reviewed."],
  ["Next analytical step", "Resolve identifier collisions and classify multiple-rate files before recalculating anomaly flags at the file level."],
];
methodSheet.getRange("A7:B22").values = methodRows;
methodSheet.getRange("A7:B22").format.font = { name: font, size: 10, color: colors.text };
methodSheet.getRange("A7:B22").format.rowHeight = 42;
methodSheet.getRange("B7:B22").format.wrapText = true;
methodSheet.getRange("A:A").format.columnWidth = 27;
methodSheet.getRange("B:B").format.columnWidth = 105;
methodSheet.freezePanes.freezeRows(6);

summarySheet.tabColor = colors.navy;
cohortSheet.tabColor = "#548235";
collisionSheet.tabColor = "#C55A11";
parseSheet.tabColor = "#A64D79";
singleSheet.tabColor = colors.blue;
multipleSheet.tabColor = "#BF9000";
noRateSheet.tabColor = "#7F8C8D";
methodSheet.tabColor = "#7F8C8D";

workbook.recalculate();
const summaryInspect = await workbook.inspect({
  kind: "table",
  sheetId: "Summary",
  range: "A1:H35",
  include: "values,formulas",
  tableMaxRows: 27,
  tableMaxCols: 8,
  maxChars: 9000,
});
console.log(summaryInspect.ndjson);
const collisionInspect = await workbook.inspect({
  kind: "table",
  sheetId: "Identifier review",
  range: `A5:M${Math.min(collisionLast, 12)}`,
  include: "values,formulas",
  tableMaxRows: 8,
  tableMaxCols: 13,
  maxChars: 6000,
});
console.log(collisionInspect.ndjson);
const errors = await workbook.inspect({
  kind: "match",
  searchTerm: "#REF!|#DIV/0!|#VALUE!|#NAME\\?|#N/A|#NUM!|#NULL!|#SPILL!|#CALC!",
  options: { useRegex: true, maxResults: 100 },
  summary: "final formula error scan",
});
console.log(errors.ndjson);

await fs.mkdir(previewDir, { recursive: true });
const previews = [
  ["summary.png", await workbook.render({ sheetName: "Summary", range: "A1:H35", scale: 1.2, format: "png" })],
  ["analysis-cohort.png", await workbook.render({ sheetName: "Analysis cohort", range: "A1:Q14", scale: 1, format: "png" })],
  ["identifier-review.png", await workbook.render({ sheetName: "Identifier review", range: "A1:M14", scale: 1, format: "png" })],
  ["parse-review.png", await workbook.render({ sheetName: "Parse review", range: "A1:M14", scale: 1, format: "png" })],
  ["single-rate.png", await workbook.render({ sheetName: "Single-rate files", range: "A1:U14", scale: 1, format: "png" })],
  ["multiple-rate.png", await workbook.render({ sheetName: "Multiple-rate files", range: "A1:Q15", scale: 1, format: "png" })],
  ["no-rate.png", await workbook.render({ sheetName: "No-rate files", range: "A1:N14", scale: 1, format: "png" })],
  ["methodology.png", await workbook.render({ sheetName: "Methodology", range: "A1:B22", scale: 1.1, format: "png" })],
];
for (const [name, blob] of previews) {
  await fs.writeFile(path.join(previewDir, name), new Uint8Array(await blob.arrayBuffer()));
}

await fs.mkdir(path.dirname(outputPath), { recursive: true });
const output = await SpreadsheetFile.exportXlsx(workbook);
await output.save(outputPath);
console.log(JSON.stringify({
  outputPath,
  cohortRows: cohortRows.length,
  collisionRows: collisionRows.length,
  parseReviewRows: parseRows.length,
  singleRateRows: singleRows.length,
  multipleRateRows: multipleRows.length,
  noRateRows: noRateRows.length,
}));
