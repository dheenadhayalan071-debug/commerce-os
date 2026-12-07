import type { FlashcardDef } from "./types";
import { CHAPTERS } from "./chapters";
import { SUBJECT_BY_CODE } from "./subjects";

const cards = (
  subject: FlashcardDef["subject"],
  chapterId: string,
  pairs: [string, string][]
): FlashcardDef[] =>
  pairs.map(([front, back], i) => ({ id: `${chapterId}-fc${i + 1}`, subject, chapterId, front, back }));

export const FLASHCARDS: FlashcardDef[] = [
  ...cards("ACC", "acc-npo", [
    ["Difference between Receipts & Payments and Income & Expenditure", "R&P is cash-based and records capital + revenue items; I&E is accrual-based and records only revenue items."],
    ["Treatment of life membership fees", "Capitalised and added to the Capital Fund."],
    ["Subscription formula", "Received + Outstanding (closing) − Outstanding (opening) − Advance (opening) + Advance (closing)."],
    ["Consumables consumed", "Opening stock + Purchases − Closing stock."],
  ]),
  ...cards("ACC", "acc-partnership-basics", [
    ["Interest on partner's loan with no deed", "6% per annum, charged to P&L (not appropriation)."],
    ["Default profit-sharing ratio", "Equally, regardless of capital contribution."],
    ["Interest on drawings: average period, drawings at the beginning of each month", "6.5 months."],
    ["Guarantee of minimum profit: who bears the shortfall?", "The guaranteeing partner(s) in the agreed ratio."],
  ]),
  ...cards("ACC", "acc-admission", [
    ["Sacrificing ratio", "Old share − New share."],
    ["Goodwill brought in by a new partner is credited to", "The sacrificing partners in their sacrificing ratio."],
    ["Revaluation profit is shared by", "Old partners only, in the old ratio."],
    ["Where does a new partner's share of goodwill appear if not brought in cash?", "New partner's Capital A/c Dr · To Sacrificing Partners' Capital A/c."],
  ]),
  ...cards("ACC", "acc-share-capital", [
    ["Securities Premium is credited to", "Securities Premium Reserve — a capital receipt."],
    ["Forfeiture entry debits Share Capital by", "The called-up amount on the forfeited shares."],
    ["Is securities premium reversed on forfeiture?", "No — premium already received is not reversed."],
    ["Reissue discount limit", "Cannot exceed the amount forfeited on those shares."],
  ]),
  ...cards("ACC", "acc-debentures", [
    ["Debenture interest is", "A charge against profit, debited to the Statement of P&L."],
    ["DRR requirement", "25% of the nominal value of debentures outstanding (as applicable)."],
    ["DRI minimum investment", "At least 15% of debentures maturing during the year."],
    ["Redemption out of capital requires DRR?", "No."],
  ]),
  ...cards("ACC", "acc-analysis", [
    ["Quick ratio formula", "(Current assets − Inventory − Prepaid expenses) / Current liabilities."],
    ["Debt−equity ratio", "Long-term debt / Shareholders' funds."],
    ["Inventory turnover ratio", "Cost of revenue from operations / Average inventory."],
    ["Return on investment", "Net profit before interest, tax & dividend / Capital employed × 100."],
  ]),
  ...cards("BST", "bst-nature", [
    ["Meaning of management", "Getting things done through others to achieve organisational goals efficiently and effectively."],
    ["Efficiency vs effectiveness", "Efficiency is doing things at least cost; effectiveness is doing the right things on time."],
    ["Three levels of management", "Top, middle and supervisory."],
    ["Coordination is", "The essence of management — it runs through all functions."],
  ]),
  ...cards("BST", "bst-principles", [
    ["Taylor's four principles", "Science not rule of thumb; harmony not discord; cooperation not individualism; development of each person."],
    ["Unity of command", "One employee, one boss — avoids conflicting instructions."],
    ["Gang plank", "A shortcut in the scalar chain for emergencies."],
    ["Esprit de corps", "Team spirit — unity is strength."],
  ]),
  ...cards("BST", "bst-organising", [
    ["Elements of delegation", "Authority, responsibility and accountability."],
    ["Can accountability be delegated?", "No. It always remains with the superior."],
    ["Decentralisation is", "Systematic dispersal of decision-making authority to the lowest levels."],
    ["Functional structure suits", "Single-product firms with a stable environment."],
  ]),
  ...cards("BST", "bst-finance", [
    ["Trading on equity works when", "ROI > cost of debt."],
    ["Working capital", "Current assets − Current liabilities."],
    ["Three financial management decisions", "Investment, financing and dividend."],
    ["Objective of financial management", "Maximisation of shareholders' wealth."],
  ]),
  ...cards("BST", "bst-marketing", [
    ["Four Ps of marketing", "Product, price, place, promotion."],
    ["Skimming pricing", "High initial price to capture early adopters."],
    ["Penetration pricing", "Low initial price to build market share quickly."],
    ["Product life cycle stages", "Introduction, growth, maturity, decline."],
  ]),
  ...cards("ECO", "eco-national-income", [
    ["National income =", "NNP at factor cost."],
    ["GNP =", "GDP + Net factor income from abroad."],
    ["GDP deflator", "Nominal GDP / Real GDP × 100."],
    ["Which is excluded from national income?", "Transfer payments, second-hand sales, intermediate goods and illegal income."],
  ]),
  ...cards("ECO", "eco-money-banking", [
    ["Money multiplier", "1 / Legal reserve ratio (theoretical maximum)."],
    ["Repo rate", "Rate at which RBI lends short-term funds to commercial banks."],
    ["CRR", "Cash Reserve Ratio — the share of net demand and time liabilities kept with RBI."],
    ["M1 components", "Currency with public + demand deposits + other deposits with RBI."],
  ]),
  ...cards("ECO", "eco-income-employment", [
    ["Investment multiplier", "k = 1 / (1 − MPC) = 1 / MPS."],
    ["Equilibrium condition", "Planned AD = planned AS (equivalently S = I)."],
    ["Deficient demand causes", "Unemployment and deflationary gap."],
    ["Fiscal remedy for excess demand", "Reduce government expenditure and raise taxes."],
  ]),
  ...cards("ECO", "eco-budget", [
    ["Fiscal deficit", "Total expenditure − Total receipts excluding borrowings."],
    ["Primary deficit", "Fiscal deficit − Interest payments."],
    ["Revenue deficit", "Revenue expenditure − Revenue receipts."],
    ["Crowding out", "Government borrowing raising interest rates and reducing private investment."],
  ]),
  ...cards("ECO", "eco-lpg", [
    ["Three pillars of 1991 reforms", "Liberalisation, privatisation, globalisation."],
    ["1991 crisis trigger", "Forex reserves fell to about two weeks of imports."],
    ["Disinvestment is an example of", "Privatisation."],
    ["Major cost of the reforms", "Jobless growth and agrarian neglect."],
  ]),
  ...cards("APMAT", "apm-financial", [
    ["EMI formula", "P × i × (1+i)ⁿ / ((1+i)ⁿ − 1)."],
    ["GST on intra-state supply", "CGST + SGST (each half of the rate)."],
    ["Dividend yield", "Dividend / Market price × 100."],
    ["Future value of annuity", "A × ((1+i)ⁿ − 1) / i."],
  ]),
  ...cards("APMAT", "apm-inferential", [
    ["t-statistic", "(x̄ − μ) / (s / √n) with df = n − 1."],
    ["Chi-square statistic", "Σ (O − E)² / E."],
    ["Standard error of the mean", "σ / √n."],
    ["Correct conclusion when the statistic is inside the critical region", "Fail to reject H₀ — never 'accept H₀'."],
  ]),
  ...cards("MAT", "mat-determinants", [
    ["|adj A|", "|A|ⁿ⁻¹."],
    ["A⁻¹", "adj(A) / |A|, valid when |A| ≠ 0."],
    ["Area of a triangle (determinant form)", "½|x₁(y₂−y₃) + x₂(y₃−y₁) + x₃(y₁−y₂)|."],
  ]),
  ...cards("MAT", "mat-integrals", [
    ["ILATE order", "Inverse, Logarithmic, Algebraic, Trigonometric, Exponential."],
    ["∫ dx/(x²+a²)", "(1/a) tan⁻¹(x/a) + C."],
    ["∫₀ᵃ f(x) dx equals", "∫₀ᵃ f(a − x) dx."],
    ["∫ eˣ(f + f′) dx", "eˣ f(x) + C."],
  ]),
  ...cards("PED", "ped-yoga", [
    ["Asanas for obesity", "Vajrasana, Paschimottanasana, Ardha Matsyendrasana."],
    ["Asanas for asthma", "Bhujangasana, Ushtrasana, Matsyasana."],
    ["Anulom-Vilom benefits", "Balances the nervous system and reduces stress."],
    ["Vajrasana precaution", "Avoid with knee injury; sit on heels with an erect spine."],
  ]),
  ...cards("POL", "pol-bipolarity", [
    ["Glasnost and perestroika", "Openness/transparency and economic restructuring under Gorbachev."],
    ["Year the USSR disintegrated", "1991."],
    ["Successor state to the USSR", "Russia."],
    ["Consequence for the global order", "End of the Cold War and a unipolar moment for the US."],
  ]),
  ...cards("POL", "pol-intl-orgs", [
    ["UNSC composition", "5 permanent (veto) + 10 elected members."],
    ["India's UNSC claim rests on", "Representation of the global South and its contributions to peacekeeping."],
    ["IMF's core function", "Short-term balance-of-payments support and surveillance."],
  ]),
  ...cards("IP", "ip-sql", [
    ["WHERE vs HAVING", "WHERE filters rows before grouping; HAVING filters groups after aggregation."],
    ["Left join purpose", "Returns all rows from the left table plus matches — use for 'students with no record'."],
    ["COUNT(*) vs COUNT(col)", "COUNT(*) counts rows; COUNT(col) counts non-null values."],
    ["Order of evaluation", "FROM → WHERE → GROUP BY → HAVING → SELECT → ORDER BY."],
  ]),
  ...cards("IP", "ip-pandas-1", [
    ["loc vs iloc", "loc is label-based and inclusive; iloc is position-based and exclusive."],
    ["df.shape returns", "A tuple (rows, columns)."],
    ["Adding a column", "df['new'] = values."],
    ["Dropping a column", "df.drop('col', axis=1)."],
  ]),
  ...cards("ENG", "eng-writing", [
    ["Notice word limit", "About 50 words in box format."],
    ["Article structure", "Title, byline, three paragraphs, 120–150 words."],
    ["Formal invitation reply", "Three paragraphs: acknowledge, accept/decline, conclude."],
  ]),
];

/** Formula flashcards derived automatically from the chapter map. */
export const FORMULA_FLASHCARDS: FlashcardDef[] = CHAPTERS.flatMap((c) =>
  (c.formulas ?? []).map((f, i) => ({
    id: `${c.id}-formula${i + 1}`,
    subject: c.subject,
    chapterId: c.id,
    front: `${SUBJECT_BY_CODE[c.subject].short}: ${f.label}`,
    back: f.expr,
  }))
);

export const ALL_CARDS: FlashcardDef[] = [...FLASHCARDS, ...FORMULA_FLASHCARDS];
export const CARD_BY_ID = Object.fromEntries(ALL_CARDS.map((c) => [c.id, c])) as Record<string, FlashcardDef>;
