import fs from "node:fs/promises";
import { SpreadsheetFile, Workbook } from "@oai/artifact-tool";

const [reviewCsv, fileSummaryCsv, metricsCsv, outputPath, previewDir] = process.argv.slice(2);
if (!previewDir) throw new Error("Usage: node create_payment_evidence_workbook.mjs review.csv file_summary.csv metrics.csv output.xlsx preview_dir");

function parseCsv(text) {
  const rows = [];
  let row = [], field = "", quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') { field += '"'; i++; }
      else if (ch === '"') quoted = false;
      else field += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ',') { row.push(field); field = ""; }
    else if (ch === '\n') { row.push(field.replace(/\r$/, "")); rows.push(row); row = []; field = ""; }
    else field += ch;
  }
  if (field.length || row.length) { row.push(field.replace(/\r$/, "")); rows.push(row); }
  const headers = rows.shift().map((v, i) => i === 0 ? v.replace(/^\uFEFF/, "") : v);
  return rows.filter(r => r.some(v => v !== "")).map(r => Object.fromEntries(headers.map((h, i) => [h, r[i] ?? ""])));
}

const review = parseCsv(await fs.readFile(reviewCsv, "utf8"));
const fileSummary = parseCsv(await fs.readFile(fileSummaryCsv, "utf8"));
const metricsRows = parseCsv(await fs.readFile(metricsCsv, "utf8"));
const metrics = Object.fromEntries(metricsRows.map(r => [r.metric, Number(r.value)]));

const actual = review.filter(r => r.evidence_category === "Possible actual first-payment evidence");
const scheduled = review.filter(r => r.evidence_category !== "Possible actual first-payment evidence" && r.evidence_category !== "Arrears/payment evidence");
const arrears = review.filter(r => r.evidence_category === "Arrears/payment evidence");

const workbook = Workbook.create();
const summarySheet = workbook.worksheets.add("Summary");
const actualSheet = workbook.worksheets.add("Actual-first review");
const scheduledSheet = workbook.worksheets.add("Scheduled and other");
const arrearsSheet = workbook.worksheets.add("Arrears review");
const fileSheet = workbook.worksheets.add("File summary");
const methodSheet = workbook.worksheets.add("Methodology");

const font = "Arial";
const colors = {
  navy: "#18344A", blue: "#2C6684", paleBlue: "#E7F1F6", paleAmber: "#FFF2CC",
  paleRed: "#FCE4E4", paleGreen: "#E2F0D9", gray: "#5E6870", white: "#FFFFFF", text: "#1F2933",
};
for (const sheet of [summarySheet, actualSheet, scheduledSheet, arrearsSheet, fileSheet, methodSheet]) sheet.showGridLines = false;

function colName(index) {
  let n = index + 1, s = "";
  while (n) { n--; s = String.fromCharCode(65 + n % 26) + s; n = Math.floor(n / 26); }
  return s;
}

function title(sheet, name, subtitle, lastCol) {
  sheet.getRange("A2").values = [[name]];
  sheet.getRange("A2").format.font = { name: font, size: 15, bold: true, color: colors.navy };
  sheet.getRange("A3").values = [[subtitle]];
  sheet.getRange("A3").format.font = { name: font, size: 10, italic: true, color: colors.gray };
  sheet.getRange(`A4:${lastCol}4`).format.borders = { bottom: { style: "thin", color: colors.navy } };
}

function header(range) {
  range.format = {
    fill: colors.navy,
    font: { name: font, size: 10, bold: true, color: colors.white },
    horizontalAlignment: "center", verticalAlignment: "center", wrapText: true,
    borders: { insideVertical: { style: "thin", color: colors.white } },
  };
  range.format.rowHeight = 34;
}

