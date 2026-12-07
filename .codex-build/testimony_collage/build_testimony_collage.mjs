import sharp from "/Users/catietaras/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/sharp/dist/index.mjs";

const root = "/Users/catietaras/Desktop/smithsonian_project_ms1";
const sourceDir = `${root}/.codex-build/testimony_collage/candidates`;
const output = `${root}/deliverables/png_assets/slide_1_testimony_applications.png`;

const canvasWidth = 1600;
const canvasHeight = 1600;

async function framedTestimony(filename, pageWidth, pageHeight, angle) {
  // "contain" preserves every part of the archival scan, including the testimony text.
  const page = await sharp(`${sourceDir}/${filename}`)
    .resize({
      width: pageWidth,
      height: pageHeight,
      fit: "contain",
      background: "#ffffff",
    })
    .extend({ top: 18, bottom: 18, left: 18, right: 18, background: "#ffffff" })
    .png()
    .toBuffer();

  return sharp(page)
    .rotate(angle, { background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .png()
    .toBuffer();
}

const [left, right, center] = await Promise.all([
  // Handwritten service testimony.
  framedTestimony("53970567_p4.jpg", 710, 1080, -5),
  // Witness affidavit supporting the pension claim.
  framedTestimony("53970567_p12.jpg", 710, 1050, 5),
  // The widow's declaration, placed in the foreground.
  framedTestimony("53970567_p10.jpg", 810, 1210, -0.5),
]);

const background = Buffer.from(`
  <svg width="${canvasWidth}" height="${canvasHeight}" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="bg" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#17324D"/>
        <stop offset="1" stop-color="#0F2538"/>
      </linearGradient>
    </defs>
    <rect width="${canvasWidth}" height="${canvasHeight}" fill="url(#bg)"/>
    <rect x="28" y="28" width="1544" height="1544" rx="18" fill="none" stroke="#D7E0E2" stroke-width="3" opacity="0.55"/>
  </svg>
`);

await sharp(background)
  .composite([
    { input: left, left: 25, top: 245 },
    { input: right, left: 875, top: 250 },
    { input: center, left: 395, top: 150 },
  ])
  .png({ compressionLevel: 9 })
  .toFile(output);

console.log(output);
