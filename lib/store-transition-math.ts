export const clamp = (n: number, min = 0, max = 1) =>
  Math.min(max, Math.max(min, n));
export const cubic = (t: number) =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
export const phase = (p: number, start: number, end: number) =>
  clamp((p - start) / (end - start));

export function liquidState(p: number) {
  const transfer = cubic(phase(p, 0.12, 0.8));
  const fill = cubic(phase(p, 0.18, 0.8));
  const settle = phase(p, 0.94, 1);
  const damp =
    (1 - Math.exp(-8 * settle) * (1 + 8 * settle)) / (1 - 9 * Math.exp(-8));
  const wobble =
    p >= 0.8 && p < 0.94
      ? 0.03 *
        Math.sin(phase(p, 0.8, 0.94) * Math.PI * 3) *
        Math.exp(-phase(p, 0.8, 0.94) * 3)
      : 0;
  return {
    source: 1 - transfer,
    destination: fill + wobble,
    wave: p < 0.94 ? 2.2 * Math.sin(Math.PI * phase(p, 0.12, 0.94)) : 0,
    sourceScale: 1 - 0.02 * cubic(phase(p, 0, 0.12)) * (1 - transfer),
    destinationScale: 1 + wobble * (1 - damp),
    sourceY: -2 * (1 - transfer),
    destinationY: -2 * fill,
    stream: Math.sin(Math.PI * phase(p, 0.12, 0.86)),
  };
}

export function wavePath(
  width: number,
  height: number,
  level: number,
  amplitude: number,
  time: number,
  direction: number,
) {
  const baseline = height * (1 - level);
  const points: string[] = [];
  for (let x = 0; x <= width + 6; x += 6) {
    const px = Math.min(width, x);
    const wave =
      Math.sin(px / 17 - time * direction) +
      0.35 * Math.sin(px / 9 + time * 1.4);
    const tilt = amplitude * direction * (px / width - 0.5);
    points.push(
      `${px.toFixed(1)},${(baseline + amplitude * wave + tilt).toFixed(2)}`,
    );
  }
  const surface = `M${points.join(" L")}`;
  return {
    surface,
    fill: `${surface} L${width},${height + 5} L0,${height + 5} Z`,
  };
}

function oklch(hex: string) {
  const rgb = [1, 3, 5]
    .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((v) =>
      v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4),
    );
  const l = Math.cbrt(
    0.4122214708 * rgb[0] + 0.5363325363 * rgb[1] + 0.0514459929 * rgb[2],
  );
  const m = Math.cbrt(
    0.2119034982 * rgb[0] + 0.6806995451 * rgb[1] + 0.1073969566 * rgb[2],
  );
  const s = Math.cbrt(
    0.0883024619 * rgb[0] + 0.2817188376 * rgb[1] + 0.6299787005 * rgb[2],
  );
  const a = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const b = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    Math.hypot(a, b),
    Math.atan2(b, a),
  ];
}
const colors = {
  green: oklch("#40916c"),
  amber: oklch("#f6b335"),
  red: oklch("#d32f2f"),
};
function mix(a: number[], b: number[], t: number) {
  let dh = b[2] - a[2];
  if (dh > Math.PI) dh -= 2 * Math.PI;
  if (dh < -Math.PI) dh += 2 * Math.PI;
  const L = a[0] + (b[0] - a[0]) * t;
  const C = a[1] + (b[1] - a[1]) * t;
  const h = a[2] + dh * t;
  const aa = Math.cos(h) * C,
    bb = Math.sin(h) * C;
  const l = Math.pow(L + 0.3963377774 * aa + 0.2158037573 * bb, 3);
  const m = Math.pow(L - 0.1055613458 * aa - 0.0638541728 * bb, 3);
  const s = Math.pow(L - 0.0894841775 * aa - 1.291485548 * bb, 3);
  const rgb = [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ].map((v) =>
    Math.round(
      clamp(v <= 0.0031308 ? 12.92 * v : 1.055 * Math.pow(v, 1 / 2.4) - 0.055) *
        255,
    ),
  );
  return `rgb(${rgb.join(",")})`;
}
// A perceptual hue path through amber keeps the channel vivid in both directions.
export function liquidColor(from: "green" | "red", t: number) {
  const to = from === "green" ? "red" : "green";
  return t < 0.5
    ? mix(colors[from], colors.amber, t * 2)
    : mix(colors.amber, colors[to], (t - 0.5) * 2);
}

export function cellRandom(seed: number, col: number, row: number) {
  let t =
    (seed ^ Math.imul(col + 1, 73856093) ^ Math.imul(row + 1, 19349663)) +
    0x6d2b79f5;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
export function cellThreshold(
  x: number,
  y: number,
  ox: number,
  oy: number,
  radius: number,
  random: number,
  band: number,
) {
  return (
    (1 - band) * clamp(Math.hypot(x - ox, y - oy) / Math.max(1, radius)) +
    band * random
  );
}
