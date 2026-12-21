export const clamp = (n: number, lo = 0, hi = 1) => Math.min(Math.max(n, lo), hi);
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);
export const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

/** Sizes a canvas to its CSS box at device pixel ratio and returns its 2D context. */
export function fitCanvas(cv: HTMLCanvasElement) {
  const ctx = cv.getContext("2d");
  if (!ctx) return null;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const width = cv.clientWidth;
  const height = cv.clientHeight;
  cv.width = Math.round(width * dpr);
  cv.height = Math.round(height * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { ctx, width, height };
}

export function readColors() {
  const css = getComputedStyle(document.documentElement);
  return {
    ink: css.getPropertyValue("--ink").trim() || "#f2eee7",
    accent: css.getPropertyValue("--accent").trim() || "#ff3a26",
    line: "#30333c",
  };
}

/**
 * Splits progress into `count` steps and returns each step's visibility (0 to 1).
 * The first is there from the start, the others fade in as the previous leaves.
 */
export function steps(progress: number, count: number) {
  return Array.from({ length: count }, (_, i) => {
    const arrive = i === 0 ? 1 : clamp((progress - (i / count - 0.02)) / 0.08);
    const leave = i === count - 1 ? 0 : clamp((progress - ((i + 1) / count - 0.06)) / 0.08);
    return arrive * (1 - leave);
  });
}
