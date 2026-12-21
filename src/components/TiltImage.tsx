import { useRef, type PointerEvent } from "react";
import { useReducedMotion } from "../hooks";

const MAX_DEG = 9;

/** Project image that tilts in 3D toward the pointer, and settles back when it leaves. */
export default function TiltImage({ src, href }: { src: string; href?: string }) {
  const box = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();

  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    const el = box.current;
    if (!el || reduced || e.pointerType !== "mouse") return;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    el.style.setProperty("--ry", `${x * MAX_DEG * 2}deg`);
    el.style.setProperty("--rx", `${-y * MAX_DEG * 2}deg`);
    el.classList.add("is-tilting");
  };

  const onLeave = () => {
    const el = box.current;
    if (!el) return;
    el.style.setProperty("--ry", "0deg");
    el.style.setProperty("--rx", "0deg");
    el.classList.remove("is-tilting");
  };

  const img = <img className="work-image" src={src} alt="" loading="lazy" width={960} height={632} />;
  return (
    <div ref={box} className="tilt" onPointerMove={onMove} onPointerLeave={onLeave}>
      {href ? (
        <a href={href} target="_blank" rel="noreferrer" tabIndex={-1} aria-hidden="true">
          {img}
        </a>
      ) : (
        img
      )}
    </div>
  );
}
