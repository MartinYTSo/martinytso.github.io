/**
 * A cloud of glass tiles that flows around the cursor like liquid. Pushing the
 * pointer through it sends the tiles swirling away; they stretch along their
 * motion, light up with fringed edges, and settle back to their places.
 * Reference: the "Liquid Recall" scene. It is a separate layer: it reads the
 * pointer only and never touches scroll progress or any timeline.
 */
export type Tile = {
  nx: number; // home, in units of the canvas size from its centre
  ny: number;
  dx: number; // displacement from home, px
  dy: number;
  vx: number;
  vy: number;
  size: number;
  rot: number;
  stretch: number;
  seed: number;
  label: string | null;
};

export type Pointer = { x: number; y: number; vx: number; vy: number; active: boolean };

const LABELS = [
  "News feeds", "Customer calls", "Sales data", "Field reports", "Sensor data", "Public records",
  "Market prices", "Support tickets", "Satellite images", "Social posts", "Emails", "Maps",
  "Weather", "Location data", "Surveys", "Spreadsheets",
];

function rng(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function buildTiles(count = 150): Tile[] {
  const rand = rng(7);
  const gauss = () => (rand() + rand() + rand() - 1.5) / 1.5; // roughly -1..1, centred
  return Array.from({ length: count }, (_, i) => ({
    nx: gauss() * 0.95,
    ny: gauss() * 0.9,
    dx: 0,
    dy: 0,
    vx: 0,
    vy: 0,
    size: 9 + rand() * 16,
    rot: (rand() - 0.5) * 0.6,
    stretch: 1,
    seed: rand() * 100,
    label: i % 9 === 0 ? LABELS[(i / 9) % LABELS.length | 0] : null,
  }));
}

export const home = (t: Tile, W: number, H: number, time: number) => ({
  x: W / 2 + t.nx * W * 0.3 + Math.sin(time * 0.35 + t.seed) * 5,
  y: H / 2 + t.ny * H * 0.28 + Math.cos(time * 0.3 + t.seed * 1.3) * 5,
});

/** Advances every tile by `dt` seconds. */
export function stepTiles(tiles: Tile[], ptr: Pointer, dt: number, W: number, H: number, time: number) {
  const d = Math.min(dt, 0.033);
  const R = Math.min(Math.max(Math.min(W, H) * 0.3, 130), 300);
  const speed = Math.hypot(ptr.vx, ptr.vy);
  const strength = Math.min(900 + speed * 1.4, 4200);
  const damp = Math.exp(-4.5 * d);
  for (const t of tiles) {
    const h = home(t, W, H, time);
    const px = h.x + t.dx;
    const py = h.y + t.dy;
    let ax = -t.dx * 16;
    let ay = -t.dy * 16;
    if (ptr.active) {
      const ex = px - ptr.x;
      const ey = py - ptr.y;
      const dist = Math.hypot(ex, ey) || 1;
      if (dist < R) {
        const f = (1 - dist / R) ** 2;
        // Push away from the pointer and curl around it.
        ax += (ex / dist) * f * strength * 0.6 + (-ey / dist) * f * strength * 0.5;
        ay += (ey / dist) * f * strength * 0.6 + (ex / dist) * f * strength * 0.5;
      }
    }
    t.vx = (t.vx + ax * d) * damp;
    t.vy = (t.vy + ay * d) * damp;
    t.dx += t.vx * d;
    t.dy += t.vy * d;
    const v = Math.hypot(t.vx, t.vy);
    if (v > 25) {
      const target = Math.atan2(t.vy, t.vx);
      let diff = target - t.rot;
      diff = Math.atan2(Math.sin(diff), Math.cos(diff));
      t.rot += diff * Math.min(1, d * 10);
    }
    t.stretch += (1 + Math.min(v / 380, 1.4) - t.stretch) * Math.min(1, d * 12);
  }
}

export function drawTiles(
  ctx: CanvasRenderingContext2D,
  tiles: Tile[],
  ptr: Pointer,
  W: number,
  H: number,
  time: number,
  ink: string,
  accent: string,
) {
  ctx.clearRect(0, 0, W, H);
  const R = Math.min(Math.max(Math.min(W, H) * 0.3, 130), 300) * 1.3;
  const chips: { x: number; y: number; text: string; a: number }[] = [];
  ctx.lineJoin = "round";

  for (const t of tiles) {
    const h = home(t, W, H, time);
    const x = h.x + t.dx;
    const y = h.y + t.dy;
    const prox = ptr.active ? Math.max(0, 1 - Math.hypot(x - ptr.x, y - ptr.y) / R) : 0;
    const a = 0.1 + 0.55 * prox;
    const w = t.size;
    const hh = t.size * 0.62;

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(t.rot);
    ctx.scale(t.stretch, 1 / Math.sqrt(t.stretch));
    const path = () => {
      ctx.beginPath();
      ctx.moveTo(-w, 0);
      ctx.lineTo(0, -hh);
      ctx.lineTo(w, 0);
      ctx.lineTo(0, hh);
      ctx.closePath();
    };
    path();
    ctx.globalAlpha = a * 0.3;
    ctx.fillStyle = ink;
    ctx.fill();
    ctx.globalAlpha = a;
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1;
    ctx.stroke();
    if (prox > 0.12) {
      // Fringed edges: a red and a pale copy of the outline, offset either way.
      ctx.globalCompositeOperation = "lighter";
      ctx.globalAlpha = prox * 0.55;
      ctx.translate(2, 0);
      path();
      ctx.strokeStyle = accent;
      ctx.stroke();
      ctx.translate(-4, 0);
      path();
      ctx.strokeStyle = "#8fd0ff";
      ctx.stroke();
      ctx.globalCompositeOperation = "source-over";
    }
    ctx.restore();

    if (t.label && prox > 0.4) chips.push({ x, y, text: t.label, a: Math.min(1, (prox - 0.4) * 3) });
  }

  // Label chips, only near the pointer so they never crowd the text.
  ctx.font = '500 11px "Geist Variable", Geist, Arial, sans-serif';
  ctx.textBaseline = "middle";
  for (const c of chips) {
    const tw = ctx.measureText(c.text).width;
    ctx.globalAlpha = c.a;
    ctx.fillStyle = ink;
    ctx.fillRect(c.x + 8, c.y - 9, tw + 14, 18);
    ctx.fillStyle = "#000";
    ctx.fillText(c.text, c.x + 15, c.y);
  }
  ctx.globalAlpha = 1;
}
