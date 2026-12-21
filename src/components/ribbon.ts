import { RAD, type Pt } from "./flight";
import { clamp } from "./scene";

/**
 * Draws the rollercoaster ribbon on one canvas, projecting it by hand with the same
 * camera as the CSS 3D world that holds the chapter slabs. About 120 overlapping
 * 3D layers made the browser re-sort and re-composite geometry on every scroll
 * frame; one 2D canvas does the same job in a couple of milliseconds.
 */
export const PERSPECTIVE = 1200;
export const HALF_WIDTH = 500;

export type Cam = { x: number; y: number; z: number; yaw: number; look: number; roll: number };
type V = { x: number; y: number; z: number };

/** Edge points of every sample: where the left and right rails are in the world. */
export type Ribbon = { l: V[]; r: V[]; c: V[]; pitch: number[]; s: number[] };

export function buildRibbon(track: Pt[]): Ribbon {
  const l: V[] = [];
  const r: V[] = [];
  const c: V[] = [];
  for (const p of track) {
    // The track's own right-hand direction: (1,0,0) turned by bank, pitch, then heading.
    const b = p.bank * RAD;
    const a = p.pitch * RAD;
    const h = -p.yaw * RAD;
    let x = Math.cos(b);
    let y = Math.sin(b);
    let z = 0;
    const y2 = y * Math.cos(a) - z * Math.sin(a);
    const z2 = y * Math.sin(a) + z * Math.cos(a);
    y = y2;
    z = z2;
    const x3 = x * Math.cos(h) + z * Math.sin(h);
    const z3 = -x * Math.sin(h) + z * Math.cos(h);
    x = x3;
    z = z3;
    l.push({ x: p.x - x * HALF_WIDTH, y: p.y - y * HALF_WIDTH, z: p.z - z * HALF_WIDTH });
    r.push({ x: p.x + x * HALF_WIDTH, y: p.y + y * HALF_WIDTH, z: p.z + z * HALF_WIDTH });
    c.push({ x: p.x, y: p.y, z: p.z });
  }
  return { l, r, c, pitch: track.map((p) => p.pitch), s: track.map((p) => p.s) };
}

/** World point to camera space: the same chain as the CSS transform on the 3D world. */
function toCamera(v: V, cam: Cam, k: number, out: V) {
  const tx = v.x - cam.x;
  const ty = v.y - cam.y;
  const tz = v.z - cam.z;
  const cy = Math.cos(cam.yaw * RAD);
  const sy = Math.sin(cam.yaw * RAD);
  const x1 = tx * cy + tz * sy;
  const z1 = -tx * sy + tz * cy;
  const cx = Math.cos(-cam.look * RAD);
  const sx = Math.sin(-cam.look * RAD);
  const y2 = ty * cx - z1 * sx;
  const z2 = ty * sx + z1 * cx;
  const cz = Math.cos(cam.roll * RAD);
  const sz = Math.sin(cam.roll * RAD);
  out.x = (x1 * cz - y2 * sz) * k;
  out.y = (x1 * sz + y2 * cz) * k;
  out.z = z2 * k;
  return out;
}

const NEAR = PERSPECTIVE - 60;

/** Clips a polygon against the near plane, so nothing behind the viewer is drawn. */
function clipNear(poly: V[]) {
  const out: V[] = [];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % poly.length];
    const ain = a.z < NEAR;
    const bin = b.z < NEAR;
    if (ain) out.push(a);
    if (ain !== bin) {
      const t = (NEAR - a.z) / (b.z - a.z);
      out.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, z: NEAR });
    }
  }
  return out;
}

const sx = (v: V, W: number) => W / 2 + (v.x * PERSPECTIVE) / (PERSPECTIVE - v.z);
const sy = (v: V, H: number) => H / 2 + (v.y * PERSPECTIVE) / (PERSPECTIVE - v.z);

function path(ctx: CanvasRenderingContext2D, poly: V[], W: number, H: number) {
  ctx.beginPath();
  poly.forEach((v, i) => (i ? ctx.lineTo(sx(v, W), sy(v, H)) : ctx.moveTo(sx(v, W), sy(v, H))));
  ctx.closePath();
}

type Quad = { i: number; depth: number };

