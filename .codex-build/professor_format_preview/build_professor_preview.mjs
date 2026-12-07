import fs from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { Presentation, PresentationFile } from "@oai/artifact-tool";

const workspaceDir = "/Users/catietaras/Desktop/smithsonian_project_ms1";
const SKILL_DIR = "/Users/catietaras/.codex/plugins/cache/openai-primary-runtime/presentations/26.1112.11217/skills/presentations";
const RUNTIME_PYTHON = "/Users/catietaras/.cache/codex-runtimes/codex-primary-runtime/dependencies/python/bin/python3";
const buildDir = path.join(workspaceDir, ".codex-build/professor_format_preview");
const previewDir = path.join(buildDir, "previews");
const stagingDir = path.join(buildDir, "finalizer");
const outputDir = path.join(workspaceDir, "deliverables");
const FINAL_PPTX = path.join(outputDir, "smithsonian_professor_format_preview_2026-11-17_v4.pptx");

const { finalizePresentation, resolvePresentationFont } = await import(
  pathToFileURL(path.join(SKILL_DIR, "container_tools/artifact_tool_utils.mjs")).href,
);

const FONT = resolvePresentationFont();
const C = {
  navy: "#17324D",
  teal: "#247F77",
  gold: "#D9A63A",
  ink: "#193147",
  slate: "#647987",
  pale: "#E7ECEE",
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

function baseSlide() {
  const slide = deck.slides.add();
  slide.background.fill = C.paper;
  addText(slide, String(deck.slides.items.length), 1170, 686, 46, 16, { fontSize: 10, color: C.slate, align: "right" });
  return slide;
}

function addLabelAndBody(slide, label, body, left, top, width, bodyHeight = 48) {
  addText(slide, label, left, top, width, 24, { fontSize: 16, bold: true, color: C.navy });
  addText(slide, body, left, top + 26, width, bodyHeight, { fontSize: 16, color: C.ink });
}

function addPlaceholder(slide, left, top, width, height, title, subtitle) {
  slide.shapes.add({
    geometry: "rect",
    position: { left, top, width, height },
    fill: C.pale,
    line: { style: "solid", fill: C.grid, width: 1 },
  });
  addText(slide, title, left + 36, top + height / 2 - 36, width - 72, 34, {
    fontSize: 22,
    bold: true,
    color: C.slate,
    align: "center",
    valign: "middle",
  });
  addText(slide, subtitle, left + 56, top + height / 2 + 6, width - 112, 52, {
    fontSize: 15,
    color: C.slate,
    align: "center",
    valign: "middle",
  });
}

// 1. Project
{
  const slide = baseSlide();
  const left = 72;
  const width = 478;
  addLabelAndBody(slide, "Name", "Catie Taras", left, 54, width, 32);
  addLabelAndBody(
    slide,
    "Collection / Dataset",
    "NARA Revolutionary War pension and bounty-land application files, accessed through an OCR corpus on Hugging Face.",
    left,
    122,
    width,
    62,
  );
  addLabelAndBody(
    slide,
    "Project Title",
    "Who were the widows who received unusual pension benefits?",
    left,
    218,
    width,
    54,
  );
  addLabelAndBody(
    slide,
    "Project Description",
    "The final project will be an interactive research view for finding unusually high or low yearly pension amounts among Revolutionary War widows. It will connect each statistical pattern to the original page, dates, and pension law so the amount can be reviewed in context.",
    left,
    312,
    width,
    122,
  );
  addText(slide, "Context", left, 472, width, 24, { fontSize: 16, bold: true, color: C.navy });
  addText(slide, "What: Compare yearly amounts among widows from the same period with similar rank and service.", left, 502, width, 44, { fontSize: 15, color: C.ink });
  addText(slide, "Why: Determine whether unusual amounts reflect pension changes or problems in the extracted data.", left, 552, width, 44, { fontSize: 15, color: C.ink });
  addText(slide, "How: Link cleaned records to the legal timeline and original pages in a filterable research view.", left, 602, width, 48, { fontSize: 15, color: C.ink });
  addPlaceholder(
    slide,
    594,
    54,
    614,
    612,
    "Representative image",
    "Original pension record or research-view preview to add after approval",
  );
  slide.speakerNotes.text = [
    "Source: README.md, Research objective, Source and scope, and Initial visualizations and story.",
    "This is a structure-and-copy preview. The representative image is intentionally left as a placeholder.",
  ];
}

// 2. Data
{
  const slide = baseSlide();
  addText(slide, "40,058", 78, 54, 220, 46, { fontSize: 32, bold: true, color: C.teal });
  addText(slide, "candidate pages", 78, 98, 240, 34, { fontSize: 15, color: C.slate });
  addText(slide, "20,191", 344, 54, 220, 46, { fontSize: 32, bold: true, color: C.navy });
  addText(slide, "pension files", 344, 98, 220, 34, { fontSize: 15, color: C.slate });

  addLabelAndBody(
    slide,
    "Datasets",
    "The main dataset contains OCR text from NARA Revolutionary War pension files in a Hugging Face corpus. The project also uses a chronology of major pension laws and links to the original page scans.",
    78,
    166,
    500,
    88,
  );
  addLabelAndBody(
    slide,
    "Processing and validation",
    "I searched for “widow,” “per annum,” and “dollar,” preserved the original text, and separated widow names, dates, yearly amounts, rank, service length, law references, and document types. I checked identifiers, dates, and service-length groups. The original pages still need review to confirm names, amounts, laws, and records with more than one amount.",
    78,
    294,
    500,
    176,
  );
  addLabelAndBody(
    slide,
    "Connections and use",
    "The cleaned records will connect to the legislation chronology and original scans. Summary charts will identify unusual amounts, then the source pages will be reviewed to explain them.",
    78,
    514,
    500,
    94,
  );
  addPlaceholder(
    slide,
    626,
    166,
    582,
    446,
    "Data image",
    "Cleanup process, chart, or source-data screenshot to add after approval",
  );
  slide.speakerNotes.text = [
    "Sources: README.md, What the counts mean, Data available for analysis, and Analysis rules.",
    "The numeric values are extracted annual-rate candidates, not confirmed payments.",
  ];
}

// 3. Visuals
{
  const slide = baseSlide();
  addText(
    slide,
    "An interactive research view will move from overall patterns to individual pension records.",
    72,
    70,
    500,
    76,
    { fontSize: 23, bold: true, color: C.ink },
  );
  addText(slide, "Planned visuals", 72, 176, 500, 28, { fontSize: 17, bold: true, color: C.navy });
  const visuals = [
    "Distribution of yearly pension amounts",
    "Comparisons by certificate period, rank, and service length",
    "Timeline of major pension laws",
    "Filters for record status and missing information",
    "Record view with widow name, amount, dates, page text, scan, and review notes",
  ];
  let y = 220;
  for (const item of visuals) {
    addText(slide, "•", 76, y, 24, 30, { fontSize: 18, bold: true, color: C.gold });
    addText(slide, item, 108, y, 438, 54, { fontSize: 17, color: C.ink });
    y += 72;
  }
  addText(
    slide,
    "A researcher will be able to filter the records, select an unusual amount, and open the evidence needed to review it.",
    72,
    594,
    500,
    62,
    { fontSize: 16, color: C.slate },
  );
  addPlaceholder(
    slide,
    594,
    54,
    614,
    600,
    "Visual mockup",
    "Interactive research-view preview to add after approval",
  );
  slide.speakerNotes.text = [
    "Sources: README.md, Initial visualizations and story, Anomaly-candidate analysis, and Qualitative context.",
    "This is a structure-and-copy preview. The final visual mockup will be created only after approval.",
  ];
}

await fs.mkdir(previewDir, { recursive: true });
await fs.mkdir(stagingDir, { recursive: true });
await fs.mkdir(outputDir, { recursive: true });

for (const [index, slide] of deck.slides.items.entries()) {
  const stem = `slide-${String(index + 1).padStart(2, "0")}`;
  const png = await deck.export({ slide, format: "png", scale: 1 });
  await fs.writeFile(path.join(previewDir, `${stem}.png`), new Uint8Array(await png.arrayBuffer()));
}

const montage = await deck.export({ format: "webp", montage: true });
await fs.writeFile(path.join(previewDir, "professor-format-preview.webp"), new Uint8Array(await montage.arrayBuffer()));

const candidatePath = path.join(stagingDir, "candidate.pptx");
await (await PresentationFile.exportPptx(deck)).save(candidatePath);

const result = await finalizePresentation({
  workspaceDir,
  candidatePath,
  finalPath: FINAL_PPTX,
  pythonExecutable: RUNTIME_PYTHON,
  integrityValidatorPath: path.join(SKILL_DIR, "container_tools/inspect_presentation_package_integrity.py"),
  layoutValidatorPath: path.join(SKILL_DIR, "container_tools/inspect_presentation_layout_geometry.py"),
  layoutArgs: [
    "--expected-slide-size-emu",
    "12192000,6858000",
    "--validate-heading-fit",
  ],
  explicitTotalSlideCount: 3,
  requiredNativeTableOwnerSlides: [],
  requiredNativeChartOwnerSlides: [],
  fontPolicy: { basis: "design", families: [FONT, "Arial"] },
  verifyArtifactToolImport: true,
  receiptPath: path.join(stagingDir, "smithsonian_professor_format_preview_v4.validation.json"),
});

console.log(JSON.stringify({ finalPath: FINAL_PPTX, montagePath: path.join(previewDir, "professor-format-preview.webp"), validation: result }, null, 2));
