import sharp from "/Users/catietaras/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/sharp/dist/index.mjs";
import { rename } from "node:fs/promises";

const root = "/Users/catietaras/Desktop/smithsonian_project_ms1";

const files = [
  `${root}/deliverables/png_assets/chart_1_comparison_fields.png`,
  `${root}/deliverables/png_assets/chart_2_certificate_dates_by_law_period.png`,
];

const palette = [
  { from: [36, 127, 119], to: [23, 50, 77] },
  { from: [201, 94, 70], to: [93, 119, 139] },
  { from: [71, 123, 170], to: [74, 103, 129] },
  { from: [217, 166, 58], to: [93, 119, 139] },
];

function distanceSquared(a, b) {
  return (
    (a[0] - b[0]) ** 2 +
    (a[1] - b[1]) ** 2 +
    (a[2] - b[2]) ** 2
  );
}

for (const file of files) {
  const { data, info } = await sharp(file)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  for (let i = 0; i < data.length; i += 4) {
    const pixel = [data[i], data[i + 1], data[i + 2]];
    for (const color of palette) {
      if (distanceSquared(pixel, color.from) <= 75 ** 2) {
        data[i] = color.to[0];
        data[i + 1] = color.to[1];
        data[i + 2] = color.to[2];
        break;
      }
    }
  }

  const tempFile = `${file}.tmp.png`;
  await sharp(data, {
    raw: {
      width: info.width,
      height: info.height,
      channels: 4,
    },
  })
    .png({ compressionLevel: 9 })
    .toFile(tempFile);

  await rename(tempFile, file);
}

console.log(files.join("\n"));
