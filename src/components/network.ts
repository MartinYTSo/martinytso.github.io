/**
 * The hero network: reports from many sources run along fine branches and
 * converge into one main path that ends in two courses of action. The camera
 * starts on a single branch and pulls back to the whole network. Adapted from
 * the "branches" mechanism in the Linear motion spec: ordinary branches stay
 * dark, the main path and active nodes are bright, and labels stay attached to
 * their own nodes.
 */

type Branch = {
  x0: number;
  y0: number;
  mx: number;
  id: string;
  tier: 0 | 1 | 2; // 0 is always labelled, 1 and 2 only when zoomed in
  depth: number; // 0 near, 1 far: far branches are dimmer
  phase: number;
};

export type Network = { branches: Branch[] };

export type Colors = { ink: string; accent: string; line: string };

export type Frame = {
  width: number;
  height: number;
  pull: number; // 0 close-up, 1 full network
  arrive: number; // 0 to 1 as the statement lands
  time: number; // seconds
  colors: Colors;
  still: boolean;
};

// World units. The main path runs along y = 0 from MAIN_X0 to MAIN_X1.
const MAIN_X0 = -560;
const MAIN_X1 = 560;
// Plain-English inputs, the kind of thing any employer recognises.
const SOURCES = [
  "News feeds", "Customer calls", "Sales data", "Field reports", "Sensor data", "Satellite images",
  "Public records", "Social posts", "Market prices", "Support tickets", "Interviews", "Surveys",
  "Emails", "Maps", "Spreadsheets", "Weather", "Web traffic", "Contracts", "Call notes", "Inventory",
  "Research papers", "Live video", "Location data", "Audit logs", "Budgets", "Feedback",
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

export function buildNetwork(count = 26): Network {
  const rand = rng(244);
  const branches: Branch[] = [];
  for (let i = 0; i < count; i++) {
    const k = i / (count - 1);
    let y0 = -330 + k * 660 + (rand() - 0.5) * 14;
    if (Math.abs(y0) < 26) y0 += y0 < 0 ? -34 : 34; // keep the middle clear for the main path
    // Branches that start further from the path merge further along it,
    // so none of them cross.
    const mx = -470 + (Math.abs(y0) / 340) * 720 + (rand() - 0.5) * 20;
    branches.push({
      x0: -780 - rand() * 90,
      y0,
      mx,
      id: SOURCES[i % SOURCES.length],
      tier: i % 9 === 4 ? 0 : i % 3 === 0 ? 1 : 2,
      depth: rand(),
      phase: rand(),
    });
  }
  return { branches };
}

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp = (n: number, lo = 0, hi = 1) => Math.min(Math.max(n, lo), hi);

function bezierPoint(b: Branch, t: number): [number, number] {
  const dx = b.mx - b.x0;
  const p1x = b.x0 + dx * 0.55;
  const p2x = b.mx - dx * 0.4;
  const u = 1 - t;
  const x = u * u * u * b.x0 + 3 * u * u * t * p1x + 3 * u * t * t * p2x + t * t * t * b.mx;
  const y = u * u * u * b.y0 + 3 * u * u * t * b.y0 + 3 * u * t * t * 0 + t * t * t * 0;
  return [x, y];
}

export function drawNetwork(ctx: CanvasRenderingContext2D, net: Network, f: Frame) {
  const { width: W, height: H, pull, arrive, time, colors } = f;
  ctx.clearRect(0, 0, W, H);

  // Camera: from a close-up on a few merging branches to the whole network.
  // During the statement the network gathers slightly inward.
  const base = W < 700 ? H / 1100 : Math.min(W / 1500, H / 760);
  const zoom = lerp(3.4, 1, pull) * (1 - 0.1 * arrive);
  const fx = lerp(-230, 0, pull);
  const fy = lerp(-70, 0, pull);
  const k = base * zoom;
  const sx = (x: number) => W / 2 + (x - fx) * k;
  const sy = (y: number) => H / 2 + (y - fy) * k;

  // Labels only appear on every branch when the camera is close; once pulled
  // back, only the tier-0 branches keep theirs.
  const closeness = clamp((zoom - 1.5) / 1.4);
  const run = f.still ? 0 : time;

  ctx.lineCap = "round";
  ctx.font = '500 11px "Geist Variable", Geist, Arial, sans-serif';
  ctx.textBaseline = "middle";

  // Branches.
  for (const b of net.branches) {
    const a = lerp(0.9, 0.35, b.depth) * (b.tier === 0 ? 1.15 : 1);
    ctx.strokeStyle = colors.line;
    ctx.globalAlpha = clamp(a);
    ctx.lineWidth = b.tier === 0 ? 1.4 : 1;
    ctx.beginPath();
    for (let i = 0; i <= 40; i++) {
      const [x, y] = bezierPoint(b, i / 40);
      if (i === 0) ctx.moveTo(sx(x), sy(y));
      else ctx.lineTo(sx(x), sy(y));
    }
    ctx.stroke();

    // A report travelling along the branch toward the main path.
    const t = (run * 0.06 + b.phase) % 1;
    const [px, py] = bezierPoint(b, t);
    ctx.globalAlpha = clamp(Math.sin(t * Math.PI) * 1.1);
    ctx.fillStyle = colors.ink;
    ctx.beginPath();
    ctx.arc(sx(px), sy(py), 1.4, 0, Math.PI * 2);
    ctx.fill();
  }

  // Main path: dim where branches join, bright toward the courses of action.
  ctx.globalAlpha = 1;
  const grad = ctx.createLinearGradient(sx(MAIN_X0), 0, sx(MAIN_X1), 0);
  grad.addColorStop(0, "rgba(233,233,232,0.18)");
  grad.addColorStop(1, "rgba(233,233,232,0.95)");
  ctx.strokeStyle = grad;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(sx(MAIN_X0), sy(0));
  ctx.lineTo(sx(MAIN_X1), sy(0));
  ctx.stroke();

  // Two courses of action leave the end of the main path.
  const fork = clamp((pull - 0.35) / 0.4);
  if (fork > 0) {
    ctx.globalAlpha = fork;
    ctx.strokeStyle = colors.ink;
    ctx.lineWidth = 1.2;
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(sx(MAIN_X1), sy(0));
      ctx.bezierCurveTo(sx(MAIN_X1 + 90), sy(0), sx(MAIN_X1 + 90), sy(dir * 84), sx(MAIN_X1 + 190), sy(dir * 84));
      ctx.stroke();
      ctx.fillStyle = dir < 0 ? colors.ink : colors.accent;
      ctx.fillRect(sx(MAIN_X1 + 190) - 3, sy(dir * 84) - 3, 6, 6);
      ctx.fillStyle = colors.ink;
      ctx.fillText(dir < 0 ? "Best option" : "Biggest risk", sx(MAIN_X1 + 190) + 12, sy(dir * 84));
    }
  }

  // Nodes where each branch joins, and the labels attached to their own branches.
  for (const b of net.branches) {
    const labelled = b.tier === 0 || closeness > (b.tier === 1 ? 0.2 : 0.55);
    const alpha = b.tier === 0 ? 1 : clamp(closeness * 1.4);
    ctx.globalAlpha = b.tier === 0 ? 1 : alpha;
    ctx.fillStyle = b.tier === 0 ? colors.accent : colors.ink;
    const r = b.tier === 0 ? 2.6 : 1.8;
    ctx.beginPath();
    ctx.arc(sx(b.mx), sy(0), r, 0, Math.PI * 2);
    ctx.fill();

    if (labelled) {
      // The label sits on the branch itself, part-way along it, inside the close-up.
      const [lx, ly] = bezierPoint(b, 0.55);
      ctx.globalAlpha = b.tier === 0 ? lerp(0.55, 1, 1 - pull * 0.4) : alpha * lerp(0.4, 0.95, 1 - b.depth);
      ctx.fillStyle = colors.ink;
      ctx.fillRect(sx(lx) - 3, sy(ly) - 3, 6, 6);
      ctx.fillText(b.id, sx(lx) + 11, sy(ly));
    }
  }

  // Reports moving along the main path.
  if (!f.still) {
    ctx.globalAlpha = 0.9;
    ctx.fillStyle = colors.ink;
    for (let i = 0; i < 7; i++) {
      const t = (run * 0.05 + i / 7) % 1;
      ctx.beginPath();
      ctx.arc(sx(lerp(MAIN_X0, MAIN_X1, t)), sy(0), 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
}
