/** EMI arithmetic, to the paisa. Sliders feel like play; the amortisation is real. */

export interface LoanRow {
  month: number;
  opening: number;
  interest: number;
  principal: number;
  closing: number;
}

const r2 = (n: number) => Math.round(n * 100) / 100;

export function emi(principal: number, annualRatePct: number, months: number) {
  const r = annualRatePct / 12 / 100;
  if (r === 0) return r2(principal / months);
  const factor = Math.pow(1 + r, months);
  return r2((principal * r * factor) / (factor - 1));
}

export function schedule(principal: number, annualRatePct: number, months: number): LoanRow[] {
  const r = annualRatePct / 12 / 100;
  const pay = emi(principal, annualRatePct, months);
  const rows: LoanRow[] = [];
  let opening = principal;
  for (let month = 1; month <= months; month++) {
    const interest = r2(opening * r);
    let principalPart = r2(pay - interest);
    if (month === months) principalPart = r2(opening);
    const closing = Math.max(0, r2(opening - principalPart));
    rows.push({ month, opening: r2(opening), interest, principal: principalPart, closing });
    opening = closing;
    if (opening <= 0) break;
  }
  return rows;
}

export function summarise(principal: number, annualRatePct: number, months: number) {
  const rows = schedule(principal, annualRatePct, months);
  const totalPayment = r2(rows.reduce((s, row) => s + row.interest + row.principal, 0));
  const totalInterest = r2(rows.reduce((s, row) => s + row.interest, 0));
  return { emi: emi(principal, annualRatePct, months), rows, totalPayment, totalInterest, months: rows.length };
}

/**
 * The month where cumulative principal repaid finally overtakes cumulative interest
 * paid. In a 20-year home loan this is often past the halfway mark — which is the
 * single most useful thing a student can feel from an amortisation table.
 */
export function crossoverMonth(rows: LoanRow[]) {
  let interest = 0;
  let principal = 0;
  for (const row of rows) {
    interest += row.interest;
    principal += row.principal;
    if (principal > interest) return row.month;
  }
  return null;
}
