/**
 * "Decrypting" text: every character starts as a random digit and settles on
 * the real one, left to right with a little jitter.
 */
const DIGITS = "0123456789";

/** Pure: the text at time `t` (0 to 1). Spaces are kept so lines break the same way throughout. */
export function scrambleFrame(text: string, t: number, rand: () => number = Math.random, seeds?: number[]) {
  const n = text.length;
  let out = "";
  for (let i = 0; i < n; i++) {
    const c = text[i];
    if (c === " " || c === "\n") {
      out += c;
      continue;
    }
    const settle = (i / Math.max(n, 1)) * 0.65 + (seeds ? seeds[i] : 0.5) * 0.35;
    out += t >= settle ? c : DIGITS[Math.floor(rand() * 10)];
  }
  return out;
}

/** Runs the effect on `el`, which keeps its final size throughout. Returns a cancel function. */
export function scrambleTo(el: HTMLElement, text: string, ms = 700): () => void {
  el.textContent = "";
  const words = text.split(" ");
  const chars: { span: HTMLSpanElement; ch: string; seed: number; idx: number }[] = [];
  let idx = 0;
  words.forEach((w, wi) => {
    const word = document.createElement("span");
    word.className = "scr-word";
    for (const ch of w) {
      const span = document.createElement("span");
      span.className = "scr-ch";
      span.textContent = ch;
      word.appendChild(span);
      chars.push({ span, ch, seed: Math.random(), idx: idx++ });
    }
    el.appendChild(word);
    if (wi < words.length - 1) el.appendChild(document.createTextNode(" "));
    idx++;
  });
  // Fix each character's width so random digits never reflow the text.
  const widths = chars.map((c) => c.span.getBoundingClientRect().width);
  chars.forEach((c, i) => (c.span.style.width = `${widths[i]}px`));
  const total = text.length;
  const start = performance.now();
  let raf = 0;
  const tick = (now: number) => {
    const t = Math.min((now - start) / ms, 1);
    for (const c of chars) {
      const settle = (c.idx / Math.max(total, 1)) * 0.65 + c.seed * 0.35;
      const done = t >= settle;
      c.span.textContent = done ? c.ch : DIGITS[(Math.random() * 10) | 0];
      c.span.classList.toggle("is-cipher", !done);
    }
    if (t < 1) raf = requestAnimationFrame(tick);
  };
  raf = requestAnimationFrame(tick);
  return () => {
    cancelAnimationFrame(raf);
    for (const c of chars) {
      c.span.textContent = c.ch;
      c.span.classList.remove("is-cipher");
    }
  };
}
