import { writeFileSync } from "fs";
import { join, dirname } from "path";
import { fileURLToPath } from "url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const publicDir = join(__dirname, "..", "public");

const TWEAKS = {
  strandWidth: 19,
  frameWidth: 9,
  weave: "alternating",
  frame: "octagon",
  cornerRadius: 4,
};

function buildKnotPaths(opts = {}) {
  const W = opts.strandWidth ?? TWEAKS.strandWidth;
  const FW = opts.frameWidth ?? TWEAKS.frameWidth;
  const weaveMode = opts.weave ?? TWEAKS.weave;
  const frameMode = opts.frame ?? TWEAKS.frame;
  const cornerR = opts.cornerRadius ?? TWEAKS.cornerRadius;

  const oct = [
    [160, 60],
    [240, 60],
    [340, 160],
    [340, 240],
    [240, 340],
    [160, 340],
    [60, 240],
    [60, 160],
  ];

  const N = 4;
  const PULL = 4 + FW / 2;
  const SQRT2 = Math.SQRT2;
  const dSlash = [1 / SQRT2, -1 / SQRT2];
  const dBack = [1 / SQRT2, 1 / SQRT2];

  const slashStrands = [];
  const backStrands = [];

  for (let i = 0; i < N; i++) {
    const s = [147.5 - 25 * i, 327.5 - 25 * i];
    const e = [327.5 - 25 * i, 147.5 - 25 * i];
    slashStrands.push({
      start: [s[0] + dSlash[0] * PULL, s[1] + dSlash[1] * PULL],
      end: [e[0] - dSlash[0] * PULL, e[1] - dSlash[1] * PULL],
      dir: dSlash,
    });
  }
  for (let j = 0; j < N; j++) {
    const s = [72.5 + 25 * j, 147.5 - 25 * j];
    const e = [252.5 + 25 * j, 327.5 - 25 * j];
    backStrands.push({
      start: [s[0] + dBack[0] * PULL, s[1] + dBack[1] * PULL],
      end: [e[0] - dBack[0] * PULL, e[1] - dBack[1] * PULL],
      dir: dBack,
    });
  }

  function isect(i, j) {
    return [200 + 25 * (j - i), 275 - 25 * (i + j)];
  }

  function slashIsOver(i, j) {
    if (weaveMode === "bias-slash") return true;
    if (weaveMode === "bias-back") return false;
    return (i + j) % 2 === 0;
  }

  const GAP_HALF = W;

  function buildStrandPath(strand, underCrossings) {
    const dx = strand.end[0] - strand.start[0];
    const dy = strand.end[1] - strand.start[1];
    const len = Math.hypot(dx, dy);
    const ux = dx / len;
    const uy = dy / len;
    const sorted = underCrossings.slice().sort((a, b) => {
      const ta = (a[0] - strand.start[0]) * ux + (a[1] - strand.start[1]) * uy;
      const tb = (b[0] - strand.start[0]) * ux + (b[1] - strand.start[1]) * uy;
      return ta - tb;
    });
    let d = "";
    let cur = strand.start;
    for (const pt of sorted) {
      const segEnd = [pt[0] - ux * GAP_HALF, pt[1] - uy * GAP_HALF];
      d += `M${cur[0].toFixed(2)},${cur[1].toFixed(2)} L${segEnd[0].toFixed(2)},${segEnd[1].toFixed(2)} `;
      cur = [pt[0] + ux * GAP_HALF, pt[1] + uy * GAP_HALF];
    }
    d += `M${cur[0].toFixed(2)},${cur[1].toFixed(2)} L${strand.end[0].toFixed(2)},${strand.end[1].toFixed(2)}`;
    return d;
  }

  const underPaths = [];
  const overPaths = [];

  for (let i = 0; i < N; i++) {
    const underCrossings = [];
    let totalUnder = 0;
    for (let j = 0; j < N; j++) {
      if (!slashIsOver(i, j)) {
        underCrossings.push(isect(i, j));
        totalUnder++;
      }
    }
    const d = buildStrandPath(slashStrands[i], underCrossings);
    (totalUnder >= N / 2 ? underPaths : overPaths).push(d);
  }
  for (let j = 0; j < N; j++) {
    const underCrossings = [];
    let totalUnder = 0;
    for (let i = 0; i < N; i++) {
      if (slashIsOver(i, j)) {
        underCrossings.push(isect(i, j));
        totalUnder++;
      }
    }
    const d = buildStrandPath(backStrands[j], underCrossings);
    (totalUnder >= N / 2 ? underPaths : overPaths).push(d);
  }

  let frameEl = "";
  if (frameMode === "octagon") {
    frameEl = `<polygon points="${oct.map((p) => p.join(",")).join(" ")}" fill="none" stroke="currentColor" stroke-width="${FW}" stroke-linejoin="round"/>`;
  } else if (frameMode === "circle") {
    frameEl = `<circle cx="200" cy="200" r="160" fill="none" stroke="currentColor" stroke-width="${FW}"/>`;
  } else if (frameMode === "square") {
    frameEl = `<rect x="60" y="60" width="280" height="280" rx="${cornerR}" fill="none" stroke="currentColor" stroke-width="${FW}" stroke-linejoin="round"/>`;
  }

  return { underPaths, overPaths, frameEl, W };
}

function svgMarkup(stroke = "currentColor") {
  const { underPaths, overPaths, frameEl, W } = buildKnotPaths();
  const pathAttrs = `fill="none" stroke="${stroke}" stroke-width="${W}" stroke-linecap="round"`;
  const under = underPaths.map((d) => `<path d="${d}" ${pathAttrs}/>`).join("\n  ");
  const over = overPaths.map((d) => `<path d="${d}" ${pathAttrs}/>`).join("\n  ");
  const frame = frameEl.replace(/currentColor/g, stroke);
  return `<svg viewBox="0 0 400 400" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <g>${under}</g>
  <g>${over}</g>
  ${frame}
</svg>`;
}

writeFileSync(join(publicDir, "logo.svg"), svgMarkup("currentColor"));
writeFileSync(join(publicDir, "logo-black.svg"), svgMarkup("#111111"));
writeFileSync(join(publicDir, "logo-white.svg"), svgMarkup("#F4F1EA"));

const favicon = `<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg">
  <rect width="64" height="64" rx="14" fill="#111111"/>
  <g transform="translate(32,32) scale(0.14) translate(-200,-200)" fill="none" stroke="#F4F1EA" stroke-width="19" stroke-linecap="round">
    ${buildKnotPaths().underPaths.map((d) => `<path d="${d}"/>`).join("")}
    ${buildKnotPaths().overPaths.map((d) => `<path d="${d}"/>`).join("")}
    <polygon points="160,60 240,60 340,160 340,240 240,340 160,340 60,240 60,160" fill="none" stroke="#F4F1EA" stroke-width="9" stroke-linejoin="round"/>
  </g>
</svg>`;
writeFileSync(join(publicDir, "favicon.svg"), favicon);

console.log("Generated logo assets in public/");