function writeTable(sheet, name, subtitle, columns, rows, tableName, widths, freezeCols = 2) {
  const lastCol = colName(columns.length - 1);
  title(sheet, name, subtitle, lastCol);
  sheet.getRange(`A5:${lastCol}5`).values = [columns.map(c => c.label)];
  header(sheet.getRange(`A5:${lastCol}5`));
  const matrix = rows.map(r => columns.map(c => c.value ? c.value(r) : r[c.key] ?? ""));
  if (matrix.length) sheet.getRange("A6").write(matrix);
  const lastRow = 5 + matrix.length;
  if (matrix.length) {
    const body = sheet.getRange(`A6:${lastCol}${lastRow}`);
    body.format.font = { name: font, size: 9, color: colors.text };
    body.format.verticalAlignment = "center";
    body.format.rowHeight = 20;
    const table = sheet.tables.add(`A5:${lastCol}${lastRow}`, true, tableName);
    table.style = "TableStyleMedium2";
  }
  widths.forEach((w, i) => sheet.getRangeByIndexes(0, i, Math.max(lastRow, 6), 1).format.columnWidth = w);
  sheet.freezePanes.freezeRows(5);
  sheet.freezePanes.freezeColumns(freezeCols);
  return lastRow;
}

title(summarySheet, "Widow pension payment-evidence review", "Full-file OCR triage for W pension files; candidate language is not proof until the linked scan is verified", "H");
const summaryData = [
  ["Measure", "Count", "Interpretation"],
  ["Primary W files searched", metrics["Primary W files found in full OCR"], "Every parsed primary W file in the inventory was located in the full OCR source"],
  ["OCR pages searched", metrics["OCR pages scanned"], "Search used RevX OCR associated with the Hugging Face pension-file collection"],
  ["Possible actual first-payment pages", metrics["Possible actual first-payment evidence pages"], "Wording suggests a payment occurred; recipient and date still require inspection"],
  ["Actual-first pages with linked dates", metrics["Possible actual first-payment pages with a machine-readable linked date"], "Date is grammatically attached to first-paid/first-payment-made language"],
  ["Widow gap candidates from one page", metrics["Widow first-payment gap candidates using dates from the same OCR page"], "Both widow context and commencement/payment dates appear on the same OCR page"],
  ["Scheduled first-payment pages", metrics["Scheduled first-payment pages (not proof of receipt)"], "Future payment instructions, not evidence that money was received"],
  ["Other first-payment references", metrics["Other first-payment reference pages"], "Usually forms, procedural language, or undated references"],
  ["Arrears/payment pages", metrics["Arrears/payment evidence pages"], "Useful for a second-stage search, but not necessarily first-payment evidence"],
];
summarySheet.getRange("A6:C14").values = summaryData;
header(summarySheet.getRange("A6:C6"));
summarySheet.getRange("A7:C14").format.font = { name: font, size: 10, color: colors.text };
summarySheet.getRange("A7:C14").format.rowHeight = 27;
summarySheet.getRange("B7:B14").format.numberFormat = "#,##0";
summarySheet.getRange("A:A").format.columnWidth = 40;
summarySheet.getRange("B:B").format.columnWidth = 15;
summarySheet.getRange("C:C").format.columnWidth = 62;

summarySheet.getRange("E6:H6").values = [["What the current evidence supports", null, null, null]];
summarySheet.getRange("E6:H6").format = { fill: colors.paleAmber, font: { name: font, size: 10, bold: true, color: colors.text }, borders: { preset: "outside", style: "thin", color: "#BF9000" } };
summarySheet.getRange("E7:H12").merge(true);
summarySheet.getRange("E7:E12").values = [
  ["The scan produced one widow-specific lead with commencement and first-payment dates on the same page: W-10769, page 16."],
  ["OCR reads commencement as 1868-07-17 and first payment as 1869-06-01: 319 days (0.87 years)."],
  ["The source image was opened, but the handwriting is faint; a second human reading is required before treating those dates as confirmed."],
  ["The page's commencement date conflicts with the earlier cleaned event date, so the same-page pair is retained and the cross-page join is flagged."],
  ["This single lead cannot establish a population-level distribution of actual payment delays."],
  ["Use the Actual-first review sheet first, then the Arrears review sheet for additional manual research."],
];
summarySheet.getRange("E7:H12").format = { fill: "#FFFDF3", font: { name: font, size: 10, color: colors.text }, wrapText: true, verticalAlignment: "center", borders: { preset: "outside", style: "thin", color: "#D6B656" } };
summarySheet.getRange("E7:H12").format.rowHeight = 40;
summarySheet.getRange("E:H").format.columnWidth = 20;

