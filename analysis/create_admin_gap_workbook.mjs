import fs from "node:fs/promises";
import { SpreadsheetFile, Workbook } from "@oai/artifact-tool";

const [payloadPath, outputPath, previewDir] = process.argv.slice(2);
if (!previewDir) throw new Error("Usage: node create_admin_gap_workbook.mjs payload.json output.xlsx preview_dir");
const payload = JSON.parse(await fs.readFile(payloadPath, "utf8"));
const m = payload.metrics;

const wb = Workbook.create();
const summary = wb.worksheets.add("Summary");
const periods = wb.worksheets.add("Period summary");
const leads = wb.worksheets.add("Review leads");
const records = wb.worksheets.add("Administrative gaps");
const method = wb.worksheets.add("Methodology");

const font = "Arial";
const c = { navy:"#18344A", blue:"#2C6684", paleBlue:"#E7F1F6", amber:"#FFF2CC", red:"#FCE4E4", green:"#E2F0D9", gray:"#5E6870", text:"#1F2933", white:"#FFFFFF" };
for (const s of [summary, periods, leads, records, method]) s.showGridLines = false;

function colName(i) { let n=i+1,s=""; while(n){n--;s=String.fromCharCode(65+n%26)+s;n=Math.floor(n/26);} return s; }
function asDate(v) { if (!v) return null; const [y,mo,d]=v.split("-").map(Number); return new Date(Date.UTC(y,mo-1,d)); }
function title(s, name, subtitle, lastCol) {
  s.getRange("A2").values=[[name]]; s.getRange("A2").format.font={name:font,size:15,bold:true,color:c.navy};
  s.getRange("A3").values=[[subtitle]]; s.getRange("A3").format.font={name:font,size:10,italic:true,color:c.gray};
  s.getRange(`A4:${lastCol}4`).format.borders={bottom:{style:"thin",color:c.navy}};
}
function styleHeader(r) { r.format={fill:c.navy,font:{name:font,size:10,bold:true,color:c.white},horizontalAlignment:"center",verticalAlignment:"center",wrapText:true,borders:{insideVertical:{style:"thin",color:c.white}}}; r.format.rowHeight=34; }
function table(s, heading, subtitle, cols, rows, tableName, widths, freeze=2) {
  const lastCol=colName(cols.length-1); title(s,heading,subtitle,lastCol);
  s.getRange(`A5:${lastCol}5`).values=[cols.map(x=>x.label)]; styleHeader(s.getRange(`A5:${lastCol}5`));
  const matrix=rows.map(row=>cols.map(x=>x.value?x.value(row):(row[x.key]??"")));
  if(matrix.length)s.getRange("A6").write(matrix);
  const lastRow=5+matrix.length;
  if(matrix.length){const body=s.getRange(`A6:${lastCol}${lastRow}`);body.format.font={name:font,size:9,color:c.text};body.format.verticalAlignment="center";body.format.rowHeight=20;const t=s.tables.add(`A5:${lastCol}${lastRow}`,true,tableName);t.style="TableStyleMedium2";}
  widths.forEach((w,i)=>s.getRangeByIndexes(0,i,Math.max(lastRow,6),1).format.columnWidth=w);
  s.freezePanes.freezeRows(5);s.freezePanes.freezeColumns(freeze);return lastRow;
}

