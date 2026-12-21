import { Suspense, lazy, useEffect, useRef, useState } from "react";
import { letter, person } from "../content";
import { useReducedMotion, useWebGL } from "../hooks";
import Closing from "./Closing";
import Flythrough from "./Flythrough";

const Scene = lazy(() => import("./PipelineScene"));

/**
 * The cover letter as the page's main copy: a short statement, then the four
 * chapters as a 3D fly-through, then the closing line.
 */
export default function Letter() {
  const hero = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(true);
  const reducedMotion = useReducedMotion();
  const webgl = useWebGL();

  // Stop drawing the scene once the first screen has scrolled away.
  useEffect(() => {
    const el = hero.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting));
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <section id="letter" className="letter" aria-label="In my own words">
      <div ref={hero} className="letter-hero">
        <div className="letter-canvas" aria-hidden="true">
          {webgl ? (
            <Suspense fallback={null}>
              <Scene active={-1} reducedMotion={reducedMotion} visible={visible} />
            </Suspense>
          ) : null}
        </div>
        <div className="letter-intro">
          <p className="hero-role">
            {person.role}, {person.org}
          </p>
          <h1>{letter.headline}</h1>
          <p className="letter-lead">{letter.lead}</p>
        </div>
      </div>

      <Flythrough />

      <Closing />
    </section>
  );
}
