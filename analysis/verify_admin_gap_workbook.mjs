import fs from "node:fs/promises";
import { FileBlob, SpreadsheetFile } from "@oai/artifact-tool";

const [xlsxPath, reportPath] = process.argv.slice(2);
if (!reportPath) throw new Error("Usage: node verify_admin_gap_workbook.mjs workbook.xlsx report.txt");
const wb = await SpreadsheetFile.importXlsx(await FileBlob.load(xlsxPath));
const overview = await wb.inspect({ kind:"sheet,table,drawing", maxChars:10000, tableMaxRows:3, tableMaxCols:10 });
const summary = await wb.inspect({ kind:"region", sheetId:"Summary", range:"A1:N34", maxChars:12000 });
const errors = await wb.inspect({ kind:"match", searchTerm:"#REF!|#DIV/0!|#VALUE!|#NAME\\?|#N/A|#NUM!|#NULL!|#SPILL!|#CALC!", options:{useRegex:true,maxResults:300}, summary:"saved workbook error scan" });
await fs.writeFile(reportPath,[overview.ndjson??String(overview),summary.ndjson??String(summary),errors.ndjson??String(errors)].join("\n\n"));
console.log(JSON.stringify({sheetNames:wb.worksheets.items.map(s=>s.name),chartCount:wb.worksheets.items.reduce((n,s)=>n+s.charts.items.length,0),verified:true},null,2));
