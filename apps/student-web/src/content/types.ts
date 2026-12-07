export type SubjectCode = "ACC" | "BST" | "ECO" | "ENG" | "APMAT" | "MAT" | "PED" | "POL" | "IP";

export type Accent = "brand" | "ochre" | "plum" | "sky" | "rose";

export interface Subject {
  code: SubjectCode;
  cbseCode: string;
  name: string;
  short: string;
  tagline: string;
  accent: Accent;
  core: boolean;
  group: "Core" | "Mathematics" | "Elective";
  marks: { theory: number; practical?: number; internal?: number; total: number };
  durationMinutes: number;
  papers: { syllabus: string; ncert: string; sqp: string };
  pattern: { section: string; marks: number; detail: string }[];
  skills: string[];
}

export interface Chapter {
  id: string;
  subject: SubjectCode;
  no: number;
  title: string;
  marks: number;
  minutes: number;
  summary: string;
  keyPoints: string[];
  traps?: string[];
  formulas?: { label: string; expr: string }[];
  hasLesson?: boolean;
  part?: string;
}

export type QuestionType = "mcq" | "assertion" | "case" | "short" | "long";

export interface Question {
  id: string;
  subject: SubjectCode;
  chapterId: string;
  type: QuestionType;
  marks: number;
  difficulty: "easy" | "medium" | "hard";
  prompt: string;
  options?: string[];
  correctIndex?: number;
  answer: string;
  explanation?: string;
  source: string;
}

export interface FlashcardDef {
  id: string;
  subject: SubjectCode;
  chapterId: string;
  front: string;
  back: string;
}

export interface ResourceItem {
  id: string;
  subject: SubjectCode | "GEN";
  title: string;
  type: "Syllabus" | "Textbook" | "Sample Paper" | "Marking Scheme" | "Question Bank" | "Video" | "Practice" | "Formula Sheet";
  url: string;
  org: string;
  session: string;
  note?: string;
}

export interface Lesson {
  chapterId: string;
  title: string;
  updated: string;
  provenance: string;
  markdown: string;
}
