import ChapterRail from "./components/ChapterRail";
import Opening from "./components/Opening";
import Sortie from "./components/Sortie";
import Loops from "./components/Loops";
import Letter from "./components/Letter";
import TiltImage from "./components/TiltImage";
import { capabilities, experience, person, recognition, work } from "./content";
import portrait from "./assets/portrait.webp";
import { useRef } from "react";
import { useCardStack, useReducedMotion, useReveal } from "./hooks";

function Header() {
  return (
    <header className="site-header">
      <a className="wordmark" href="#top">
        <span className="mark-line" aria-hidden="true" />
        {person.name}
      </a>
      <nav aria-label="Sections">
        <a href="#work">Work</a>
        <a href="#experience">Experience</a>
        <a href="#contact">Contact</a>
      </nav>
    </header>
  );
}

function Work() {
  const list = useRef<HTMLOListElement>(null);
  useCardStack(list, useReducedMotion());
  return (
    <section id="work" className="section">
      <h2 className="section-title mask">
        <span>Selected work</span>
      </h2>
      <ol ref={list} className="work-list">
        {work.map((w, i) => {
          const title = w.href ? (
            <a href={w.href} target="_blank" rel="noreferrer">
              {w.title}
            </a>
          ) : (
            w.title
          );
          return (
            <li key={w.title} className={`work-item ${w.image ? "has-image" : ""}`} style={{ ["--i" as string]: i }}>
              <p className="work-year">{w.year}</p>
              <div className="work-body">
                <h3>{title}</h3>
                <p>{w.description}</p>
                <ul className="tags" aria-label="Tools">
                  {w.tags.map((t) => (
                    <li key={t}>{t}</li>
                  ))}
                </ul>
              </div>
              {w.image ? <TiltImage src={w.image} href={w.href} /> : null}
            </li>
          );
        })}
      </ol>
    </section>
  );
}

function Capabilities() {
  return (
    <section id="capabilities" className="section capabilities" aria-labelledby="cap-title">
      <h2 id="cap-title" className="section-title reveal">
        What I work in
      </h2>
      <div className="cap-grid">
        {capabilities.map((c) => (
          <div key={c.title} className="cap reveal">
            <h3>{c.title}</h3>
            <p>{c.body}</p>
            <p className="cap-stack">{c.stack.join(", ")}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

function Experience() {
  return (
    <section id="experience" className="section">
      <h2 className="section-title mask">
        <span>Experience</span>
      </h2>
      <ol className="ledger">
        {experience.map((r, i) => (
          <li key={r.title} className="mask-reveal" style={{ ["--i" as string]: i }}>
            <p className="ledger-when">{r.when}</p>
            <div>
              <h3>{r.title}</h3>
              <p className="ledger-where">{r.where}</p>
              <p>{r.note}</p>
            </div>
          </li>
        ))}
      </ol>
      <h2 className="section-title section-title--sub mask">
        <span>Recognition and education</span>
      </h2>
      <ul className="recognition">
        {recognition.map((r) => (
          <li key={r.title} className="reveal">
            <h3>{r.title}</h3>
            <p>{r.detail}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Contact() {
  return (
    <section id="contact" className="section contact">
      <img className="portrait" src={portrait} alt="Portrait of Martin So" width={240} height={240} loading="lazy" />
      <div className="reveal">
        <h2 className="contact-title">Building something that has to work under pressure? Let's talk.</h2>
        <p>
          Email <a href={`mailto:${person.email}`}>{person.email}</a>, or for Panoptica,{" "}
          <a href={`mailto:${person.workEmail}`}>{person.workEmail}</a>.
        </p>
        <p className="contact-links">
          <a className="btn btn--filled" href={`mailto:${person.email}`}>
            Email Martin
          </a>
          <a className="btn btn--ghost" href={person.linkedin} target="_blank" rel="noreferrer">
            LinkedIn
          </a>
          <a className="btn btn--ghost" href={person.github} target="_blank" rel="noreferrer">
            GitHub
          </a>
        </p>
      </div>
    </section>
  );
}

export default function App() {
  useReveal();
  return (
    <>
      <a className="skip-link" href="#work">
        Skip to selected work
      </a>
      <Header />
      <ChapterRail />
      <main id="top">
        <Opening />
        <Sortie />
        <Loops />
        <Letter />
        <Work />
        <Capabilities />
        <Experience />
        <Contact />
      </main>
      <footer className="site-footer">
        <p>
          © {new Date().getFullYear()} {person.name}. White Rock, BC.
        </p>
      </footer>
    </>
  );
}