const actualCols = [
  {label:"Claim ID",key:"claim_id"},{label:"File ID",key:"file_id"},{label:"Widow name candidate",key:"widow_name_candidates"},
  {label:"Veteran name candidate",key:"veteran_name_candidates"},{label:"Page",key:"page_number"},{label:"OCR context",key:"ocr_context"},
  {label:"Payment-date candidate",key:"payment_date_candidate"},{label:"Payment-date basis",key:"payment_date_candidate_basis"},
  {label:"Recipient scope",key:"recipient_scope"},{label:"Same-page commencement",key:"same_page_commencement_date_candidate"},
  {label:"Commencement basis",key:"same_page_commencement_basis"},{label:"Widow gap status",key:"widow_first_payment_gap_calculable"},
  {label:"Same-page gap (days)",key:"same_page_commencement_to_payment_days"},{label:"Same-page gap (years)",key:"same_page_commencement_to_payment_years"},
  {label:"Cleaned commencement",key:"cleaned_pension_commencement_date"},{label:"Cleaned certificate date",key:"cleaned_certificate_issue_date"},
  {label:"Date-join flag",key:"date_join_flag"},{label:"Chronology flag",key:"chronology_flag"},{label:"NARA page URL",key:"source_page_url"},
  {label:"NARA image URL",key:"source_image_url"},{label:"Review status",key:"manual_review_status"},{label:"Verified first-payment date",key:"verified_first_payment_date"},
  {label:"Verification note",key:"verification_note"},{label:"Visual check note",value:r => r.claim_id === "W-10769" && r.page_number === "16" ? "Source image opened 2026-11-23; handwriting is faint and needs a second human reading." : ""},
];
const actualLast = writeTable(actualSheet, "Possible actual first-payment evidence", "Review these 77 pages individually; dates and recipient identity are provisional until the scan is read", actualCols, actual, "ActualFirstReview", [14,15,25,25,9,70,18,35,24,20,30,22,18,18,18,18,42,34,48,48,28,21,34,45], 2);
actualSheet.getRange(`M6:M${actualLast}`).format.numberFormat = "0";
actualSheet.getRange(`N6:N${actualLast}`).format.numberFormat = "0.00";
actualSheet.getRange(`Q6:R${actualLast}`).conditionalFormats.add("notContainsBlanks", { format: { fill: colors.paleRed, font: { color: "#9C0006", bold: true } } });
actualSheet.getRange(`L6:L${actualLast}`).conditionalFormats.add("containsText", { text: "Yes", format: { fill: colors.paleGreen, font: { color: "#375623", bold: true } } });

const secondaryCols = [
  {label:"Claim ID",key:"claim_id"},{label:"File ID",key:"file_id"},{label:"Page",key:"page_number"},{label:"Category",key:"evidence_category"},
  {label:"Widow name candidate",key:"widow_name_candidates"},{label:"Veteran name candidate",key:"veteran_name_candidates"},{label:"Matched cues",key:"matched_cues"},
  {label:"OCR context",key:"ocr_context"},{label:"NARA page URL",key:"source_page_url"},{label:"NARA image URL",key:"source_image_url"},
  {label:"Review status",key:"manual_review_status"},{label:"Verification note",key:"verification_note"},
];
writeTable(scheduledSheet, "Scheduled and other first-payment references", "These pages mention first payment but do not by themselves prove that the widow received money", secondaryCols, scheduled, "ScheduledOtherReview", [14,15,9,42,25,25,28,72,48,48,28,36], 2);
writeTable(arrearsSheet, "Arrears and payment review", "Secondary queue: arrears language may reveal delayed disbursement, but each page must be read for event and recipient", secondaryCols, arrears, "ArrearsReview", [14,15,9,30,25,25,28,72,48,48,28,36], 2);

const fileCols = [
  {label:"Claim ID",key:"claim_id"},{label:"File ID",key:"file_id"},{label:"File title",key:"file_title"},{label:"Best category",key:"best_evidence_category"},
  {label:"Candidate pages",key:"candidate_pages"},{label:"Possible actual pages",key:"possible_actual_first_payment_pages"},{label:"Dated actual candidates",key:"dated_first_payment_candidates"},
  {label:"Widow gap candidates",key:"widow_gap_candidates"},{label:"Scheduled pages",key:"scheduled_first_payment_pages"},{label:"Other first references",key:"other_first_payment_reference_pages"},
  {label:"Arrears pages",key:"arrears_payment_pages"},{label:"Rate-analysis cohort",key:"analysis_ready_rate_cohort"},{label:"Review status",key:"manual_review_status"},{label:"Best NARA page URL",key:"best_source_page_url"},
];
writeTable(fileSheet, "Payment-evidence file summary", "One row per W file with at least one focused first-payment or arrears clue", fileCols, fileSummary, "PaymentFileSummary", [14,15,55,42,15,18,19,18,16,19,15,18,28,48], 2);

