export type SimId = "exchange" | "pit" | "loan" | "ledger" | "budget";

export interface SimMission {
  id: string;
  title: string;
  /** What the student must actually do — checkable, not aspirational. */
  goal: string;
}

export interface SimDef {
  id: SimId;
  chapterId: string;
  title: string;
  blurb: string;
  teaches: string[];
  missions: SimMission[];
}

/**
 * Five simulators, five chapters, and no pretending. A chapter is on this list only
 * when the mechanic being simulated is the thing the chapter is marked on.
 */
export const SIMS: SimDef[] = [
  {
    id: "exchange",
    chapterId: "bst-financial-markets",
    title: "The exchange floor",
    blurb:
      "A working limit order book. Place orders, watch them match, and find out on paper why T+1 exists.",
    teaches: [
      "Price-time priority decides who fills first, not who shouts loudest.",
      "A market order takes what is there — that gap is slippage.",
      "Circuit limits freeze a price so a panic cannot become a collapse.",
      "T+1 settlement means the shares you buy today are not yours to sell today.",
    ],
    missions: [
      { id: "filled", title: "Get filled", goal: "Place a limit buy inside the book and get a fill at or below your price." },
      { id: "slippage", title: "Measure slippage", goal: "Buy 200 shares at market and measure the average price you actually paid." },
      { id: "circuit", title: "Hit the circuit", goal: "Try to trade outside today's price band and read the rejection." },
      { id: "settle", title: "Prove T+1", goal: "Buy, try to sell the same day, then settle and sell." },
    ],
  },
  {
    id: "pit",
    chapterId: "eco-rural",
    title: "The price floor",
    blurb:
      "Set a price and see what the market does. Above the clearing price you get a surplus — which is exactly what a minimum support price creates.",
    teaches: [
      "Equilibrium is the one price where what buyers want equals what sellers bring.",
      "A price above it does not create demand; it creates unsold stock.",
      "A tax on sellers shifts supply, not demand — and both sides pay part of it.",
    ],
    missions: [
      { id: "clear", title: "Find the clearing price", goal: "Land within ₹1 of the equilibrium and see the market clear." },
      { id: "surplus", title: "Make a surplus", goal: "Push the price high enough to create a surplus of 50 units." },
      { id: "tax", title: "Levy a tax", goal: "Add a ₹10 tax and state who ends up paying it." },
    ],
  },
  {
    id: "loan",
    chapterId: "bst-finance",
    title: "The EMI machine",
    blurb:
      "Every rupee of interest, month by month, for the life of a loan. Move the sliders and watch the crossover.",
    teaches: [
      "EMI is flat; the split inside it is not.",
      "Early payments are mostly interest — that is why prepaying early saves so much.",
      "Total interest can approach the principal on a long tenure.",
    ],
    missions: [
      { id: "crossover", title: "Find the crossover", goal: "Find the month where principal repayment overtakes interest." },
      { id: "halve", title: "Halve the tenure", goal: "Cut the tenure in half and note how much interest disappears." },
    ],
  },
  {
    id: "ledger",
    chapterId: "acc-partnership-basics",
    title: "The posting drill",
    blurb:
      "Seven partnership transactions, one P&L Appropriation Account, and no mercy on which side each entry belongs.",
    teaches: [
      "Interest on capital is an appropriation, not an expense.",
      "Drawings never touch the P&L — they reduce the partner's account.",
      "Every entry has two sides, and both must be right for the mark.",
    ],
    missions: [
      { id: "six", title: "Post six correctly", goal: "Get six of the seven entries right in one run." },
      { id: "all", title: "Post all seven", goal: "Post every entry correctly without a retry." },
    ],
  },
  {
    id: "budget",
    chapterId: "eco-budget",
    title: "The budget table",
    blurb:
      "Spend ₹100 lakh across five heads and find out what your deficit actually costs. Every head has a different multiplier.",
    teaches: [
      "A deficit is spending minus revenue — the sign matters.",
      "Multipliers differ by head; a rupee on roads is not a rupee on subsidy.",
      "Borrowing beyond a point crowds out private credit.",
    ],
    missions: [
      { id: "balance", title: "Balance it", goal: "Allocate everything without exceeding revenue." },
      { id: "multiplier", title: "Maximise the multiplier", goal: "Get growth impact above 45 on a ₹100 budget." },
      { id: "deficit", title: "Run a 6% deficit", goal: "Provoke the crowding-out warning and read why." },
    ],
  },
];

export const SIM_BY_CHAPTER: Record<string, SimDef> = Object.fromEntries(SIMS.map((s) => [s.chapterId, s]));

export function simForChapter(chapterId: string): SimDef | null {
  return SIM_BY_CHAPTER[chapterId] ?? null;
}

/* ------------------------------------------------------------------ */
/*  Ledger drill data                                                   */
/* ------------------------------------------------------------------ */

export interface LedgerAccount {
  id: string;
  label: string;
}

export const LEDGER_ACCOUNTS: LedgerAccount[] = [
  { id: "bank", label: "Cash / Bank A/c" },
  { id: "capital-ravi", label: "Ravi's Capital A/c" },
  { id: "capital-sita", label: "Sita's Capital A/c" },
  { id: "drawings-ravi", label: "Ravi's Drawings A/c" },
  { id: "interest-capital", label: "Interest on Capital A/c" },
  { id: "interest-drawings", label: "Interest on Drawings A/c" },
  { id: "salary", label: "Salary to Partner A/c" },
  { id: "commission", label: "Commission to Partner A/c" },
  { id: "pl-app", label: "Profit & Loss Appropriation A/c" },
];

export interface LedgerEntry {
  id: string;
  narration: string;
  debit: string;
  credit: string;
  why: string;
}

export const LEDGER_ENTRIES: LedgerEntry[] = [
  {
    id: "capital-in",
    narration: "Ravi brings ₹1,00,000 into the firm as capital.",
    debit: "bank",
    credit: "capital-ravi",
    why: "The firm receives an asset and owes it back to Ravi as capital — debit what comes in, credit the partner.",
  },
  {
    id: "interest-on-capital",
    narration: "Interest on capital allowed to Ravi, ₹6,000.",
    debit: "interest-capital",
    credit: "capital-ravi",
    why: "Interest on capital is an appropriation of profit, not a business expense — it increases what the firm owes Ravi.",
  },
  {
    id: "drawings",
    narration: "Ravi withdraws ₹10,000 for personal use.",
    debit: "drawings-ravi",
    credit: "bank",
    why: "Drawings reduce the partner's claim. It never appears in the P&L.",
  },
  {
    id: "interest-on-drawings",
    narration: "Interest charged on Ravi's drawings, ₹300.",
    debit: "capital-ravi",
    credit: "interest-drawings",
    why: "Charging the partner reduces their account, and the charge itself is income to the firm.",
  },
  {
    id: "salary",
    narration: "Salary allowed to partner Sita, ₹5,000.",
    debit: "salary",
    credit: "capital-sita",
    why: "Partner's salary is an appropriation, debited to the appropriation account, not to wages.",
  },
  {
    id: "commission",
    narration: "Commission allowed to partner Ravi, ₹2,000.",
    debit: "commission",
    credit: "capital-ravi",
    why: "Same shape as salary: an appropriation credited to the partner's account.",
  },
  {
    id: "profit-share",
    narration: "Ravi's share of the year's profit transferred, ₹20,000.",
    debit: "pl-app",
    credit: "capital-ravi",
    why: "The appropriation account is closed out to the partners' capital accounts in the agreed ratio.",
  },
];
