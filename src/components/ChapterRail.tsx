import { useEffect, useRef, useState } from "react";

export const chapters = [
  { id: "why", label: "Why I’m here" },
  { id: "letter", label: "In my words" },
  { id: "work", label: "Selected work" },
  { id: "capabilities", label: "What I work in" },
  { id: "experience", label: "Experience" },
  { id: "contact", label: "Contact" },
];

/** The chapter whose top edge has most recently passed 40% of the viewport. */
export function chapterAt(tops: number[], viewport: number) {
  let on = 0;
  tops.forEach((t, i) => {
    if (t <= viewport * 0.4) on = i;
  });
  return on;
}

export default function ChapterRail() {
  const fill = useRef<HTMLSpanElement>(null);
  const [active, setActive] = useState(0);

  useEffect(() => {
    let frame = 0;
    const paint = () => {
      frame = 0;
      const tops = chapters.map((c) => document.getElementById(c.id)?.getBoundingClientRect().top ?? Infinity);
      setActive(chapterAt(tops, window.innerHeight));
      const room = document.documentElement.scrollHeight - window.innerHeight;
      const p = room > 0 ? Math.min(Math.max(window.scrollY / room, 0), 1) : 0;
      if (fill.current) fill.current.style.transform = `scaleY(${p})`;
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(paint);
    };
    paint();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      if (frame) cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  return (
    <nav className="rail" aria-label="Chapters">
      <span className="rail-fill" ref={fill} aria-hidden="true" />
      {chapters.map((c, i) => (
        <a
          key={c.id}
          href={`#${c.id}`}
          aria-current={i === active ? "location" : undefined}
          style={{ top: `${(i / (chapters.length - 1)) * 100}%` }}
        >
          <span>
            <b>{String(i + 1).padStart(2, "0")}</b> {c.label}
          </span>
        </a>
      ))}
    </nav>
  );
}
