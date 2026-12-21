import { render, screen } from "@testing-library/react";
import App from "./App";
import { beats } from "./components/Opening";
import { loopBeats } from "./components/Loops";
import { bands } from "./components/Closing";
import { scrambleFrame } from "./components/scramble";
import { buildJet, easeLog } from "./components/jet";
import { sortie } from "./components/Sortie";
import { buildTiles, home, stepTiles } from "./components/liquid";
import { letter, opening, work } from "./content";

describe("Scroll story", () => {
  it("shows the quotes one after another, then pulls the camera back", () => {
    expect(beats(0).quotes).toEqual([1, 0, 0, 0]);
    expect(beats(0.4).quotes).toEqual([0, 1, 0, 0]);
    expect(beats(1)).toEqual({ quotes: [0, 0, 0, 1], pull: 1 });
  });

  it("tilts and pulls back first, gathers the loops, then lands the statement", () => {
    expect(loopBeats(0)).toEqual({ pull: 0, tilt: 0, contract: 0, arrive: 0, covered: 0 });
    expect(loopBeats(0.4).contract).toBe(0);
    expect(loopBeats(0.4).tilt).toBeGreaterThan(0.9);
    expect(loopBeats(0.6).arrive).toBeGreaterThan(0);
    expect(loopBeats(0.7).covered).toBe(0);
    expect(loopBeats(1)).toEqual({ pull: 1, tilt: 1, contract: 1, arrive: 1, covered: 1 });
  });

  it("sweeps the light across, revealing the closing words in reading order", () => {
    const start = bands(0, 5);
    expect(start.words).toEqual([0, 0, 0, 0, 0]);
    const mid = bands(0.4, 5).words;
    expect(mid[0]).toBeGreaterThan(mid[4]);
    expect(bands(1, 5).words).toEqual([1, 1, 1, 1, 1]);
  });

  it("renders both quotes, the project line and the statement", () => {
    render(<App />);
    const quotes = screen.getAllByRole("blockquote");
    expect(quotes).toHaveLength(opening.quotes.length);
    opening.quotes.forEach((lines, i) => expect(quotes[i]).toHaveTextContent(lines.join(" ")));
    expect(screen.getAllByText(opening.speaker)).toHaveLength(opening.quotes.length);
    expect(screen.getByRole("heading", { level: 2, name: `${opening.sortie.first} ${opening.sortie.second}` })).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 2, name: opening.statement })).toBeInTheDocument();
  });
});

describe("Scramble", () => {
  it("starts as digits, keeps spaces, and ends as the real text", () => {
    const text = "Watchtower was built";
    const start = scrambleFrame(text, 0);
    expect(start).toMatch(/^[0-9]{10} [0-9]{3} [0-9]{5}$/);
    expect(scrambleFrame(text, 1)).toBe(text);
  });
});

describe("Sortie", () => {
  it("flies on a logarithmic curve: fast at first, easing down, ending with the second line", () => {
    expect(easeLog(0)).toBe(0);
    expect(easeLog(1)).toBeCloseTo(1);
    expect(easeLog(0.1)).toBeGreaterThan(0.4);
    expect(easeLog(0.6) - easeLog(0.5)).toBeLessThan(easeLog(0.1) - easeLog(0));
    expect(sortie(0.1).second).toBe(0);
    expect(sortie(0.4).second).toBe(1);
    expect(sortie(1)).toEqual({ flight: 1, second: 1 });
  });

  it("draws the jet from characters and dots only", () => {
    const { cells } = buildJet(64);
    expect(cells.length).toBeGreaterThan(300);
    expect(new Set(cells.map((c) => c.ch))).toEqual(new Set([".", ":", "#", "+", "=", "O", "*"]));
  });
});

describe("Liquid layer", () => {
  it("pushes tiles away from a moving pointer, then lets them settle home", () => {
    const tiles = buildTiles(40);
    const t = tiles[0];
    const h = home(t, 1000, 600, 0);
    const ptr = { x: h.x + 20, y: h.y, vx: 600, vy: 0, active: true };
    for (let i = 0; i < 12; i++) stepTiles(tiles, ptr, 0.016, 1000, 600, 0);
    expect(Math.hypot(t.dx, t.dy)).toBeGreaterThan(5);
    ptr.active = false;
    for (let i = 0; i < 300; i++) stepTiles(tiles, ptr, 0.016, 1000, 600, 0);
    expect(Math.hypot(t.dx, t.dy)).toBeLessThan(1);
  });
});

describe("App", () => {
  it("shows the headline without WebGL", () => {
    render(<App />);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(letter.headline);
  });

  it("sets the cover letter as copy, one chapter per paragraph", () => {
    render(<App />);
    for (const c of letter.chapters) {
      expect(screen.getByRole("heading", { level: 2, name: c.title })).toBeInTheDocument();
      expect(screen.getByText(c.body)).toBeInTheDocument();
    }
    expect(screen.queryByRole("navigation", { name: "Pipeline stages" })).toBeNull();
  });

  it("sets the closing line in full", () => {
    const { container } = render(<App />);
    expect(container.querySelector(".closing-text")).toHaveTextContent(letter.closing);
  });

  it("lists every work item and opens external links in a new tab", () => {
    render(<App />);
    for (const w of work) expect(screen.getByRole("heading", { name: w.title })).toBeInTheDocument();
    for (const a of screen.getAllByRole("link")) {
      if (a.getAttribute("href")?.startsWith("http")) expect(a).toHaveAttribute("rel", "noreferrer");
    }
  });

  it("does not ship any template leftovers", () => {
    const { container } = render(<App />);
    expect(container.textContent).not.toMatch(/yuji|lorem/i);
  });
});

import { fireEvent } from "@testing-library/react";
import TiltImage from "./components/TiltImage";

describe("interactions", () => {
  it("tilts toward a mouse pointer and settles back when it leaves", () => {
    const { container } = render(<TiltImage src="x.webp" />);
    const box = container.querySelector(".tilt") as HTMLElement;
    box.getBoundingClientRect = () => ({ left: 0, top: 0, width: 100, height: 100 }) as DOMRect;
    fireEvent.pointerMove(box, { clientX: 100, clientY: 0, pointerType: "mouse" });
    expect(box.style.getPropertyValue("--ry")).toBe("9deg");
    expect(box).toHaveClass("is-tilting");
    fireEvent.pointerLeave(box);
    expect(box.style.getPropertyValue("--ry")).toBe("0deg");
    expect(box).not.toHaveClass("is-tilting");
  });
});
