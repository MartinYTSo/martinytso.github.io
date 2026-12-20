import Pipeline from "./components/Pipeline";
import TiltImage from "./components/TiltImage";
import { capabilities, experience, person, recognition, work } from "./content";
import portrait from "./assets/portrait.webp";

function Header() {
  return (
    <header className="site-header">
      <a className="wordmark" href="#top">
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
  return (
    <section id="work" className="section">
      <h2 className="section-title">Selected work</h2>
      <ol className="work-list">
        {work.map((w) => {
          const title = w.href ? (
            <a href={w.href} target="_blank" rel="noreferrer">
              {w.title}
            </a>
          ) : (
            w.title
          );
          return (
            <li key={w.title} className={`work-item ${w.image ? "has-image" : ""}`}>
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
    <section className="section capabilities" aria-labelledby="cap-title">
      <h2 id="cap-title" className="section-title">
        What I work in
      </h2>
      <div className="cap-grid">
        {capabilities.map((c) => (
          <div key={c.title} className="cap">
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
      <h2 className="section-title">Experience</h2>
      <ol className="ledger">
        {experience.map((r) => (
          <li key={r.title}>
            <p className="ledger-when">{r.when}</p>
            <div>
              <h3>{r.title}</h3>
              <p className="ledger-where">{r.where}</p>
              <p>{r.note}</p>
            </div>
          </li>
        ))}
      </ol>
      <h2 className="section-title section-title--sub">Recognition and education</h2>
      <ul className="recognition">
        {recognition.map((r) => (
          <li key={r.title}>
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
      <div>
        <h2 className="contact-title">Building something that has to work under pressure? Let's talk.</h2>
        <p>
          Email <a href={`mailto:${person.email}`}>{person.email}</a>, or for Panoptica,{" "}
          <a href={`mailto:${person.workEmail}`}>{person.workEmail}</a>.
        </p>
        <p className="contact-links">
          <a href={person.linkedin} target="_blank" rel="noreferrer">
            LinkedIn
          </a>
          <a href={person.github} target="_blank" rel="noreferrer">
            GitHub
          </a>
        </p>
      </div>
    </section>
  );
}

export default function App() {
  return (
    <>
      <a className="skip-link" href="#work">
        Skip to selected work
      </a>
      <Header />
      <main id="top">
        <Pipeline />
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
