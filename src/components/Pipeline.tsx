import { Suspense, lazy, useCallback, useEffect, useRef, useState } from "react";
import { person, stages } from "../content";
import { useReducedMotion, useWebGL } from "../hooks";

const PipelineScene = lazy(() => import("./PipelineScene"));

// One step for the overview plus one per stage.
const STEPS = stages.length + 1;

/** Maps scroll position inside the section to -1 (overview) or a stage index. */
export function stepFromProgress(progress: number) {
  const p = Math.min(Math.max(progress, 0), 0.9999);
  return Math.floor(p * STEPS) - 1;
}

export default function Pipeline() {
  const section = useRef<HTMLElement>(null);
  const [active, setActive] = useState(-1);
  const [visible, setVisible] = useState(true);
  const reducedMotion = useReducedMotion();
  const webgl = useWebGL();

  useEffect(() => {
    const el = section.current;
    if (!el) return;
    const onScroll = () => {
      const rect = el.getBoundingClientRect();
      const travel = el.offsetHeight - window.innerHeight;
      setActive(stepFromProgress(travel > 0 ? -rect.top / travel : 0));
    };
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting));
    io.observe(el);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      io.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  // Scroll to the middle of a stage's step so the scene and caption follow.
  const goTo = useCallback(
    (index: number) => {
      const el = section.current;
      if (!el) return;
      const travel = el.offsetHeight - window.innerHeight;
      const top = el.offsetTop + ((index + 1.5) / STEPS) * travel;
      window.scrollTo({ top, behavior: reducedMotion ? "auto" : "smooth" });
    },
    [reducedMotion],
  );

  const stage = active >= 0 ? stages[active] : null;

  return (
    <section ref={section} className="pipeline" aria-label="Introduction and how I architect intelligence systems">
      <div className={`pipeline-sticky ${stage ? "" : "is-overview"}`}>
        <div className="pipeline-canvas">
          {webgl ? (
            <Suspense fallback={null}>
              <PipelineScene active={active} reducedMotion={reducedMotion} visible={visible} />
            </Suspense>
          ) : null}
        </div>

        <div className={`hero-copy ${stage ? "is-receded" : ""}`}>
          <p className="hero-role">
            {person.role}, {person.org}
          </p>
          <h1>{person.headline}</h1>
          <p className="hero-intro">{person.intro}</p>
          <p className="hero-hint">Scroll to follow a report through the pipeline.</p>
        </div>

        <div className="stage-panel" aria-live="polite">
          {stage ? (
            <div key={stage.id} className="stage-caption">
              <h2>
                <span className="stage-num">{active + 1}</span> {stage.title}
              </h2>
              <p>{stage.summary}</p>
              <p className="stage-built">
                <strong>What I built:</strong> {stage.built}
              </p>
            </div>
          ) : null}
        </div>

        <nav className="stage-rail" aria-label="Pipeline stages">
          <ol>
            {stages.map((s, i) => (
              <li key={s.id}>
                <button
                  type="button"
                  aria-current={i === active ? "step" : undefined}
                  onClick={() => goTo(i)}
                >
                  <span className="stage-num">{i + 1}</span>
                  {s.title}
                </button>
              </li>
            ))}
          </ol>
        </nav>
      </div>
    </section>
  );
}