title(summary,"Widow pension administrative gaps","Commencement date to certificate issue date; a proxy for potential delayed access, not an observed first-payment interval","N");
const overview=[
  ["Measure","Result","Meaning"],
  ["Strict nonnegative gap records",m.included_nonnegative_gaps,"One event-aligned date pair per W file"],
  ["Mean administrative gap",m.mean_gap_years,"Average; pulled upward by long-delay cases"],
  ["Median administrative gap",m.median_gap_years,"Half of included gaps are longer and half shorter"],
  ["Middle 50%",`${m.q1_gap_years.toFixed(2)} to ${m.q3_gap_years.toFixed(2)} years`,"25th to 75th percentile"],
  ["Ten years or longer",m.ten_year_or_longer_count,m.ten_year_or_longer_share],
  ["Twenty years or longer",m.twenty_year_or_longer_count,m.twenty_year_or_longer_share],
  ["IQR long-delay outliers",m.iqr_outlier_count,`Gap exceeds ${m.iqr_outlier_cutoff_years.toFixed(2)} years`],
  ["Top 1% delay threshold",m.p99_gap_years,"50 records meet or exceed this threshold"],
];
summary.getRange("A6:C14").values=overview;styleHeader(summary.getRange("A6:C6"));
summary.getRange("A7:C14").format.font={name:font,size:10,color:c.text};summary.getRange("A7:C14").format.rowHeight=28;
summary.getRange("A:A").format.columnWidth=35;summary.getRange("B:B").format.columnWidth=20;summary.getRange("C:C").format.columnWidth=52;
summary.getRange("B7:B7").format.numberFormat="#,##0";summary.getRange("B11:B13").format.numberFormat="#,##0";
summary.getRange("B8:B9").format.numberFormat="0.00 \"years\"";summary.getRange("B12:B12").format.numberFormat="#,##0";summary.getRange("B13:B13").format.numberFormat="#,##0";summary.getRange("B14:B14").format.numberFormat="0.00 \"years\"";
summary.getRange("C11:C12").format.numberFormat="0.0%";

summary.getRange("E6:J6").values=[["Interpretation",null,null,null,null,null]];summary.getRange("E6:J6").format={fill:c.amber,font:{name:font,size:10,bold:true,color:c.text},borders:{preset:"outside",style:"thin",color:"#BF9000"}};
summary.getRange("E7:J12").merge(true);summary.getRange("E7:E12").values=[
  ["The median administrative gap is 3.63 years; the mean is 5.49 years because the distribution has a long right tail."],
  ["Arrears language appears on 1,650 included event pages. Their median gap is 5.25 years, compared with 2.84 years without an arrears cue."],
  ["This association supports an inference that long administrative delays plausibly postponed access to ordinary payments or produced back-pay obligations."],
  ["It does not identify the date a widow first received money. Use 'potential payment delay' or 'payment-delay exposure,' not 'actual payment gap.'"],
  ["Statistical outliers are research leads. They are not evidence of error, fraud, or unequal treatment without source review."],
  ["Files with conflicting chronology, multiple event pairs, or missing dates are excluded from the descriptive statistics and retained for review."],
];
summary.getRange("E7:J12").format={fill:"#FFFDF3",font:{name:font,size:10,color:c.text},wrapText:true,verticalAlignment:"center",borders:{preset:"outside",style:"thin",color:"#D6B656"}};summary.getRange("E7:J12").format.rowHeight=42;summary.getRange("E:J").format.columnWidth=18;

summary.getRange("A18:D18").values=[["Event-page group","Records","Mean gap (years)","Median gap (years)"]];styleHeader(summary.getRange("A18:D18"));
summary.getRange("A19:D20").values=[
  ["Arrears cue present",m.arrears_cue_count,m.arrears_mean_gap_years,m.arrears_median_gap_years],
  ["No arrears cue",m.no_arrears_count,m.no_arrears_mean_gap_years,m.no_arrears_median_gap_years],
];
summary.getRange("A19:D20").format.font={name:font,size:10,color:c.text};summary.getRange("B19:B20").format.numberFormat="#,##0";summary.getRange("C19:D20").format.numberFormat="0.00";

summary.getRange("A23:C23").values=[["Excluded group","Files","Reason"]];styleHeader(summary.getRange("A23:C23"));
summary.getRange("A24:C26").values=[
  ["Chronology conflicts",m.chronology_conflicts,"Certificate date precedes commencement date"],
  ["Ambiguous event matches",m.ambiguous_event_matches,"Rate-supporting pages contain multiple date pairs"],
  ["Missing date pairs",m.missing_event_date_pairs,"No rate-supporting page has both required dates"],
];
summary.getRange("A24:C26").format.font={name:font,size:10,color:c.text};summary.getRange("B24:B26").format.numberFormat="#,##0";

