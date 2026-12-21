import { useEffect, useRef, useState, type RefObject } from "react";

/** True when the visitor has asked the system to reduce motion. */
export function useReducedMotion() {
  const query = "(prefers-reduced-motion: reduce)";
  const [reduced, setReduced] = useState(
    () => typeof window !== "undefined" && !!window.matchMedia?.(query).matches,
  );
  useEffect(() => {
    const mq = window.matchMedia?.(query);
    if (!mq) return;
    const onChange = () => setReduced(mq.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);
  return reduced;
}

/** True when the browser can create a WebGL context. Without it the page shows text only. */
export function useWebGL() {
  const [ok] = useState(() => {
    try {
      const c = document.createElement("canvas");
      return !!(c.getContext("webgl2") || c.getContext("webgl"));
    } catch {
      return false;
    }
  });
  return ok;
}

/**
 * Fades marked elements up out of a blur as they enter the viewport.
 * Elements stay visible if the observer is missing or the script fails:
 * the hidden state only applies once `reveal-ready` is on the root.
 */
export function useReveal() {
  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") return;
    const root = document.documentElement;
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          e.target.classList.add("is-in");
          io.unobserve(e.target);
        }
      },
      { rootMargin: "0px 0px -8% 0px" },
    );
    document.querySelectorAll(".reveal, .mask, .mask-reveal").forEach((el) => io.observe(el));
    root.classList.add("reveal-ready");
    return () => {
      io.disconnect();
      root.classList.remove("reveal-ready");
    };
  }, []);
}

/**
 * Drives a pinned, scroll-scrubbed section. `frame` receives progress through
 * the section (0 to 1) and the clock in seconds. It runs on requestAnimationFrame,
 * only while the section is on screen, and `continuous` keeps it running for
 * ambient motion; otherwise it runs on scroll and resize. Under reduced motion
 * it runs once at progress 1 so the section rests in its final state.
 */
export function useScene(
  section: RefObject<HTMLElement | null>,
  frame: (progress: number, time: number) => void,
  opts: { reduced: boolean; continuous: boolean; resize?: () => void },
) {
  const frameRef = useRef(frame);
  const resizeRef = useRef(opts.resize);
  frameRef.current = frame;
  resizeRef.current = opts.resize;
  const { reduced, continuous } = opts;

  useEffect(() => {
    const el = section.current;
    if (!el) return;
    let visible = true;
    let raf = 0;
    const progress = () => {
      if (reduced) return 1;
      const travel = el.offsetHeight - window.innerHeight;
      return travel > 0 ? Math.min(Math.max(-el.getBoundingClientRect().top / travel, 0), 1) : 0;
    };
    const tick = (t: number) => {
      raf = 0;
      frameRef.current(progress(), t / 1000);
      if (visible && continuous && !reduced) raf = requestAnimationFrame(tick);
    };
    const kick = () => {
      if (!raf) raf = requestAnimationFrame(tick);
    };
    const onResize = () => {
      resizeRef.current?.();
      kick();
    };
    onResize();
    const io =
      typeof IntersectionObserver === "undefined"
        ? null
        : new IntersectionObserver(([e]) => {
            visible = e.isIntersecting;
            if (visible) kick();
          });
    io?.observe(el);
    window.addEventListener("resize", onResize);
    window.addEventListener("scroll", kick, { passive: true });
    return () => {
      if (raf) cancelAnimationFrame(raf);
      io?.disconnect();
      window.removeEventListener("resize", onResize);
      window.removeEventListener("scroll", kick);
    };
  }, [section, reduced, continuous]);
}

/**
 * Card stack: cards are pinned by CSS `position: sticky`. This only makes each
 * card recede (shrink and dim a little) as the next one slides up over it.
 */
export function useCardStack(list: RefObject<HTMLElement | null>, reduced: boolean) {
  useEffect(() => {
    const el = list.current;
    if (!el || reduced) return;
    const cards = Array.from(el.children) as HTMLElement[];
    let raf = 0;
    const update = () => {
      raf = 0;
      cards.forEach((card, i) => {
        const next = cards[i + 1];
        if (!next) return;
        const stick = parseFloat(getComputedStyle(next).top) || 0;
        const gap = next.getBoundingClientRect().top - stick;
        const covered = Math.min(Math.max(1 - gap / (next.offsetHeight * 0.9), 0), 1);
        card.style.transform = `scale(${1 - 0.05 * covered})`;
        card.style.filter = covered > 0 ? `brightness(${1 - 0.4 * covered})` : "none";
      });
    };
    const kick = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", kick, { passive: true });
    window.addEventListener("resize", kick);
    return () => {
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener("scroll", kick);
      window.removeEventListener("resize", kick);
    };
  }, [list, reduced]);
}
