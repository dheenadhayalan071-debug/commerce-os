/**
 * A ₹-lakh budget allocator. The lesson is the arithmetic of a deficit and the
 * direction of the multiplier — not a balanced-budget fantasy.
 */

export interface BudgetHead {
  id: string;
  label: string;
  max: number;
  multiplier: number;
  note: string;
}

export interface BudgetOutcome {
  spend: number;
  deficit: number;
  deficitPct: number;
  growthImpact: number;
  crowding: boolean;
}

export function budgetOutcome(revenue: number, allocations: Record<string, number>, heads: BudgetHead[]): BudgetOutcome {
  const spend = heads.reduce((sum, head) => sum + Math.min(head.max, Math.max(0, allocations[head.id] ?? 0)), 0);
  const growthImpact = heads.reduce(
    (sum, head) => sum + Math.min(head.max, Math.max(0, allocations[head.id] ?? 0)) * head.multiplier,
    0
  );
  // Positive means the government is borrowing to cover the gap.
  const deficit = Math.round((spend - revenue) * 10) / 10;
  return {
    spend: Math.round(spend * 10) / 10,
    deficit,
    deficitPct: revenue > 0 ? Math.round((deficit / revenue) * 1000) / 10 : 0,
    growthImpact: Math.round(growthImpact * 10) / 10,
    crowding: deficit > revenue * 0.06, // FRBM-ish ceiling: beyond ~6% of revenue you crowd out private credit
  };
}

export const BUDGET_HEADS: BudgetHead[] = [
  { id: "infra", label: "Roads & infrastructure", max: 40, multiplier: 1.7, note: "High multiplier, slow to arrive." },
  { id: "health", label: "Health & sanitation", max: 30, multiplier: 1.5, note: "Protects the workforce; pays back over decades." },
  { id: "edu", label: "Education & skilling", max: 30, multiplier: 1.6, note: "The slowest multiplier and the largest one." },
  { id: "subsidy", label: "Food & fertiliser subsidy", max: 35, multiplier: 0.9, note: "Reaches people today; little capacity built." },
  { id: "defence", label: "Defence", max: 25, multiplier: 0.8, note: "Non-discretionary, low multiplier." },
];
