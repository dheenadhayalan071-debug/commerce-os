import { describe, expect, it } from "vitest";
import { CHAPTERS } from "@/content/chapters";
import { SUBJECTS } from "@/content/subjects";
import { QUESTIONS } from "@/content/questions";
import { compileExplainer, formatDuration, sceneAt } from "./scenes";

describe("explainer compiler", () => {
  it("compiles every chapter in the curriculum", () => {
    for (const chapter of CHAPTERS) {
      const script = compileExplainer(chapter);
      expect(script.scenes.length).toBeGreaterThanOrEqual(4);
      expect(script.duration).toBeGreaterThan(20);
    }
  });

  it("is deterministic — the same chapter yields the same film", () => {
    const chapter = CHAPTERS[0];
    expect(JSON.stringify(compileExplainer(chapter))).toBe(JSON.stringify(compileExplainer(chapter)));
  });

  it("never emits an empty headline, empty line, or the word undefined", () => {
    for (const chapter of CHAPTERS) {
      const script = compileExplainer(chapter, { subjectName: "Test" });
      for (const scene of script.scenes) {
        expect(scene.headline.trim().length).toBeGreaterThan(0);
        expect(scene.lines.length).toBeGreaterThan(0);
        for (const line of scene.lines) {
          expect(line.trim().length).toBeGreaterThan(0);
          expect(line).not.toMatch(/undefined|NaN|\[object/);
        }
        expect(scene.seconds).toBeGreaterThan(0);
      }
    }
  });

  it("adds a worked example only when a question exists", () => {
    const chapter = CHAPTERS.find((c) => QUESTIONS.some((q) => q.chapterId === c.id))!;
    const question = QUESTIONS.find((q) => q.chapterId === chapter.id);
    const withQ = compileExplainer(chapter, { question });
    expect(withQ.scenes.some((s) => s.kind === "example")).toBe(true);
    const without = compileExplainer(chapter);
    expect(without.scenes.some((s) => s.kind === "example")).toBe(false);
  });

  it("takes the subject accent", () => {
    const subject = SUBJECTS.find((s) => s.accent === "ochre")!;
    const chapter = CHAPTERS.find((c) => c.subject === subject.code)!;
    expect(compileExplainer(chapter, { accent: subject.accent }).accent).toBe("#b57a1d");
  });

  it("locates the playhead inside the right scene", () => {
    const script = compileExplainer(CHAPTERS[0]);
    const first = script.scenes[0];
    expect(sceneAt(script, 0).index).toBe(0);
    expect(sceneAt(script, first.seconds + 0.1).index).toBe(1);
    expect(sceneAt(script, script.duration).index).toBe(script.scenes.length - 1);
  });

  it("formats durations the way a video player does", () => {
    expect(formatDuration(75)).toBe("1:15");
    expect(formatDuration(9)).toBe("0:09");
  });
});
