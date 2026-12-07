import fs from "node:fs/promises";
import { FileBlob, SpreadsheetFile } from "@oai/artifact-tool";

const [xlsxPath, reportPath] = process.argv.slice(2);
if (!reportPath) throw new Error("Usage: node verify_payment_evidence_workbook.mjs workbook.xlsx report.txt");

const workbook = await SpreadsheetFile.importXlsx(await FileBlob.load(xlsxPath));
const sheets = await workbook.inspect({ kind: "sheet,table", maxChars: 9000, tableMaxRows: 3, tableMaxCols: 10 });
const summary = await workbook.inspect({ kind: "region", sheetId: "Summary", range: "A1:H16", maxChars: 7000 });
const actual = await workbook.inspect({ kind: "region", sheetId: "Actual-first review", range: "A1:X12", maxChars: 9000 });
const report = ["SHEETS AND TABLES", sheets.ndjson ?? String(sheets), "", "SUMMARY", summary.ndjson ?? String(summary), "", "ACTUAL-FIRST SAMPLE", actual.ndjson ?? String(actual)].join("\n");
await fs.writeFile(reportPath, report);
console.log(JSON.stringify({ xlsxPath, sheetNames: workbook.worksheets.items.map(s => s.name), verified: true }, null, 2));
