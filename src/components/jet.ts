/**
 * A fighter jet, seen from above and nose-left, drawn only in characters and
 * dots. The shape is a handful of polygons rasterised to a character grid
 * (so it is the same jet at any size), pre-rendered once to a sprite, and
 * flown across the screen by `jetX`.
 */
import { clamp, lerp } from "./scene";

type Pt = [number, number];
const mirror = (pts: Pt[]): Pt[] => pts.map(([x, y]) => [x, 1 - y]);

const FUSELAGE: Pt[] = [
  [0, 0.5], [0.06, 0.465], [0.2, 0.445], [0.4, 0.435], [0.7, 0.435], [0.9, 0.44],
  [1, 0.455], [1, 0.545], [0.9, 0.56], [0.7, 0.565], [0.4, 0.565], [0.2, 0.555], [0.06, 0.535],
];
const WING: Pt[] = [[0.4, 0.44], [0.66, 0.16], [0.7, 0.16], [0.76, 0.44]];
const TAIL: Pt[] = [[0.84, 0.44], [0.92, 0.3], [0.96, 0.3], [0.98, 0.44]];

function inside(poly: Pt[], x: number, y: number) {
  let hit = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i];
    const [xj, yj] = poly[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) hit = !hit;
  }
  return hit;
}

export const CELL_ASPECT = 1.9; // a character is about this much taller than wide
export const HEIGHT_RATIO = 0.72; // jet height / jet length

const NONE = 0, BODY = 1, WINGS = 2, CANOPY = 3, BURN = 4, SPINE = 5;

/** What part of the jet is at (nx, ny), in jet space: nose at x=0, tail at x=1. */
function classify(nx: number, ny: number) {
  if (((nx - 0.2) / 0.075) ** 2 + ((ny - 0.5) / 0.04) ** 2 < 1) return CANOPY;
  if (inside(FUSELAGE, nx, ny)) {
    if (nx > 0.95) return BURN;
    return Math.abs(ny - 0.5) < 0.03 ? SPINE : BODY;
  }
  if (inside(WING, nx, ny) || inside(mirror(WING), nx, ny)) return WINGS;
  if (inside(TAIL, nx, ny) || inside(mirror(TAIL), nx, ny)) return WINGS;
  return NONE;
}

function charFor(code: number, edge: boolean) {
  if (code === CANOPY) return "O";
  if (code === BURN) return "*";
  if (code === SPINE) return "=";
  if (code === BODY) return edge ? "+" : "#";
  return edge ? ":" : ".";
}

export type JetCell = { c: number; r: number; ch: string };

/** The jet on an upright grid. Used to check the shape; flight redraws it at any angle. */
export function buildJet(cols = 64) {
  const rows = Math.round((cols * HEIGHT_RATIO) / CELL_ASPECT);
  const code = (r: number, c: number) =>
    r < 0 || c < 0 || r >= rows || c >= cols ? NONE : classify((c + 0.5) / cols, (r + 0.5) / rows);
  const cells: JetCell[] = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const k = code(r, c);
      if (!k) continue;
      const edge = !code(r - 1, c) || !code(r + 1, c) || !code(r, c - 1) || !code(r, c + 1);
      cells.push({ c, r, ch: charFor(k, edge) });
    }
  }
  return { cells, cols, rows };
}

/** Logarithmic flight: fast off the mark, then easing down. 0 to 1 in, 0 to 1 out. */
export const LOG_K = 40;
export const easeLog = (q: number) => Math.log(1 + LOG_K * clamp(q)) / Math.log(1 + LOG_K);

// The sortie: in from the bottom-right corner, left along the bottom, a loop up the
// left side, then back across the top and out to the right. Coordinates are fractions of the screen.
const ROUTE: Pt[] = [
  [1.1, 1.02], [0.82, 0.9], [0.55, 0.8], [0.3, 0.7], [0.14, 0.56],
  [0.12, 0.4], [0.24, 0.26], [0.46, 0.2], [0.72, 0.2], [1.14, 0.18],
];

