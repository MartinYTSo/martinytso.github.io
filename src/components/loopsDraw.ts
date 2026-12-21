/**
 * Closed loops with a travelling light, adapted from the "Introducing Loops"
 * motion spec: a near-black stage, dim tracks, tick marks, a bright moving
 * light, labels that wake only as the light passes their node, and a camera
 * that starts on one node, pulls back to the whole system and tilts away.
 */
import { clamp, lerp } from "./scene";

export type LoopNode = { ring: number; angle: number; name: string };
export type LoopColors = { ink: string; accent: string };
export type LoopFrame = {
  width: number;
  height: number;
  tilt: number; // radians, 0 is face-on
  pull: number; // 0 close-up on the first node, 1 whole system
  contract: number; // 0 to 1, the rings gather into the centre
  time: number;
  colors: LoopColors;
  still: boolean;
  /** Pointer in canvas px. The orbit nearest it lights up. */
  pointer?: { x: number; y: number } | null;
  /** Whether a project may be picked from the orbit under the pointer. */
  pick?: boolean;
};
/** The project under the pointer, with its place on the canvas in px. */
export type LoopHit = { node: number; x: number; y: number };

export const RINGS = [190, 310, 430];
// ring, angle in degrees (0 is right, 90 is toward the viewer)
const PLACES: [number, number][] = [
  [0, -90],
  [0, 30],
  [0, 150],
  [1, -35],
  [1, 150],
  [2, -155],
  [2, 30],
];
const SPEED = [0.55, -0.38, 0.27];
const OFFSET = [0.4, 2.2, 4.1];
const TAU = Math.PI * 2;
const mod = (n: number, m: number) => ((n % m) + m) % m;

export function buildLoops(names: string[]): LoopNode[] {
  return names.slice(0, PLACES.length).map((name, i) => ({
    ring: PLACES[i][0],
    angle: (PLACES[i][1] * Math.PI) / 180,
    name,
  }));
}

