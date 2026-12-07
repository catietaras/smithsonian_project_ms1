import sharp from "/Users/catietaras/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/sharp/dist/index.mjs";

const input = "/Users/catietaras/Desktop/chart_1_comparison_fields.png";
const output = "/Users/catietaras/Desktop/smithsonian_project_ms1/deliverables/png_assets/chart_1_comparison_fields_corrected.png";

const replacement = Buffer.from(`
  <svg width="150" height="44" xmlns="http://www.w3.org/2000/svg">
    <rect width="150" height="44" fill="#F7F5F0"/>
    <text x="146" y="18" text-anchor="end" font-family="Arial, Helvetica, sans-serif" font-size="10" fill="#17324D">Pages assigned to a</text>
    <text x="146" y="31" text-anchor="end" font-family="Arial, Helvetica, sans-serif" font-size="10" fill="#17324D">widow group</text>
  </svg>
`);

await sharp(input)
  .composite([{ input: replacement, left: 53, top: 430 }])
  .png({ compressionLevel: 9 })
  .toFile(output);

console.log(output);