export type Route = { at: (s: number) => { x: number; y: number; a: number } };

/** A smooth curve through ROUTE, measured in pixels and parameterised by distance flown. */
export function makeRoute(W: number, H: number): Route {
  const P = [ROUTE[0], ...ROUTE, ROUTE[ROUTE.length - 1]];
  const xs: number[] = [];
  const ys: number[] = [];
  for (let i = 1; i < P.length - 2; i++) {
    for (let k = 0; k < 24; k++) {
      const t = k / 24;
      const f = (a: number, b: number, c: number, d: number) =>
        0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (-a + 3 * b - 3 * c + d) * t * t * t);
      xs.push(f(P[i - 1][0], P[i][0], P[i + 1][0], P[i + 2][0]) * W);
      ys.push(f(P[i - 1][1], P[i][1], P[i + 1][1], P[i + 2][1]) * H);
    }
  }
  xs.push(ROUTE[ROUTE.length - 1][0] * W);
  ys.push(ROUTE[ROUTE.length - 1][1] * H);
  const cum = [0];
  for (let i = 1; i < xs.length; i++) cum.push(cum[i - 1] + Math.hypot(xs[i] - xs[i - 1], ys[i] - ys[i - 1]));
  const total = cum[cum.length - 1];
  return {
    at(s) {
      const d = clamp(s) * total;
      let i = 1;
      while (i < cum.length - 1 && cum[i] < d) i++;
      const f = (d - cum[i - 1]) / Math.max(cum[i] - cum[i - 1], 1e-6);
      return {
        x: lerp(xs[i - 1], xs[i], f),
        y: lerp(ys[i - 1], ys[i], f),
        a: Math.atan2(ys[i] - ys[i - 1], xs[i] - xs[i - 1]),
      };
    },
  };
}

/**
 * Draws the jet as characters on a screen-aligned grid. The grid never turns:
 * each cell asks "is the jet here?" after rotating into the jet's frame, so
 * the letters stay upright however the jet banks.
 */
export function drawJet(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  heading: number,
  length: number,
  ink: string,
  accent: string,
) {
  const cols = Math.min(Math.max(Math.round(length / 7), 24), 64);
  const cw = length / cols;
  const ch = cw * CELL_ASPECT;
  const half = length * 0.62;
  const nc = Math.ceil((2 * half) / cw);
  const nr = Math.ceil((2 * half) / ch);
  const cos = Math.cos(heading);
  const sin = Math.sin(heading);
  const code = new Uint8Array(nr * nc);
  for (let r = 0; r < nr; r++) {
    for (let c = 0; c < nc; c++) {
      const px = (c + 0.5) * cw - half;
      const py = (r + 0.5) * ch - half;
      // The nose points along the heading, so jet-space x runs against it.
      const u = -(px * cos + py * sin);
      const v = -px * sin + py * cos;
      code[r * nc + c] = classify(u / length + 0.5, v / (length * HEIGHT_RATIO) + 0.5);
    }
  }
  const at = (r: number, c: number) => (r < 0 || c < 0 || r >= nr || c >= nc ? 0 : code[r * nc + c]);
  ctx.font = `500 ${ch * 0.95}px ui-monospace, "SF Mono", Menlo, Consolas, monospace`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  for (let r = 0; r < nr; r++) {
    for (let c = 0; c < nc; c++) {
      const k = code[r * nc + c];
      if (!k) continue;
      const edge = !at(r - 1, c) || !at(r + 1, c) || !at(r, c - 1) || !at(r, c + 1);
      const chr = charFor(k, edge);
      ctx.globalAlpha = chr === "." ? 0.55 : chr === ":" ? 0.75 : 1;
      ctx.fillStyle = k === BURN ? accent : ink;
      ctx.fillText(chr, cx - half + (c + 0.5) * cw, cy - half + (r + 0.5) * ch);
    }
  }
  ctx.globalAlpha = 1;
}

