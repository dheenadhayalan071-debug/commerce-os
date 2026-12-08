import { describe, expect, it } from "vitest";
import { CHAPTERS } from "@/content/chapters";
import { chapterStats } from "./analytics";
import { buildJourney, journeyProgress } from "./journey";

const noStats = {};

const withCompleted = (ids: string[]) =>
  chapterStats(
    [],
    CHAPTERS.map((c) => ({ chapter_key: c.id, completed: ids.includes(c.id) })),
    []
  );

describe("journey", () => {
  it("limits the units and nodes it shows", () => {
    const units = buildJourney(noStats, ["ACC", "BST", "ECO"], { perUnit: 3, maxUnits: 2 });
    expect(units).toHaveLength(2);
    expect(units.every((u) => u.nodes.length === 3)).toBe(true);
  });

  it("puts the weakest subject first", () => {
    const stats = withCompleted(["acc-npo", "acc-admission", "acc-share-capital"]);
    const units = buildJourney(stats, ["ACC", "BST"], { maxUnits: 2 });
    expect(units[0].code).toBe("BST");
    expect(units[1].code).toBe("ACC");
  });

  it("marks completed nodes done, the first open node current and the rest next", () => {
    const stats = withCompleted(["acc-npo", "acc-partnership-basics", "acc-admission"]);
    const [unit] = buildJourney(stats, ["ACC"], { perUnit: 5 });
    const states = unit.nodes.map((n) => n.state);
    expect(states.filter((s) => s === "done").length).toBeGreaterThan(0);
    expect(states.filter((s) => s === "current")).toHaveLength(1);
    // current always comes after done nodes
    const firstOpen = unit.nodes.findIndex((n) => n.state === "current");
    expect(unit.nodes.slice(0, firstOpen).every((n) => n.state === "done")).toBe(true);
  });

  it("shows the highest-mark chapters first", () => {
    const [unit] = buildJourney(noStats, ["ACC"], { perUnit: 3 });
    const marks = unit.nodes.map((n) => n.marks);
    expect([...marks].sort((a, b) => b - a)).toEqual(marks);
  });

  it("counts progress across the shown units", () => {
    const stats = withCompleted(["acc-npo", "bst-nature"]);
    const units = buildJourney(stats, ["ACC", "BST"], { maxUnits: 2 });
    const progress = journeyProgress(units);
    expect(progress.done).toBe(2);
    expect(progress.total).toBe(
      CHAPTERS.filter((c) => c.subject === "ACC" || c.subject === "BST").length
    );
    expect(progress.pct).toBeGreaterThan(0);
    expect(progress.currentNode).not.toBeNull();
  });
});
