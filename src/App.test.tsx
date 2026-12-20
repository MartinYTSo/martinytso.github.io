import { render, screen, within } from "@testing-library/react";
import App from "./App";
import { stepFromProgress } from "./components/Pipeline";
import { person, stages, work } from "./content";

describe("stepFromProgress", () => {
  it("starts on the overview", () => expect(stepFromProgress(0)).toBe(-1));
  it("reaches the last stage at the end", () => expect(stepFromProgress(1)).toBe(stages.length - 1));
  it("clamps values out of range", () => {
    expect(stepFromProgress(-3)).toBe(-1);
    expect(stepFromProgress(7)).toBe(stages.length - 1);
  });
  it("visits every stage once in order", () => {
    const seen = new Set<number>();
    for (let p = 0; p <= 1; p += 0.01) seen.add(stepFromProgress(p));
    expect([...seen]).toEqual([-1, ...stages.map((_, i) => i)]);
  });
});

describe("App", () => {
  it("shows the headline and role without WebGL", () => {
    render(<App />);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(person.headline);
  });

  it("lists every pipeline stage as a button", () => {
    render(<App />);
    const rail = screen.getByRole("navigation", { name: "Pipeline stages" });
    expect(within(rail).getAllByRole("button")).toHaveLength(stages.length);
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
  it("scrolls to a stage when its rail button is pressed", () => {
    const spy = vi.spyOn(window, "scrollTo").mockImplementation(() => {});
    render(<App />);
    fireEvent.click(screen.getByRole("button", { name: /Fusion/ }));
    expect(spy).toHaveBeenCalledTimes(1);
    spy.mockRestore();
  });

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
