import type { Lesson } from "../types";

export const ACCOUNTANCY_LESSONS: Lesson[] = [
  {
    chapterId: "acc-npo",
    title: "Financial Statements of Not-for-Profit Organisations",
    updated: "2026-11-28",
    provenance: "CBSE Accountancy (055) · NCERT Part A · SQP 2026-27 aligned",
    markdown: `
## The exam pattern first

Not-for-Profit Organisations (NPOs) carry about **10 marks** and almost always include one 6-mark question — either preparing the Income & Expenditure Account from a Receipts & Payments Account, or computing subscription income. Master two things and this chapter is safe: **the accrual adjustments** and **the capitalisation rule**.

> **Core idea:** a hospital or school does not earn profit — it earns a *surplus*. So we never use "profit", "drawings" or "capital" language.

## The two statements

| Feature | Receipts & Payments A/c | Income & Expenditure A/c |
| --- | --- | --- |
| Basis | Cash | Accrual |
| Records | All receipts and payments, capital and revenue | Only revenue items |
| Opening balance | Cash / bank | Accumulated fund (surplus) |
| Closing balance | Cash / bank | Capital fund / accumulated fund |
| Purpose | Cash position | Performance (surplus or deficit) |

**Sequence in the paper:** prepare the Receipts & Payments first, post adjustments, then build Income & Expenditure, and finally the Balance Sheet.

## The four subscription cases

Subscription is the highest-frequency adjustment. Let it run through this table:

| Situation | Treatment | Effect |
| --- | --- | --- |
| Outstanding at end | Add to income | Asset in Balance Sheet |
| Outstanding at start | Deduct from income | Recovered this year, not income |
| Advance at start | Add to income (now earned) | Liability disappears |
| Advance at end | Deduct from income | Liability in Balance Sheet |

**Formula:** Subscription for the year = Amount received + Outstanding (closing) − Outstanding (opening) − Advance (opening) + Advance (closing).

## Capitalise vs recognise

- **Capitalise:** specific donations (building fund), life-membership fees, endowment.
- **Recognise as income:** general donations, entrance fees (unless stated), sale of old newspapers.

Consumables such as stationery and sports material follow: **Opening stock + Purchases − Closing stock = Amount consumed**.

## Balance sheet folding

Start with the opening capital fund. Add surplus (or subtract deficit), specific donations, life membership and interest capitalised. Then show assets: cash in hand, bank, stock of consumables, outstanding subscription, investments and fixed assets at book value.

## Working note discipline

Examiners award method marks even if the final surplus is wrong. Always show:

1. Subscription working note.
2. Consumables working note.
3. Capital fund working note.

That is three easy marks before the totals are even checked.
`,
  },
  {
    chapterId: "acc-partnership-basics",
    title: "Partnership Fundamentals — P&L Appropriation and Capital Accounts",
    updated: "2026-11-28",
    provenance: "CBSE Accountancy (055) · NCERT Part A · Partnership Act 1932 defaults",
    markdown: `
## What the examiner wants

A partnership question is not arithmetic — it is a **sequence test**. You must know exactly what goes into the Profit & Loss Appropriation Account, what belongs to the partners' capital accounts, and what stays in the P&L.

| Item | P&L (charge) | P&L Appropriation |
| --- | --- | --- |
| Partner's salary | — | ✔ |
| Interest on capital | — | ✔ |
| Interest on drawings | — | ✔ (credit) |
| Interest on partner's loan | ✔ (charge) | — |
| Commission to partner | — | ✔ |

> **Rule that decides 4-mark questions:** interest on a partner's *loan* is a charge against profit, so it is debited to P&L, never to the appropriation account.

## Defaults when there is no deed

1. Profits and losses shared **equally**.
2. **No** interest on capital, **no** salary or commission.
3. **6% per annum** interest on a partner's loan.
4. Interest on drawings is **not** charged.

## Interest on drawings — pick the right formula

| Drawing pattern | Average period |
| --- | --- |
| Beginning of every month | 6.5 months |
| End of every month | 5.5 months |
| Middle of every month | 6 months |
| Equal amounts in each quarter (start) | 7.5 months |
| Equal amounts in each quarter (end) | 4.5 months |

Interest = Total drawings × rate × average period ÷ 12.

## Capital vs current account

Use the **fixed capital method** when the question wants a Current Account column. All adjustments (salary, interest, share of profit, drawings) move through Current Account and the Capital Account stays untouched.

Use the **fluctuating capital method** when there is a single Capital Account column. Every adjustment hits Capital directly.

## Guarantee of minimum profit

If a partner is guaranteed a minimum, the shortfall is borne by the guaranteeing partner(s):

- Shortfall = Guaranteed amount − Actual share.
- Debit the guaranteeing partner's capital (in the agreed ratio) and credit the guaranteed partner.

## Common traps

- Calculating interest on capital on closing capital instead of **opening capital**.
- Forgetting to **credit** interest on drawings to the appropriation account.
- Showing partner's salary as an expense in P&L.
- Splitting the *loss* unequally when the deed is silent.

### Quick drill

X and Y share profits 3:2 with capitals ₹5,00,000 and ₹3,00,000. Interest on capital is 10% p.a.; Y is allowed a salary of ₹60,000; profit before these adjustments is ₹2,40,000. Prepare the appropriation account and state each partner's share.

*Expected:* interest 50,000 + 30,000; salary 60,000; divisible profit 1,00,000 split 60,000 / 40,000.
`,
  },
  {
    chapterId: "acc-admission",
    title: "Admission of a Partner — Goodwill, Revaluation and Capital Adjustment",
    updated: "2026-11-27",
    provenance: "CBSE Accountancy (055) · NCERT Part A · AS-26 goodwill treatment",
    markdown: `
## The four-step flow

Every admission question follows the same skeleton. Write the headings even before you compute — the structure itself earns marks.

1. **New profit-sharing ratio and sacrificing ratio.**
2. **Goodwill** brought in by the new partner and distributed to sacrificers.
3. **Revaluation account** for asset and liability changes.
4. **Capital adjustment** (cash or current account).

## Step 1 — Sacrificing ratio

Sacrificing ratio = Old share − New share. Only the partner who gives up a share receives goodwill.

> If the question says the new partner acquires his share "from A and B in the ratio 3:2", that ratio *is* the sacrificing ratio.

## Step 2 — Goodwill treatments

| Situation | Journal |
| --- | --- |
| Premium brought in cash and retained | Bank Dr · To Premium for Goodwill A/c |
| Premium brought in cash and withdrawn | Premium A/c Dr · To Partners' Capital A/c |
| Premium brought in kind (no cash) | New partner's Capital Dr · To Sacrificing Partners' Capital |
| Goodwill raised and written off | Goodwill A/c Dr · To Old Partners; then all partners Dr · To Goodwill |

Remember: the incoming partner is **never** credited with revaluation profit or with goodwill raised in the books.

## Step 3 — Revaluation account

Debit increases in liabilities and decreases in assets; credit the reverse. The resulting profit or loss is shared by the **old partners only** in the old ratio.

| Revaluation entry | Debit | Credit |
| --- | --- | --- |
| Increase in building | Building A/c | Revaluation A/c |
| Provision for doubtful debts created | Revaluation A/c | Provision A/c |
| Profit on revaluation | Revaluation A/c | Old partners' capital |

## Step 4 — Capital adjustment

Two versions appear in papers:

- **Adjust capitals in the new ratio using cash:** compute required capital, compare with existing, bring in or withdraw the difference.
- **Adjust through current accounts:** no cash moves; differences sit in Partners' Current Accounts.

If total capital is based on the new partner's contribution: Total capital = New partner's capital ÷ New partner's share.

## Marks strategy

- Show the sacrificing ratio as a working note (1 mark).
- Show the goodwill distribution table (1 mark).
- Ignore rounding differences — do not fight with ₹1.

### Practice prompt

A and B share 5:3. C is admitted for 1/5th, bringing ₹1,20,000 capital and ₹36,000 goodwill. Assets are revalued upward by ₹40,000. Compute the new ratio, the sacrificing ratio and pass the journal entries.
`,
  },
  {
    chapterId: "acc-share-capital",
    title: "Share Capital — Issue, Calls-in-Arrears, Forfeiture and Reissue",
    updated: "2026-11-26",
    provenance: "CBSE Accountancy (055) · NCERT Part B · Companies Act 2013",
    markdown: `
## Why this is a 6-mark favourite

Share capital tests whether you can separate **called-up capital**, **paid-up capital** and **reserve**. One error in the calls-in-arrears column and the balance sheet fails to tally — but the method marks still stand.

## The three price situations

| Issue | Entry for application/allotment money | Extra account |
| --- | --- | --- |
| At par | Bank Dr · To Share Capital | — |
| At premium | Bank Dr · To Share Capital · To Securities Premium | SPR is a capital receipt |
| At discount | Bank Dr · Discount on Issue Dr · To Share Capital | Discount is a capital loss |

## Calls-in-arrears and calls-in-advance

- **Calls-in-arrears** is deducted from subscribed capital to arrive at paid-up capital, and shown as a *contra* in the notes.
- **Calls-in-advance** is a liability until the call is made; the company may pay interest on it.

## Forfeiture: the golden rule

When a shareholder fails to pay a call, the company may forfeit the shares:

\`\`\`
Share Capital A/c              Dr  (called-up amount)
  To Share Forfeiture A/c              (amount already received)
  To Calls-in-Arrears A/c              (unpaid amount)
\`\`\`

Critical points:

1. **Securities premium already received is not reversed** on forfeiture (as per the Act).
2. If shares were issued at a premium and the premium was unpaid, the premium portion is also debited to Share Capital — this is the classic trap.
3. The forfeited amount is a *capital* account, not income.

## Reissue

\`\`\`
Bank A/c                       Dr  (amount received)
Share Forfeiture A/c           Dr  (discount on reissue)
  To Share Capital A/c                (called-up amount)
\`\`\`

Reissue discount cannot exceed the amount forfeited on those shares. The remaining balance in Share Forfeiture is transferred to **Capital Reserve**.

> Transfer only the *proportionate* forfeited amount when only part of the forfeited shares are reissued.

## Balance sheet presentation

Show under Shareholders' Funds:

- Authorised capital (note)
- Issued capital
- Subscribed capital: X shares of ₹10 each fully called up
- Less: Calls-in-arrears
- Add: Forfeited shares (amount originally paid up)

## Checklist before you close the answer

- Total of calls-in-arrears equals the unpaid amount per share × shares.
- Share Forfeiture balance after reissue equals the capital reserve.
- Securities premium appears only if actually received.
`,
  },
  {
    chapterId: "acc-debentures",
    title: "Debentures — Issue, DRR, DRI and Redemption",
    updated: "2026-11-25",
    provenance: "CBSE Accountancy (055) · NCERT Part B · Companies (Share Capital & Debentures) Rules",
    markdown: `
## The core distinction

A debenture is **borrowed capital**. Interest on debentures is a charge against profit, so it is debited to the Statement of Profit & Loss — never to the appropriation account.

## Issue routes

| Route | Entry highlight |
| --- | --- |
| For cash at par | Bank Dr · To Debentures |
| For cash at premium | Bank Dr · To Debentures · To Securities Premium |
| For consideration other than cash | Vendor Dr · To Debentures |
| As collateral security | No entry; disclose in notes |

## Redemption — three routes

1. **Out of profits (after creating DRR):** transfer to DRR, invest in DRI, then redeem.
2. **Out of capital:** no DRR needed; debit Debenture Redemption Fund/General Reserve.
3. **Purchase in open market:** own debentures can be cancelled or kept as investments.

| Requirement | Rule of thumb |
| --- | --- |
| DRR | 25% of nominal value of debentures outstanding (as applicable to listed companies) |
| DRI | At least 15% of debentures maturing in the year, invested in specified securities |
| Timing | DRR and DRI before redemption begins |

> The examiner looks for the *sequence*: transfer to DRR → invest in DRI → redeem → encash DRI.

## Interest entries

\`\`\`
Debenture Interest A/c         Dr  (expense)
  To Bank / Debenture Holders A/c

Statement of P&L               Dr
  To Debenture Interest A/c

TDS (if given)                 Dr  (Debenture holders A/c)
  To TDS Payable
\`\`\`

Interest is accrued for the full year even if debentures are issued mid-year, unless the question specifies pro-rata.

## Discount or premium on issue

- Discount on issue is written off against Securities Premium or Statement of P&L over the life of the debentures.
- Premium on issue is a capital receipt, transferred to Securities Premium Reserve.

## Exam drill

A company issued 20,000 9% debentures of ₹100 each at a premium of 5%, redeemable after five years. Compute the amount received, annual interest, DRR required and DRI investment.

*Expected:* ₹21,00,000 received; interest ₹1,80,000; DRR ₹5,00,000; DRI ₹75,000.
`,
  },
  {
    chapterId: "acc-analysis",
    title: "Ratio Analysis — Compute, Compare, Conclude",
    updated: "2026-11-28",
    provenance: "CBSE Accountancy (055) · NCERT Part B · SQP application-mark pattern",
    markdown: `
## How ratios are marked

Ratio questions give marks for three separate things: the **formula**, the **correct value**, and the **interpretation**. Never submit a bare number — a one-line comment is a mark.

## The ratio families

### Liquidity

| Ratio | Formula | Healthy reading |
| --- | --- | --- |
| Current ratio | Current assets / Current liabilities | 2:1 is a benchmark, not a rule |
| Quick ratio | (Current assets − Inventory − Prepaid) / Current liabilities | 1:1 |

### Solvency

| Ratio | Formula |
| --- | --- |
| Debt−equity | Long-term debt / Shareholders' funds |
| Proprietary ratio | Shareholders' funds / Total assets |
| Interest coverage | EBIT / Interest |

### Activity (turnover)

| Ratio | Formula |
| --- | --- |
| Inventory turnover | Cost of revenue from operations / Average inventory |
| Trade receivables turnover | Credit revenue / Average receivables |
| Trade payables turnover | Credit purchases / Average payables |
| Working capital turnover | Revenue / Working capital |

### Profitability

| Ratio | Formula |
| --- | --- |
| Gross profit ratio | Gross profit / Revenue × 100 |
| Operating ratio | (Cost of revenue + Operating expenses) / Revenue × 100 |
| Net profit ratio | Net profit after tax / Revenue × 100 |
| Return on investment | NOPAT / Capital employed × 100 |

## Interpretation language that scores

- "The current ratio has improved from 1.4:1 to 1.9:1, indicating **better short-term liquidity**, though it may also reflect **idle inventory**."
- "Debt−equity fell from 1.2:1 to 0.7:1, so financial risk is **lower** but the firm may be **under-leveraged**."
- "Inventory turnover dropped, meaning stock is **lying longer** and working capital is **blocked**."

## The one trap students miss

**Average** inventory and receivables require opening and closing balances. If opening balances are missing, use closing values and say so in the working note.

## Practice set

From the following, compute current ratio, quick ratio and debt−equity ratio:
Current assets ₹6,00,000 (including inventory ₹1,80,000 and prepaid ₹20,000); current liabilities ₹2,50,000; long-term debt ₹5,00,000; shareholders' funds ₹8,00,000.

*Expected:* current 2.4:1; quick 1.6:1; debt−equity 0.625:1.
`,
  },
];