const periodCols=[
  {label:"Certificate period",key:"comparison_period"},{label:"Included files",key:"included_files"},{label:"Mean gap (years)",key:"mean_gap_years"},{label:"Median gap (years)",key:"median_gap_years"},{label:"90th percentile",key:"p90_gap_years"},{label:"10+ year files",key:"ten_year_or_longer_count"},{label:"10+ year share",key:"ten_year_or_longer_share"},{label:"IQR outlier files",key:"iqr_outlier_count"},{label:"Arrears-cue files",key:"arrears_cue_count"},{label:"Arrears-cue share",key:"arrears_cue_share"},
];
const periodLast=table(periods,"Administrative gaps by certificate period","All period summaries use the same strict nonnegative-gap cohort",periodCols,payload.periods,"AdminGapPeriods",[34,15,18,19,17,16,16,17,17,17],1);
periods.getRange(`B6:B${periodLast}`).format.numberFormat="#,##0";periods.getRange(`C6:E${periodLast}`).format.numberFormat="0.00";periods.getRange(`F6:F${periodLast}`).format.numberFormat="#,##0";periods.getRange(`G6:G${periodLast}`).format.numberFormat="0.0%";periods.getRange(`H6:I${periodLast}`).format.numberFormat="#,##0";periods.getRange(`J6:J${periodLast}`).format.numberFormat="0.0%";
const chart=summary.charts.add("bar",[periods.getRange(`A5:A${periodLast}`),periods.getRange(`C5:C${periodLast}`),periods.getRange(`D5:D${periodLast}`)]);chart.setPosition("F17","N34");chart.title="Administrative gap by certificate period (years)";chart.titleTextStyle.typeface=font;chart.titleTextStyle.fontSize=12;chart.legend={position:"top",textStyle:{typeface:font}};chart.xAxis={axisType:"textAxis",textStyle:{typeface:font,fontSize:9}};chart.yAxis={numberFormatCode:"0.0",numberFormatSourceLinked:false,textStyle:{typeface:font,fontSize:9}};chart.yAxis.title.text="Years";

const detailCols=[
  {label:"Claim ID",key:"claim_id"},{label:"File ID",key:"file_id"},{label:"Widow name",key:"widow_name"},{label:"Veteran name",key:"veteran_name"},{label:"Certificate period",key:"comparison_period"},{label:"Annual pension",key:"annual_pension_amount"},{label:"Page",key:"page_number"},{label:"Commencement date",value:r=>asDate(r.pension_commencement_date)},{label:"Certificate date",value:r=>asDate(r.certificate_issue_date)},{label:"Gap (days)",key:"administrative_gap_days"},{label:"Gap (years)",key:"administrative_gap_years"},{label:"Arrears cue",key:"arrears_cue_on_event_page"},{label:"Analysis status",key:"analysis_status"},{label:"Exclusion reason",key:"analysis_exclusion_reason"},{label:"IQR outlier",key:"iqr_long_delay_outlier"},{label:"Top 1%",key:"top_one_percent_delay"},{label:"10+ years",key:"ten_year_or_longer"},{label:"20+ years",key:"twenty_year_or_longer"},{label:"Review lead type",key:"review_lead_type"},{label:"NARA page URL",key:"source_page_url"},{label:"Event-page text",key:"source_text"},{label:"Inference limit",key:"inference_limit"},
];
const widths=[14,15,25,25,34,16,9,17,17,14,14,13,38,48,13,12,12,12,34,48,76,48];
const leadLast=table(leads,"Administrative-gap review leads","Long-delay statistical outliers and chronology conflicts; every row requires source-page review",detailCols,payload.leads,"AdminGapLeads",widths,2);
const recordLast=table(records,"Administrative-gap records","One row per analysis-ready W file; exclusions remain explicit",detailCols,payload.records,"AdminGapRecords",widths,2);
for(const [s,last] of [[leads,leadLast],[records,recordLast]]){
  s.getRange(`F6:F${last}`).format.numberFormat='"$"#,##0.00';s.getRange(`H6:I${last}`).format.numberFormat="mm/dd/yy";s.getRange(`J6:J${last}`).format.numberFormat="#,##0";s.getRange(`K6:K${last}`).format.numberFormat="0.00";
  s.getRange(`M6:M${last}`).conditionalFormats.add("containsText",{text:"Excluded",format:{fill:c.red,font:{color:"#9C0006",bold:true}}});
  s.getRange(`O6:O${last}`).conditionalFormats.add("containsText",{text:"Yes",format:{fill:c.amber,font:{color:"#7F6000",bold:true}}});
}