export function drawRibbon(
  ctx: CanvasRenderingContext2D,
  ribbon: Ribbon,
  cam: Cam,
  k: number,
  W: number,
  H: number,
  accent: string,
  ink: string,
  floor: { cx: number; cz: number; y: number },
) {
  ctx.clearRect(0, 0, W, H);
  const n = ribbon.c.length;
  const tl: V[] = [];
  const tr: V[] = [];
  const tc: V[] = [];
  for (let i = 0; i < n; i++) {
    tl.push(toCamera(ribbon.l[i], cam, k, { x: 0, y: 0, z: 0 }));
    tr.push(toCamera(ribbon.r[i], cam, k, { x: 0, y: 0, z: 0 }));
    tc.push(toCamera(ribbon.c[i], cam, k, { x: 0, y: 0, z: 0 }));
  }

  // Grid just under the floor of the track, for depth as the ride comes down.
  ctx.strokeStyle = ink;
  ctx.lineWidth = 1;
  ctx.globalAlpha = 0.12;
  const span = 4800;
  const step = 480;
  const a: V = { x: 0, y: 0, z: 0 };
  const b: V = { x: 0, y: 0, z: 0 };
  ctx.beginPath();
  for (let g = -span; g <= span; g += step) {
    for (const horizontal of [true, false]) {
      toCamera(
        { x: floor.cx + (horizontal ? -span : g), y: floor.y, z: floor.cz + (horizontal ? g : -span) },
        cam,
        k,
        a,
      );
      toCamera(
        { x: floor.cx + (horizontal ? span : g), y: floor.y, z: floor.cz + (horizontal ? g : span) },
        cam,
        k,
        b,
      );
      // Walk the line in short pieces so the near plane can cut it cleanly.
      const pieces = 12;
      for (let q = 0; q < pieces; q++) {
        const t0 = q / pieces;
        const t1 = (q + 1) / pieces;
        const p0 = { x: a.x + (b.x - a.x) * t0, y: a.y + (b.y - a.y) * t0, z: a.z + (b.z - a.z) * t0 };
        const p1 = { x: a.x + (b.x - a.x) * t1, y: a.y + (b.y - a.y) * t1, z: a.z + (b.z - a.z) * t1 };
        if (p0.z >= NEAR || p1.z >= NEAR) continue;
        ctx.moveTo(sx(p0, W), sy(p0, H));
        ctx.lineTo(sx(p1, W), sy(p1, H));
      }
    }
  }
  ctx.stroke();

  // The ribbon, far slices first.
  const quads: Quad[] = [];
  for (let i = 0; i < n - 1; i++) quads.push({ i, depth: (tc[i].z + tc[i + 1].z) / 2 });
  quads.sort((p, q) => p.depth - q.depth);
  ctx.lineJoin = "round";
  for (const { i, depth } of quads) {
    const poly = clipNear([tl[i], tr[i], tr[i + 1], tl[i + 1]]);
    if (poly.length < 3) continue;
    // Fog toward the distance, light toward the slopes that face the camera.
    const fog = clamp(1 - (-depth * 0.0004 - 0.5) * 0.9, 0.12, 1);
    const lit = clamp(0.62 + ribbon.pitch[i] / 140, 0.4, 0.95);
    const col = `rgb(${Math.round(100 * lit)},${Math.round(28 * lit)},${Math.round(21 * lit)})`;
    ctx.globalAlpha = fog;
    ctx.fillStyle = col;
    ctx.strokeStyle = col;
    path(ctx, poly, W, H);
    ctx.fill();
    ctx.stroke(); // hides the hairline seams between slices
    // A cross-tie on each slice.
    if (i % 2 === 0) {
      ctx.globalAlpha = fog * 0.32;
      ctx.strokeStyle = accent;
      ctx.beginPath();
      ctx.moveTo(sx(tl[i], W), sy(tl[i], H));
      ctx.lineTo(sx(tr[i], W), sy(tr[i], H));
      ctx.stroke();
    }
  }

  // Rails, with a soft glow made from one wide faint stroke.
  const rail = (pts: V[], width: number, alpha: number) => {
    ctx.lineWidth = width;
    ctx.globalAlpha = alpha;
    ctx.beginPath();
    let pen = false;
    for (const v of pts) {
      if (v.z >= NEAR) {
        pen = false;
        continue;
      }
      if (pen) ctx.lineTo(sx(v, W), sy(v, H));
      else ctx.moveTo(sx(v, W), sy(v, H));
      pen = true;
    }
    ctx.stroke();
  };
  ctx.strokeStyle = accent;
  ctx.lineCap = "round";
  for (const pts of [tl, tr]) {
    rail(pts, 12, 0.1);
    rail(pts, 2.2, 0.9);
  }

  // Distance marks beside the left rail, like a ruler.
  ctx.fillStyle = ink;
  ctx.textBaseline = "middle";
  for (let i = 0; i < n; i += 6) {
    const v = tl[i];
    if (v.z >= NEAR - 200) continue;
    const scale = PERSPECTIVE / (PERSPECTIVE - v.z);
    const size = clamp(26 * scale, 7, 22);
    ctx.globalAlpha = clamp(scale * 0.7, 0, 0.55);
    ctx.font = `${size}px ui-monospace, "SF Mono", Menlo, Consolas, monospace`;
    ctx.textAlign = "right";
    ctx.fillText(String(Math.round(ribbon.s[i] / 10) * 10).padStart(4, "0"), sx(v, W) - 14 * scale, sy(v, H));
  }
  ctx.globalAlpha = 1;
}
