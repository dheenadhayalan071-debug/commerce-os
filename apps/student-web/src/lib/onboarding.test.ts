import { describe, expect, it } from "vitest";
import { CHAPTERS } from "@/content/chapters";
import { diagnosticSize, runway, selectionSummary, subjectGroups } from "./onboarding";

describe("diagnostic size", () => {
  it("matches the paper blueprint", () => {
    expect(diagnosticSize(6)).toBe(30);
    expect(diagnosticSize(9)).toBe(36);
    expect(diagnosticSize(4)).toBe(20);
    expect(diagnosticSize(6, "quick")).toBe(18);
  });

  it("never returns an empty paper", () => {
    expect(diagnosticSize(0)).toBe(5);
  });
});

describe("selection summary", () => {
  it("drops codes that are not real subjects", () => {
    const s = selectionSummary(["ACC", "XXX", "BST"]);
    expect(s.codes).toEqual(["ACC", "BST"]);
    expect(s.count).toBe(2);
    expect(s.questions).toBe(10);
  });

  it("counts the chapters the selection actually covers", () => {
    const s = selectionSummary(["ACC", "BST"]);
    expect(s.chapters).toBe(CHAPTERS.filter((c) => c.subject === "ACC" || c.subject === "BST").length);
    expect(s.minutes).toBeGreaterThan(5);
  });
});

describe("runway", () => {
  const today = new Date("2027-01-01T09:00:00Z");

  it("calls a generous runway comfortable", () => {
    const r = runway({ examDate: "2027-03-01", dailyMinutes: 240, subjectCodes: ["ACC", "BST", "ECO", "ENG"], today });
    expect(r.daysLeft).toBeGreaterThan(50);
    expect(r.verdict).toBe("comfortable");
    expect(r.totalHours).toBeGreaterThan(200);
  });

  it("only counts the chapters in the student's own subjects", () => {
    const four = runway({ examDate: "2027-03-01", dailyMinutes: 120, subjectCodes: ["ACC", "BST", "ECO", "ENG"], today });
    const nine = runway({ examDate: "2027-03-01", dailyMinutes: 120, today });
    expect(four.chapters).toBeLessThan(nine.chapters);
    expect(four.passesPossible).toBeGreaterThan(nine.passesPossible);
  });

  it("calls too little time impossible, and says why", () => {
    const r = runway({ examDate: "2027-01-06", dailyMinutes: 45, today });
    expect(r.verdict).toBe("impossible");
    expect(r.message).toMatch(/cannot fit|raise|cut/i);
  });

  it("handles a date that has already passed", () => {
    const r = runway({ examDate: "2026-12-01", dailyMinutes: 180, today });
    expect(r.daysLeft).toBe(0);
    expect(r.totalHours).toBe(0);
    expect(r.message).toMatch(/passed/i);
  });

  it("scales hours with minutes and days", () => {
    const a = runway({ examDate: "2027-02-01", dailyMinutes: 60, today });
    const b = runway({ examDate: "2027-02-01", dailyMinutes: 180, today });
    expect(b.totalHours).toBe(a.totalHours * 3);
    expect(b.chaptersPerDay).toBeCloseTo(a.chaptersPerDay, 5);
  });
});

describe("subject groups", () => {
  it("splits the curriculum into core and optional without losing a subject", () => {
    const { core, optional } = subjectGroups();
    expect(core.length).toBe(4);
    expect(optional.length).toBe(5);
    expect(core.length + optional.length).toBe(9);
    expect(core.every((s) => s.core)).toBe(true);
  });
});
