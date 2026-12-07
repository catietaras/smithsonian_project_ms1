import sharp from "/Users/catietaras/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/sharp/dist/index.mjs";

const root = "/Users/catietaras/Desktop/smithsonian_project_ms1";
const sourceDir = `${root}/.codex-build/png_assets/sources`;
const output = `${root}/deliverables/png_assets/slide_1_actual_pension_applications.png`;

const width = 1600;
const height = 1600;

async function framedPage(filename, pageWidth, pageHeight, angle) {
  const cropPosition = filename.includes("53970567") ? "northwest" : "north";
  const page = await sharp(`${sourceDir}/${filename}`)
    .resize({ width: pageWidth, height: pageHeight, fit: "cover", position: cropPosition })
    .extend({ top: 18, bottom: 18, left: 18, right: 18, background: "#ffffff" })
    .png()
    .toBuffer();

  return sharp(page)
    .rotate(angle, { background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .png()
    .toBuffer();
}

const [left, right, center] = await Promise.all([
  framedPage("nara_111408757_page3.jpg", 650, 1120, -5),
  framedPage("nara_54238880_page3.jpg", 650, 1120, 5),
  framedPage("nara_53970567_page23.jpg", 760, 1300, -0.5),
]);

const background = Buffer.from(`
  <svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="bg" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#17324D"/>
        <stop offset="1" stop-color="#0F2538"/>
      </linearGradient>
    </defs>
    <rect width="${width}" height="${height}" fill="url(#bg)"/>
    <rect x="28" y="28" width="1544" height="1544" rx="18" fill="none" stroke="#D7E0E2" stroke-width="3" opacity="0.55"/>
  </svg>
`);

await sharp(background)
  .composite([
    { input: left, left: 35, top: 210 },
    { input: right, left: 900, top: 210 },
    { input: center, left: 415, top: 90 },
  ])
  .png({ compressionLevel: 9 })
  .toFile(output);

console.log(output);