title(method,"Methodology and inference boundary","Definitions, selection rules, anomaly thresholds, and appropriate language","C");
const methodRows=[
  ["Step","Rule","Purpose"],
  ["Population","Start with 5,856 analysis-ready single-rate W files.","Keeps one archival file and one rate candidate as the design unit."],
  ["Event matching","Use only the cleaned page or pages that supported the file's included annual-rate candidate.","Avoids joining a commencement date from one pension event to a certificate date from another event in the same file."],
  ["Strict date pair","Include a file only when its supporting rate-event pages yield exactly one commencement/certificate date pair.","Excludes 426 ambiguous matches and 183 missing pairs rather than choosing dates arbitrarily."],
  ["Chronology","Exclude negative intervals from descriptive statistics and retain them as review leads.","The 326 reversed pairs may reflect OCR, date parsing, or event-classification problems."],
  ["Administrative gap","Certificate issue date minus pension commencement date, expressed in days and years.","Measures administrative timing. It does not observe receipt of money."],
  ["Long-delay anomaly","Flag gaps above Q3 + 1.5×IQR. Current cutoff: 14.29 years.","A standard distribution-based research-lead rule, not evidence of wrongdoing."],
  ["Extreme delay","Flag the top 1% at 35.18 years or longer and retain 10- and 20-year descriptive thresholds.","Makes the most consequential cases easy to inspect."],
  ["Arrears comparison","Identify 'arrear' or 'arrears' on the matched event page and compare group medians.","Arrears pages have a 5.25-year median gap versus 2.84 years without the cue."],
  ["Permitted inference","Long administrative gaps plausibly delayed access to ordinary payment or created back-pay exposure.","Use 'potential payment delay' or 'payment-delay exposure.'"],
  ["Prohibited claim","Do not call this the actual time to first payment or assert that a widow received no money during the interval.","Payment books or confirmed payment-date evidence are required for that claim."],
  ["Sources","November 15, 2026 cleaned checkpoint; W-file analysis-ready cohort; row-level NARA catalog links.","The linked archival page remains the evidence for every event-level interpretation."],
];
method.getRange("A6:C17").values=methodRows;styleHeader(method.getRange("A6:C6"));method.getRange("A7:C17").format={font:{name:font,size:10,color:c.text},verticalAlignment:"top",wrapText:true};method.getRange("A7:C17").format.rowHeight=56;method.getRange("A:A").format.columnWidth=23;method.getRange("B:B").format.columnWidth=72;method.getRange("C:C").format.columnWidth=65;method.freezePanes.freezeRows(6);

wb.recalculate();
await fs.mkdir(previewDir,{recursive:true});
for(const [name,range] of [["Summary","A1:N34"],["Period summary","A1:J16"],["Review leads","A1:V18"],["Administrative gaps","A1:V18"],["Methodology","A1:C17"]]){
  const png=await wb.render({sheetName:name,range,scale:1,format:"png"});await fs.writeFile(`${previewDir}/${name.toLowerCase().replaceAll(" ","_")}.png`,new Uint8Array(await png.arrayBuffer()));
}
const errors=await wb.inspect({kind:"match",searchTerm:"#REF!|#DIV/0!|#VALUE!|#NAME\\?|#N/A|#NUM!|#NULL!|#SPILL!|#CALC!",options:{useRegex:true,maxResults:300},summary:"final formula error scan"});
await fs.writeFile(`${previewDir}/formula_errors.ndjson`,errors.ndjson??String(errors));
const out=await SpreadsheetFile.exportXlsx(wb);await out.save(outputPath);
console.log(JSON.stringify({outputPath,records:payload.records.length,leads:payload.leads.length,periods:payload.periods.length},null,2));