/**
 * A vortex of dots behind the jet: three logarithmic arms that wind out from the
 * middle of its loop and turn as you scroll. `emit` gets each dot's place, size and
 * strength (0 to 1); it is a callback so drawing and testing share one source.
 */
export const SPIRAL_ARMS = 3;
const SPIRAL_TIGHTNESS = 0.2; // growth of the radius per radian
export function spiral(
  W: number,
  H: number,
  q: number,
  emit: (x: number, y: number, size: number, strength: number, arm: number, index: number) => void,
) {
  const cx = W * 0.3;
  const cy = H * 0.47;
  const reach = Math.max(W, H) * 0.8;
  const grow = 1 - Math.pow(1 - clamp(q * 3), 3); // unwinds outward over the first part of the flight
  const fade = 1 - clamp((q - 0.82) / 0.18); // and lets go as the jet leaves
  const limit = reach * grow;
  const turn = q * Math.PI * 2.4; // the whole vortex slowly turns with the scroll
  const spacing = Math.max(11, Math.min(W, H) * 0.022);
  for (let arm = 0; arm < SPIRAL_ARMS; arm++) {
    const base = turn + (arm * Math.PI * 2) / SPIRAL_ARMS;
    let theta = 0;
    let index = 0;
    for (let r = 8; r < limit; index++) {
      const x = cx + Math.cos(base + theta) * r;
      const y = cy + Math.sin(base + theta) * r * 0.82; // a little flattened, like a disc seen at an angle
      const strength = (1 - r / reach) * fade;
      if (strength > 0.02 && x > -20 && x < W + 20 && y > -20 && y < H + 20) emit(x, y, 1 + (r / reach) * 1.6, strength, arm, index);
      const step = spacing / (r * Math.sqrt(1 + SPIRAL_TIGHTNESS ** 2));
      theta += step;
      r = 8 * Math.exp(SPIRAL_TIGHTNESS * theta);
    }
  }
}

export function drawSortie(
  ctx: CanvasRenderingContext2D,
  route: Route,
  W: number,
  H: number,
  q: number,
  ink: string,
  accent: string,
) {
  ctx.clearRect(0, 0, W, H);
  // The vortex first, so the jet and its trail fly over it. Faint, so the sentence stays readable.
  spiral(W, H, q, (x, y, size, strength, arm, index) => {
    const lit = index % 9 === 0 && arm === 0;
    ctx.globalAlpha = Math.min(0.42, strength * 0.5) * (lit ? 1.6 : 1);
    ctx.fillStyle = lit ? accent : ink;
    ctx.beginPath();
    ctx.arc(x, y, size, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.globalAlpha = 1;
  const length = Math.min(W < 600 ? W * 0.5 : W * 0.3, 440);
  const s = easeLog(q);
  const pos = route.at(s);

  // Exhaust: dots left along the path where the jet was a moment ago, so a faster jet leaves a longer trail.
  if (q > 0 && q < 1) {
    ctx.fillStyle = ink;
    for (let k = 1; k <= 42; k++) {
      const p = route.at(easeLog(q - k * 0.005));
      const nx = -Math.sin(p.a);
      const ny = Math.cos(p.a);
      const back = length * 0.5;
      const tx = p.x - Math.cos(p.a) * back;
      const ty = p.y - Math.sin(p.a) * back;
      const wob = Math.sin(k * 1.7 + q * 20) * (1 + k * 0.1);
      for (const off of [-0.045, 0.045]) {
        ctx.globalAlpha = (1 - k / 42) * 0.7;
        ctx.beginPath();
        ctx.arc(tx + nx * (off * length * HEIGHT_RATIO + wob), ty + ny * (off * length * HEIGHT_RATIO + wob), 1.3 + (1 - k / 42) * 0.9, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  ctx.globalAlpha = 1;
  drawJet(ctx, pos.x, pos.y, pos.a, length, ink, accent);
}
