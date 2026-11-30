import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { stdin as input, stdout as output } from "node:process";
import readline from "node:readline/promises";
import pkg from "ico-endec";
import sharp from "sharp";

const { encode } = pkg;
const OUTPUT_DIR = path.resolve(import.meta.dirname, "..", ".generated");

function saveGeneratedFile(filename, content, encoding) {
  mkdirSync(OUTPUT_DIR, { recursive: true });
  const targetPath = path.join(OUTPUT_DIR, filename);
  writeFileSync(targetPath, content, encoding);
  console.log(`Generated ${path.join(".generated", filename)}`);
}

const COLOR_PRESETS = {
  "brand-dark": {
    book: "#f1f1f1",
    accent: "#34d399",
    background: "#0a0a0a",
  },
  "brand-light": {
    book: "#171717",
    accent: "#15803d",
    background: "#ffffff",
  },
  white: {
    book: "#ffffff",
    accent: "#ffffff",
    background: "#0a0a0a",
  },
  black: {
    book: "#000000",
    accent: "#000000",
    background: "#ffffff",
  },
};

function resolveFormat(raw) {
  const value = raw.trim().toLowerCase();
  if (value === "ico" || value === "i") {
    return "ico";
  }
  if (value === "apple" || value === "a") {
    return "apple";
  }
  if (value === "svg" || value === "s") {
    return "svg";
  }
  return "png";
}

function resolveColorPreset(raw) {
  const value = raw.trim().toLowerCase();
  if (value === "brand-light" || value === "bl") {
    return "brand-light";
  }
  if (value === "white" || value === "w") {
    return "white";
  }
  if (value === "black" || value === "b") {
    return "black";
  }
  return "brand-dark";
}

function makeKathavaaniSvg(renderSize, options) {
  const { book, accent, background, wantBackground, bgShape, scale } = options;

  let bgCode = "";
  if (wantBackground) {
    bgCode =
      bgShape === "square"
        ? `<rect width="100%" height="100%" fill="${background}" />`
        : `<circle cx="16" cy="16" r="16" fill="${background}" />`;
  }

  const transformAttr =
    wantBackground && scale !== 1.0
      ? ` transform="translate(16, 16) scale(${scale}) translate(-16, -16)"`
      : "";

  return `<svg width="${renderSize}" height="${renderSize}" viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
  ${bgCode}
  <g${transformAttr}>
    <rect x="3.5" y="5.5" width="14.5" height="21" rx="2.5" stroke="${book}" stroke-width="2.1" />
    <path d="M8 5.5V26.5" stroke="${book}" stroke-width="1.7" stroke-opacity="0.55" />
    <path d="M11 11.5H15M11 16H14" stroke="${book}" stroke-width="1.7" stroke-linecap="round" stroke-opacity="0.65" />
    <path d="M21.5 11.5C24 14 24 18 21.5 20.5" stroke="${accent}" stroke-width="2.2" stroke-linecap="round" />
    <path d="M25.5 8C29.5 12 29.5 20 25.5 24" stroke="${accent}" stroke-width="2.2" stroke-linecap="round" />
  </g>
</svg>
`;
}

async function main() {
  const rl = readline.createInterface({ input, output });

  try {
    const formatRaw = await rl.question("Output format (png(p)/ico(i)/apple(a)/svg(s)) [png]: ");
    const format = resolveFormat(formatRaw);

    const colorRaw = await rl.question(
      "Logo style (brand-dark(bd)/brand-light(bl)/white(w)/black(b)) [brand-dark]: ",
    );
    const presetKey = resolveColorPreset(colorRaw);
    const palette = COLOR_PRESETS[presetKey];

    let wantBackground = false;
    let bgShape = "circle";
    let scale = 1.0;

    if (format === "apple") {
      wantBackground = true;
      bgShape = "square";
      scale = 0.8;
      console.log(
        "-> Apple format selected: automatically applying a square background with 0.8 scale.",
      );
    } else {
      const wantBgRaw = await rl.question("Do you want a background? (y/n) [n]: ");
      const normalizedBg = wantBgRaw.trim().toLowerCase();
      wantBackground = normalizedBg === "y" || normalizedBg === "yes";

      if (wantBackground) {
        const shapeRaw = await rl.question("Background shape (circle(c)/square(s)) [circle]: ");
        const normalizedShape = shapeRaw.trim().toLowerCase();
        bgShape = normalizedShape === "square" || normalizedShape === "s" ? "square" : "circle";

        const scaleRaw = await rl.question("Scale of logo inside background (0.1 to 1.0) [0.8]: ");
        const parsedScale = Number.parseFloat(scaleRaw.trim());
        scale =
          Number.isFinite(parsedScale) && parsedScale >= 0.1 && parsedScale <= 1.0
            ? parsedScale
            : 0.8;
      }
    }

    let size = 768;
    if (format === "png" || format === "svg") {
      const defaultSize = format === "svg" ? 512 : 768;
      const sizeRaw = await rl.question(`Size in pixels (e.g. ${defaultSize}) [${defaultSize}]: `);
      const parsedSize = Number.parseInt(sizeRaw.trim(), 10);
      size = Number.isFinite(parsedSize) && parsedSize > 0 ? parsedSize : defaultSize;
    }

    const svgOptions = {
      ...palette,
      wantBackground,
      bgShape,
      scale,
    };

    const filenameParts = ["kathavaani-logo", presetKey];
    if (wantBackground) {
      filenameParts.push(`${bgShape}-bg`);
    }

    if (format === "apple") {
      const filename = "apple-icon.png";
      const appleSize = 180;
      const svgBuffer = Buffer.from(makeKathavaaniSvg(appleSize, svgOptions));
      const pngBuffer = await sharp(svgBuffer).resize(appleSize, appleSize).png().toBuffer();
      saveGeneratedFile(filename, pngBuffer);
    } else if (format === "svg") {
      filenameParts.push(`${size}x${size}`);
      const filename = `${filenameParts.join("-")}.svg`;
      saveGeneratedFile(filename, makeKathavaaniSvg(size, svgOptions), "utf8");
    } else if (format === "png") {
      filenameParts.push(`${size}x${size}`);
      const filename = `${filenameParts.join("-")}.png`;
      const svgBuffer = Buffer.from(makeKathavaaniSvg(size, svgOptions));
      const pngBuffer = await sharp(svgBuffer).resize(size, size).png().toBuffer();
      saveGeneratedFile(filename, pngBuffer);
    } else {
      const filename = `${filenameParts.join("-")}.ico`;
      const sizes = [16, 32, 48, 256];
      const pngBuffers = await Promise.all(
        sizes.map((s) =>
          sharp(Buffer.from(makeKathavaaniSvg(s, svgOptions)))
            .resize(s, s)
            .png()
            .toBuffer(),
        ),
      );
      const ico = encode(pngBuffers);
      saveGeneratedFile(filename, ico);
    }
  } finally {
    rl.close();
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
