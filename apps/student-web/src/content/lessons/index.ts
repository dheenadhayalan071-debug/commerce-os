import type { Lesson } from "../types";
import { ACCOUNTANCY_LESSONS } from "./accountancy";
import { BUSINESS_LESSONS } from "./business";
import { GENERAL_LESSONS } from "./general";

export const LESSONS: Lesson[] = [...ACCOUNTANCY_LESSONS, ...BUSINESS_LESSONS, ...GENERAL_LESSONS];

export const LESSON_BY_CHAPTER = Object.fromEntries(LESSONS.map((l) => [l.chapterId, l])) as Record<string, Lesson>;

export const lessonFor = (chapterId: string) => LESSON_BY_CHAPTER[chapterId] ?? null;

export const lessonCount = LESSONS.length;
