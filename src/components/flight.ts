import { clamp, lerp } from "./scene";

/**
 * The chapters sit on one ribbon shaped like the side of a quarter pipe: it drops
 * straight down a wall, bends through a smooth quarter circle, then runs flat along
 * the bottom. The first chapter is at the top of the wall, the last on the floor.
 * The camera rides behind and above it. Everything here is plain maths: where the
 * track is, which way it faces, and where the camera is.
 */
export const DS = 80; // length of one ribbon segment, px
export const RAD = Math.PI / 180;

const WALL = 3000; // straight drop, px of track
const RADIUS = 1700; // radius of the bend at the foot of the wall
const ARC = (RADIUS * Math.PI) / 2;
/** Where each chapter sits along the track: two on the wall, one coming out of the bend, one on the floor. */
const PANELS = [700, 2400, 5200, 7100];
const PANEL_STEP = 1900;

export type Pt = { s: number; x: number; y: number; z: number; yaw: number; pitch: number; bank: number };

export const panelS = (i: number) => PANELS[i] ?? PANELS[PANELS.length - 1] + (i - PANELS.length + 1) * PANEL_STEP;
export const trackLength = (n: number) => panelS(n - 1) + 1300;

/** Position and slope (degrees below level, 90 is straight down) a distance `s` along the profile. */
function profile(s: number) {
  if (s <= WALL) return { y: s, z: 0, pitch: 90 };
  if (s <= WALL + ARC) {
    const beta = (s - WALL) / RADIUS; // 0 at the foot of the wall, a quarter turn at the floor
    return { y: WALL + RADIUS * Math.sin(beta), z: RADIUS - RADIUS * Math.cos(beta), pitch: 90 - beta / RAD };
  }
  return { y: WALL + RADIUS, z: RADIUS + (s - WALL - ARC), pitch: 0 };
}

/** Samples the track every `ds` px. Angles are in degrees. */
export function buildTrack(length: number, ds = DS): Pt[] {
  const pts: Pt[] = [];
  for (let s = 0; s <= length; s += ds) {
    const q = profile(s);
    pts.push({ s, x: 0, y: q.y, z: q.z, yaw: 0, pitch: q.pitch, bank: 0 });
  }
  return pts;
}

/** A card lies on the face of the track the camera sees: upright on the wall, flat on the floor (degrees about x). */
export const cardTilt = (p: Pt) => 90 - p.pitch;

/** The track at any distance `s`, blended between two samples. */
export function at(track: Pt[], s: number, ds = DS): Pt {
  const f = clamp(s / ds, 0, track.length - 1);
  const i = Math.min(Math.floor(f), track.length - 2);
  const t = f - i;
  const a = track[i];
  const b = track[i + 1];
  return {
    s: lerp(a.s, b.s, t),
    x: lerp(a.x, b.x, t),
    y: lerp(a.y, b.y, t),
    z: lerp(a.z, b.z, t),
    yaw: lerp(a.yaw, b.yaw, t),
    pitch: lerp(a.pitch, b.pitch, t),
    bank: lerp(a.bank, b.bank, t),
  };
}

/**
 * Turns scroll progress into a position along the chapters. `pos` is in chapter
 * units (0 is the first, n-1 the last). The ride never stops dead: it slows to
 * about a third of its pace as it reaches a chapter and speeds up between, so the
 * first scroll already moves the camera.
 */
export function dwell(u: number, n: number) {
  if (u >= n - 1) return n - 1;
  const i = Math.floor(u);
  const f = u - i;
  return i + 0.3 * f + 0.7 * f * f * (3 - 2 * f);
}

export function ride(progress: number, n: number) {
  const pos = dwell(clamp(progress) * (n - 1), n);
  const i = Math.min(Math.floor(pos), n - 1);
  const j = Math.min(i + 1, n - 1);
  const s = lerp(panelS(i), panelS(j), pos - i);
  /** 1 when stopped at a chapter, 0 midway between two. */
  const near = clamp(1 - Math.abs(pos - Math.round(pos)) * 3.2);
  return { pos, s, near, active: Math.round(pos) };
}

/**
 * Camera: in front of the point it looks at, never upside down. On the floor it looks down
 * at the track from above; on the wall it looks straight across at it, and it tips
 * down gradually as the track bends over the bottom.
 */
export function camera(track: Pt[], s: number) {
  const p = at(track, s);
  const wall = clamp((p.pitch - 10) / 70);
  const look = lerp(62, 14, wall); // degrees down from the horizon
  const dist = 540; // fixed, so the view never creeps in toward a card
  const back = dist * Math.cos(look * RAD);
  const height = dist * Math.sin(look * RAD);
  const h = p.yaw * RAD;
  return {
    x: p.x - Math.sin(h) * back,
    y: p.y - height,
    z: p.z + Math.cos(h) * back,
    yaw: p.yaw,
    look,
    roll: -p.bank * 1.2,
  };
}