title(methodSheet, "Methodology and limits", "How the payment-evidence queue was created and what it can—and cannot—show", "H");
const methodRows = [
  ["Step", "Method or rule", "Reason"],
  ["1. File population", "Start with 19,967 parsed primary W files from the file-level inventory.", "Uses the Smithsonian-recommended W identifier and treats the digital file, not a selected page, as the archival unit."],
  ["2. Full-file OCR", "Search 974,862 RevX OCR pages stored with the RevolutionCrossroads Hugging Face pension-file collection.", "Avoids limiting the search to the earlier cleaned candidate pages."],
  ["3. Candidate classes", "Separate possible actual first payment, scheduled first payment, other first-payment references, arrears/payment evidence, generic mentions, final/later payment, and routing-only language.", "Prevents a printed future payment instruction or final voucher from being mistaken for first receipt."],
  ["4. Date extraction", "Extract an actual-payment date only when a date is grammatically attached to 'first payment made' or 'first paid.'", "Conservative rule reduces false dates drawn from statutes, certificates, or coverage periods."],
  ["5. Widow relevance", "Require the OCR context to name a widow before treating a row as a widow-payment gap candidate.", "Some W files contain first-payment statements about the veteran rather than the widow."],
  ["6. Same-page gap", "Calculate the gap only when commencement and payment dates occur on the same OCR page.", "Avoids joining dates from different pension events within one long file."],
  ["7. Source review", "Retain the NARA catalog page and image URL; all rows begin as pending source-page verification.", "OCR is a discovery aid, not the archival authority."],
  ["8. Current result", "One widow-specific same-page gap candidate: W-10769, page 16, OCR gap 319 days.", "This is a lead for manual confirmation, not a population statistic."],
  ["Source", "Hugging Face collection: https://huggingface.co/datasets/RevolutionCrossroads/nara_revolutionary_war_pension_files_PDFs", "Dataset metadata includes NARA identifiers, page links, page images, PDFs, and RevX OCR text."],
  ["Archival evidence", "National Archives page/image URLs stored on every review row.", "The scanned page—not the OCR—is the evidence to cite after verification."],
];
methodSheet.getRange("A6:C16").values = methodRows;
header(methodSheet.getRange("A6:C6"));
methodSheet.getRange("A7:C16").format = { font: { name: font, size: 10, color: colors.text }, verticalAlignment: "top", wrapText: true };
methodSheet.getRange("A7:C16").format.rowHeight = 58;
methodSheet.getRange("A:A").format.columnWidth = 22;
methodSheet.getRange("B:B").format.columnWidth = 70;
methodSheet.getRange("C:C").format.columnWidth = 64;
methodSheet.freezePanes.freezeRows(6);

workbook.recalculate();
await fs.mkdir(previewDir, { recursive: true });
for (const sheetName of ["Summary", "Actual-first review", "Scheduled and other", "Arrears review", "File summary", "Methodology"]) {
  const preview = await workbook.render({ sheetName, range: sheetName === "Summary" ? "A1:H16" : sheetName === "Methodology" ? "A1:C16" : "A1:L18", scale: 1, format: "png" });
  await fs.writeFile(`${previewDir}/${sheetName.toLowerCase().replaceAll(" ", "_")}.png`, new Uint8Array(await preview.arrayBuffer()));
}
const xlsx = await SpreadsheetFile.exportXlsx(workbook);
await xlsx.save(outputPath);

const inspection = await workbook.inspect({ kind: "sheet,table", maxChars: 7000, tableMaxRows: 3, tableMaxCols: 8 });
await fs.writeFile(`${previewDir}/inspection.txt`, inspection.ndjson ?? String(inspection));
console.log(JSON.stringify({ outputPath, rows: { actual: actual.length, scheduledOther: scheduled.length, arrears: arrears.length, files: fileSummary.length } }, null, 2));
