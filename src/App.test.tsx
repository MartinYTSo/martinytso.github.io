import { fireEvent, render, screen } from "@testing-library/react";
import App from "./App";
import { beats } from "./components/Opening";
import { loopBeats } from "./components/Loops";
import { bands } from "./components/Closing";
import { scrambleFrame } from "./components/scramble";
import { buildJet, easeLog, spiral, SPIRAL_ARMS } from "./components/jet";
import { sortie } from "./components/Sortie";
import { buildRibbon } from "./components/ribbon";
import { at, buildTrack, camera, cardTilt, dwell, panelS, ride, trackLength } from "./components/flight";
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

describe("Vortex", () => {
  const dots = (q: number) => {
    const out: { x: number; y: number; strength: number; arm: number }[] = [];
    spiral(1440, 900, q, (x, y, _size, strength, arm) => out.push({ x, y, strength, arm }));
    return out;
  };

  it("winds out from the loop, turns with the scroll and lets go at the end", () => {
    expect(dots(0)).toHaveLength(0);
    const mid = dots(0.5);
    expect(mid.length).toBeGreaterThan(300);
    expect(new Set(mid.map((d) => d.arm)).size).toBe(SPIRAL_ARMS);
    expect(mid.every((d) => d.strength > 0 && d.strength <= 1)).toBe(true);
    // Scrolling turns it: the same dot sits somewhere else a little later.
    expect(dots(0.55)[5].x).not.toBeCloseTo(mid[5].x, 1);
    expect(dots(1)).toHaveLength(0);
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

describe("Fly-through", () => {
  const track = buildTrack(trackLength(4));

  it("starts at the first chapter, ends at the last, and never rides backward", () => {
    expect(ride(0, 4).s).toBe(panelS(0));
    expect(ride(1, 4).s).toBe(panelS(3));
    let prev = -1;
    for (let i = 0; i <= 200; i++) {
      const s = ride(i / 200, 4).s;
      expect(s).toBeGreaterThanOrEqual(prev);
      prev = s;
    }
  });

  it("slows at each chapter and speeds up on the climb between", () => {
    // It moves from the very first scroll, but slowly near a chapter and fast between.
    expect(dwell(0.05, 4)).toBeGreaterThan(0);
    expect(dwell(0.05, 4)).toBeLessThan(0.05);
    expect(dwell(1.05, 4)).toBeGreaterThan(1);
    expect(dwell(0.5, 4)).toBeCloseTo(0.5, 5);
    expect(dwell(0.5, 4) - dwell(0.4, 4)).toBeGreaterThan(dwell(0.1, 4) - dwell(0, 4));
    expect(ride(0, 4).near).toBe(1);
    expect(ride(0.5 / 3, 4).near).toBeLessThan(0.1);
    expect(ride(0, 4).active).toBe(0);
  });

  it("drops from the top of a wall into a flat run, with chapter one at the top and the last on the floor", () => {
    const ps = [0, 1, 2, 3].map((i) => at(track, panelS(i)));
    // Heights only go down (y grows downward), chapter by chapter.
    for (let i = 1; i < 4; i++) expect(ps[i].y).toBeGreaterThan(ps[i - 1].y);
    // The start is a vertical wall, the end is level.
    expect(track[0].pitch).toBe(90);
    expect(ps[0].pitch).toBe(90);
    expect(ps[1].pitch).toBe(90);
    expect(ps[3].pitch).toBe(0);
    // Between them the slope eases off smoothly, never steepening again.
    for (let i = 1; i < track.length; i++) expect(track[i].pitch).toBeLessThanOrEqual(track[i - 1].pitch + 1e-9);
    // Straight on: no sideways turn or banking.
    expect(Math.max(...track.map((p) => Math.abs(p.yaw)))).toBe(0);
    expect(Math.max(...track.map((p) => Math.abs(p.bank)))).toBe(0);
    // Wall cards stand upright; floor cards lie on the track.
    expect(cardTilt(ps[0])).toBe(0);
    expect(cardTilt(ps[3])).toBe(90);
  });

  it("builds a ribbon of fixed width whose rails stay level with the track", () => {
    const ribbon = buildRibbon(track);
    expect(ribbon.l.length).toBe(track.length);
    for (const i of [0, 20, 60, 100]) {
      const w = Math.hypot(ribbon.r[i].x - ribbon.l[i].x, ribbon.r[i].y - ribbon.l[i].y, ribbon.r[i].z - ribbon.l[i].z);
      expect(w).toBeCloseTo(1000, 3);
      expect(Math.abs(ribbon.c[i].y - (ribbon.l[i].y + ribbon.r[i].y) / 2)).toBeLessThan(1e-6);
    }
  });

  it("looks straight across at the wall, and down at the floor", () => {
    const wall = camera(track, panelS(0));
    const floor = camera(track, panelS(3));
    expect(wall.look).toBeLessThan(20);
    expect(floor.look).toBeGreaterThan(60);
    const p = at(track, panelS(3));
    expect(floor.y).toBeLessThan(p.y - 300);
    expect(floor.z).toBeGreaterThan(p.z + 100);
    // No creeping zoom toward a chapter: the distance to the view target never changes.
    for (const sIn of [panelS(0), 1500, panelS(2), panelS(3)]) {
      const p = at(track, sIn);
      const c = camera(track, sIn);
      expect(Math.hypot(c.y - p.y, c.z - p.z)).toBeCloseTo(540, 3);
    }
    // The camera never goes upside down or sideways on the way.
    for (let i = 0; i <= 100; i++) {
      const c = camera(track, ride(i / 100, 4).s);
      expect(c.look).toBeGreaterThanOrEqual(0);
      expect(c.look).toBeLessThan(90);
      expect(Math.abs(c.roll)).toBe(0);
    }
  });
});

describe("Lifting a card", () => {
  it("lifts a chapter card off the track and lowers it again", () => {
    const { container } = render(<App />);
    const first = container.querySelectorAll(".fly-slab")[0];
    const btn = screen.getByRole("button", { name: /Lift the Evaluation card flat/ });
    expect(btn).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(btn);
    expect(first).toHaveClass("is-open");
    fireEvent.click(screen.getByRole("button", { name: /Lower the Evaluation card/ }));
    expect(first).not.toHaveClass("is-open");
    fireEvent.click(btn);
    fireEvent.keyDown(window, { key: "Escape" });
    expect(first).not.toHaveClass("is-open");
    // Clicking anywhere on the card lifts it, and the button does not undo that itself.
    fireEvent.click(screen.getByText(letter.chapters[0].body));
    expect(first).toHaveClass("is-open");
    fireEvent.click(screen.getByRole("heading", { level: 2, name: letter.chapters[0].title }));
    expect(first).not.toHaveClass("is-open");
    fireEvent.click(btn);
    expect(first).toHaveClass("is-open");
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