export function drawLoops(ctx: CanvasRenderingContext2D, nodes: LoopNode[], f: LoopFrame): LoopHit | null {
  const { width: W, height: H, tilt, pull, contract, colors } = f;
  ctx.clearRect(0, 0, W, H);
  if (contract >= 1 || W === 0) return null;

  const cosT = Math.cos(tilt);
  const sinT = Math.sin(tilt);
  const D = 1500;
  const proj = (x: number, y: number): [number, number] => {
    const s = D / (D - y * sinT);
    return [x * s, y * cosT * s];
  };

  const outer = RINGS[2];
  const narrow = W < 600;
  const base = Math.min(
    (W * (narrow ? 0.98 : 0.96)) / (outer * 2 * (narrow ? 1.12 : 1.3)),
    (H * 0.9) / (outer * 2 * Math.max(cosT, 0.35) + 80),
  );
  const K = base * lerp(2.4, 1, pull);
  const first = nodes[0];
  const [px, py] = first
    ? proj(Math.cos(first.angle) * RINGS[first.ring], Math.sin(first.angle) * RINGS[first.ring])
    : [0, 0];
  const fx = lerp(px, 0, pull);
  const fy = lerp(py, 0, pull);
  const m = 1 - 0.94 * contract;
  const fade = 1 - clamp(contract * 1.15);
  const run = f.still ? 0 : f.time;
  const light = RINGS.map((_, i) => OFFSET[i] + SPEED[i] * run);

  const toScreen = (x: number, y: number): [number, number] => [W / 2 + (x - fx) * K, H / 2 + (y - fy) * K];
  const angDiff = (a: number, b: number) => Math.abs(mod(a - b + Math.PI, TAU) - Math.PI);

  // Which orbit the pointer is on or near, and where along it.
  const lit = RINGS.map(() => ({ g: 0, a: 0, d: 1e9 }));
  const ptr = f.pointer;
  if (ptr && fade > 0.5) {
    RINGS.forEach((R0, ring) => {
      const R = R0 * m;
      for (let i = 0; i < 180; i++) {
        const a = (i / 180) * TAU;
        const [wx, wy] = proj(Math.cos(a) * R, Math.sin(a) * R);
        const [sx, sy] = toScreen(wx, wy);
        const d = Math.hypot(sx - ptr.x, sy - ptr.y);
        if (d < lit[ring].d) lit[ring] = { g: 0, a, d };
      }
      lit[ring].g = clamp(1 - lit[ring].d / 130) ** 1.6;
    });
  }
  let hit: LoopHit | null = null;
  if (ptr && f.pick) {
    const ring = lit.reduce((best, l, i) => (l.d < lit[best].d ? i : best), 0);
    if (lit[ring].d < 34) {
      let bi = -1;
      let bd = 1e9;
      nodes.forEach((n, i) => {
        if (n.ring !== ring) return;
        const d = angDiff(n.angle, lit[ring].a);
        if (d < bd) {
          bd = d;
          bi = i;
        }
      });
      if (bi >= 0) {
        const n = nodes[bi];
        const R = RINGS[n.ring] * m;
        const [wx, wy] = proj(Math.cos(n.angle) * R, Math.sin(n.angle) * R);
        const [x, y] = toScreen(wx, wy);
        hit = { node: bi, x, y };
      }
    }
  }

  ctx.save();
  ctx.translate(W / 2, H / 2);
  ctx.scale(K, K);
  ctx.translate(-fx, -fy);
  ctx.lineCap = "round";
  ctx.strokeStyle = colors.ink;
  ctx.fillStyle = colors.ink;

  RINGS.forEach((R0, ring) => {
    const R = R0 * m;
    const dir = Math.sign(SPEED[ring]);
    const la = light[ring];
    const L = lit[ring];

    // The track.
    ctx.globalAlpha = 0.24 * fade;
    ctx.lineWidth = 1.2 / K;
    ctx.beginPath();
    for (let i = 0; i <= 160; i++) {
      const a = (i / 160) * TAU;
      const [x, y] = proj(Math.cos(a) * R, Math.sin(a) * R);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    // Pointer light: the track brightens around the cursor and a soft glow sits on it.
    if (L.g > 0.02) {
      ctx.lineWidth = 2 / K;
      let [qx, qy] = proj(Math.cos(L.a - 1.1) * R, Math.sin(L.a - 1.1) * R);
      for (let k = 1; k <= 44; k++) {
        const t = -1.1 + (k / 44) * 2.2;
        const [x, y] = proj(Math.cos(L.a + t) * R, Math.sin(L.a + t) * R);
        ctx.globalAlpha = 0.9 * L.g * Math.exp(-(t * t) / 0.32) * fade;
        ctx.beginPath();
        ctx.moveTo(qx, qy);
        ctx.lineTo(x, y);
        ctx.stroke();
        qx = x;
        qy = y;
      }
      const [gx, gy] = proj(Math.cos(L.a) * R, Math.sin(L.a) * R);
      const gr = ctx.createRadialGradient(gx, gy, 0, gx, gy, 70 / K);
      gr.addColorStop(0, "rgba(255,255,255,0.32)");
      gr.addColorStop(1, "rgba(255,255,255,0)");
      ctx.globalAlpha = L.g * fade;
      ctx.fillStyle = gr;
      ctx.beginPath();
      ctx.arc(gx, gy, 70 / K, 0, TAU);
      ctx.fill();
      ctx.fillStyle = colors.ink;
    }

    // Tick marks, brighter near the light.
    ctx.lineWidth = 1 / K;
    for (let i = 0; i < 120; i++) {
      const a = (i / 120) * TAU;
      const near = Math.max(
        Math.exp(-angDiff(a, la) * 2.6),
        L.g * Math.exp(-(angDiff(a, L.a) ** 2) / 0.2),
      );
      const len = i % 5 === 0 ? 16 : 8;
      const [x1, y1] = proj(Math.cos(a) * R, Math.sin(a) * R);
      const [x2, y2] = proj(Math.cos(a) * (R + len), Math.sin(a) * (R + len));
      ctx.globalAlpha = (0.1 + 0.55 * near) * fade;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    }

    // Trail behind the light.
    ctx.lineWidth = 1.8 / K;
    let [tx, ty] = proj(Math.cos(la) * R, Math.sin(la) * R);
    for (let k = 1; k <= 28; k++) {
      const a = la - dir * k * 0.026;
      const [x, y] = proj(Math.cos(a) * R, Math.sin(a) * R);
      ctx.globalAlpha = (1 - k / 28) * 0.85 * fade;
      ctx.beginPath();
      ctx.moveTo(tx, ty);
      ctx.lineTo(x, y);
      ctx.stroke();
      tx = x;
      ty = y;
    }

    // The light itself: a point with a soft glow, nothing else glows.
    const [lx, ly] = proj(Math.cos(la) * R, Math.sin(la) * R);
    const g = ctx.createRadialGradient(lx, ly, 0, lx, ly, (narrow ? 16 : 26) / K);
    g.addColorStop(0, "rgba(255,255,255,0.5)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    ctx.globalAlpha = fade;
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(lx, ly, (narrow ? 16 : 26) / K, 0, TAU);
    ctx.fill();
    ctx.fillStyle = "#fff";
    ctx.beginPath();
    ctx.arc(lx, ly, 3 / K, 0, TAU);
    ctx.fill();
    ctx.fillStyle = colors.ink;
  });

  // Nodes and their labels. A label wakes as the light passes and then fades.
  const mono = 'ui-monospace, "SF Mono", Menlo, Consolas, monospace';
  ctx.font = `500 ${(narrow ? 9.5 : 11) / K}px ${mono}`;
  ctx.textBaseline = "middle";
  const spaced = ctx as CanvasRenderingContext2D & { letterSpacing?: string };
  spaced.letterSpacing = `${1.1 / K}px`;
  for (const [ni, n] of nodes.entries()) {
    const R = RINGS[n.ring] * m;
    const [x, y] = proj(Math.cos(n.angle) * R, Math.sin(n.angle) * R);
    const dir = Math.sign(SPEED[n.ring]);
    const delta = mod(dir * (light[n.ring] - n.angle), TAU);
    const act = hit?.node === ni ? 1 : f.still ? 0.65 : Math.exp(-delta * 1.1);
    const back = Math.sin(n.angle) < -0.2 ? 0.75 : 1;
    const s = 5 / K;

    if (act > 0.12) {
      const g = ctx.createRadialGradient(x, y, 0, x, y, 22 / K);
      g.addColorStop(0, `${colors.accent}88`);
      g.addColorStop(1, `${colors.accent}00`);
      ctx.globalAlpha = act * fade;
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, 22 / K, 0, TAU);
      ctx.fill();
    }
    ctx.globalAlpha = lerp(0.55, 1, act) * fade;
    ctx.fillStyle = act > 0.45 ? colors.accent : colors.ink;
    ctx.fillRect(x - s / 2, y - s / 2, s, s);

    const right = Math.cos(n.angle) >= 0;
    const text = n.name.toUpperCase();
    ctx.globalAlpha = lerp(0.3, 1, act) * back * fade;
    ctx.fillStyle = colors.ink;
    if (narrow) {
      // On a phone the labels sit above their nodes, kept inside the screen.
      const mw = ctx.measureText(text).width;
      const lo = fx - W / (2 * K) + mw / 2 + 6 / K;
      const hi = fx + W / (2 * K) - mw / 2 - 6 / K;
      ctx.textAlign = "center";
      ctx.fillText(text, clamp(x, lo, Math.max(lo, hi)), y - 13 / K);
    } else {
      ctx.textAlign = right ? "left" : "right";
      ctx.fillText(text, x + (right ? 1 : -1) * (11 / K), y);
    }
  }
  spaced.letterSpacing = "0px";
  ctx.restore();
  ctx.globalAlpha = 1;
  return hit;
}
