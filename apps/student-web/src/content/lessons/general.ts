import type { Lesson } from "../types";

export const GENERAL_LESSONS: Lesson[] = [
  {
    chapterId: "eco-national-income",
    title: "National Income Aggregates Without the Confusion",
    updated: "2026-11-28",
    provenance: "CBSE Economics (030) · NCERT Macro Chapter 2",
    markdown: `
## One equation to rule the chapter

**NNP at FC = GDP at MP − Depreciation + Net Factor Income from Abroad − Net Indirect Taxes**

National income is NNP at **factor cost** — the sum of factor incomes earned by normal residents of a country in an accounting year.

## The aggregate family

| Aggregate | Meaning |
| --- | --- |
| GDP at MP | Market value of final goods produced within domestic territory |
| GNP at MP | GDP at MP + NFIA |
| NDP at MP | GDP at MP − Depreciation |
| NNP at FC | NDP at MP + NFIA − Net indirect taxes = National Income |
| GVA at MP | Value of output − Intermediate consumption |

> **Domestic territory** includes embassies, ships and aircraft of the country abroad. **Normal resident** relates to centre of interest, not citizenship.

## Three methods, one answer

1. **Value added (product):** sum of GVA at MP across sectors.
2. **Income:** compensation of employees + rent + interest + profit + mixed income.
3. **Expenditure:** C + I + G + (X − M).

All three must give the same total — if they don't, you have double counted.

## What is excluded

- Sale of second-hand goods (only broker's commission counts)
- Financial transactions (shares, bonds)
- Transfer payments (pensions, scholarships)
- Intermediate goods
- Illegal income
- Own-account production of services (self-consumed services)

## Real vs nominal

| Concept | Price used | Use |
| --- | --- | --- |
| Nominal GDP | Current prices | Value in today's money |
| Real GDP | Constant (base year) prices | True growth |

GDP deflator = (Nominal GDP ÷ Real GDP) × 100.

## Numerical that repeats

Given: GDP at MP ₹5,000 cr; depreciation ₹400 cr; NFIA ₹(−50) cr; net indirect taxes ₹600 cr. Find NNP at FC.

*NNP at FC = 5,000 − 400 − 50 − 600 = ₹3,950 cr.*

## Answer-writing tip

For 4-mark "distinguish" questions, use a two-column table with **basis / meaning** rows. For numericals, show the formula line before substitution — the formula itself earns a mark.
`,
  },
  {
    chapterId: "eco-money-banking",
    title: "Money and Banking — Multiplier and RBI Tools",
    updated: "2026-11-27",
    provenance: "CBSE Economics (030) · NCERT Macro Chapter 3",
    markdown: `
## Money supply measures

| Measure | Components |
| --- | --- |
| M1 | Currency with public + demand deposits + other deposits with RBI |
| M2 | M1 + savings deposits with post office banks |
| M3 | M1 + net time deposits with commercial banks |
| M4 | M3 + total post office deposits |

M1 is the most liquid; M3 is the broadest commonly used measure.

## Credit creation

Banks create credit by lending a fraction of deposits. The theoretical maximum:

**Money multiplier = 1 / Legal Reserve Ratio**

If CRR = 4%, the maximum multiplier is 25. In reality it is lower because of cash leakage and excess reserves.

## RBI instruments

| Tool | Type | Effect on liquidity |
| --- | --- | --- |
| Repo rate | Policy rate | ↑ repo → costlier credit → liquidity ↓ |
| Reverse repo | Absorption | ↑ reverse repo → banks park funds → liquidity ↓ |
| CRR | Reserve requirement | ↑ CRR → lending capacity ↓ |
| SLR | Statutory liquidity | ↑ SLR → funds into government securities |
| OMO | Open market operations | RBI sells securities → liquidity ↓ |
| Bank rate | Long-term lending | ↑ bank rate → credit costlier |

> **Remember:** repo is the rate at which RBI lends **to** banks; reverse repo is the rate at which RBI **absorbs** funds from banks.

## Quantitative vs qualitative tools

- Quantitative: CRR, SLR, repo, OMO, bank rate.
- Qualitative: margin requirements, moral suasion, credit rationing, direct action.

## Central bank functions

Currency issue, banker to government, banker's bank, lender of last resort, credit control, clearing house, foreign exchange custodian.

## Two-mark definitions

- **Money supply:** total stock of money held by the public at a point in time.
- **Credit multiplier:** the multiple by which commercial banks create credit from a given reserve.

## Common error

Do **not** include inter-bank deposits or currency held by banks in money supply — "public" excludes banks and the government.
`,
  },
  {
    chapterId: "eco-income-employment",
    title: "Determination of Income and the Multiplier",
    updated: "2026-11-28",
    provenance: "CBSE Economics (030) · NCERT Macro Chapter 4",
    markdown: `
## Equilibrium in one line

Equilibrium is where **planned aggregate demand = aggregate supply** (equivalently, planned saving = planned investment). At that point there is no unintended inventory change.

## The components

AD = C + I + G + (X − M). In a two-sector model, AD = C + I.

Consumption function: **C = c̄ + bY**, where c̄ is autonomous consumption and b = MPC.

## Propensities

| Concept | Formula |
| --- | --- |
| APC | C / Y |
| APS | S / Y |
| MPC | ΔC / ΔY |
| MPS | ΔS / ΔY |
| Relationship | MPC + MPS = 1 |

## Multiplier

**k = 1 / (1 − MPC) = 1 / MPS**

Meaning: a ₹100 crore increase in investment raises income by k × 100 crore. The multiplier is higher when MPC is higher.

### Worked example

MPC = 0.8, ΔI = ₹500 crore → k = 5 → ΔY = ₹2,500 crore.

The process is iterative: investment becomes income, part is consumed, becomes income again, and so on.

## Excess and deficient demand

| Situation | Meaning | Remedies |
| --- | --- | --- |
| Excess demand | AD > AS at full employment → inflation | ↓ government expenditure, ↑ taxes, ↑ repo, ↓ borrowing |
| Deficient demand | AD < AS → unemployment | ↑ government expenditure, ↓ taxes, ↓ repo, ↑ borrowing |

> The exam often asks for **three fiscal and three monetary measures**. Write them in two labelled lists — that alone is 3 marks.

## Diagram discipline

Draw AD-AS with income on the X-axis and expenditure on the Y-axis. Label the 45° line, the AD curve, the equilibrium point E, and the output level Y*. Marks are given for labels even if the explanation is thin.

## Investment and saving

At equilibrium: S = I. If planned saving exceeds planned investment, inventories pile up and firms cut output until balance returns.
`,
  },
  {
    chapterId: "eco-budget",
    title: "Government Budget — Deficits Decoded",
    updated: "2026-11-26",
    provenance: "CBSE Economics (030) · NCERT Macro Chapter 5",
    markdown: `
## What a budget is

A government budget is an **annual statement** of estimated receipts and expenditure for a financial year. Its objectives: reallocation of resources, redistribution of income, economic stability, and growth.

## Receipts and expenditure

| Type | Receipts | Expenditure |
| --- | --- | --- |
| Revenue | Taxes, fees, fines (no liability created) | Salaries, subsidies, interest (no asset created) |
| Capital | Borrowings, disinvestment, loans recovered | Building roads, repaying loans |

> Key test: revenue receipts **neither create a liability nor reduce an asset**. Capital receipts do one of the two.

## The deficit family

| Deficit | Formula | What it reveals |
| --- | --- | --- |
| Revenue deficit | Revenue expenditure − Revenue receipts | Borrowing for consumption |
| Fiscal deficit | Total expenditure − Total receipts excluding borrowings | Total borrowing requirement |
| Primary deficit | Fiscal deficit − Interest payments | Current year's fiscal stance |

Fiscal deficit is the **most important** — it equals total borrowing and drives debt.

## Financing the deficit

Borrowing from the public, RBI (deficit financing), external sources, or drawing down cash balances.

## Crowding out

Government borrowing raises interest rates and can **crowd out** private investment. That is why fiscal discipline matters.

## Types of budget

- Balanced: receipts = expenditure
- Surplus: receipts > expenditure (contractionary)
- Deficit: expenditure > receipts (expansionary)

## Numerical drill

Revenue receipts ₹1,200 cr; revenue expenditure ₹1,500 cr; capital receipts (non-debt) ₹200 cr; capital expenditure ₹600 cr; interest payments ₹150 cr.

- Revenue deficit = 300
- Fiscal deficit = (1,500 + 600) − (1,200 + 200) = 700
- Primary deficit = 700 − 150 = 550

## Answer tip

For "objectives of government budget" write **four** objectives with one line each. For deficit questions, always write the formula before the numbers.
`,
  },
  {
    chapterId: "eco-lpg",
    title: "1991 Reforms — Gains, Costs and the Exam Framing",
    updated: "2026-11-28",
    provenance: "CBSE Economics (030) · NCERT Indian Economic Development Chapter 3",
    markdown: `
## Why 1991 happened

- Fiscal deficit touched ~8.5% of GDP.
- Inflation near 17%.
- Foreign exchange reserves fell to about **two weeks of imports**.
- The Gulf War shock raised oil prices.

India approached the IMF and World Bank for a $7 billion loan and agreed to structural adjustment.

## The three pillars

| Reform | Meaning | Example |
| --- | --- | --- |
| Liberalisation | Remove unnecessary controls | Delicensing, deregulation |
| Privatisation | Reduce public sector role | Disinvestment in PSUs |
| Globalisation | Integrate with world economy | Tariff cuts, FDI liberalisation |

## Specific measures

- New Industrial Policy 1991: industrial licensing abolished for most industries.
- Public sector reserved only for strategic industries.
- Rupee devalued; current account convertibility (1994).
- MRTP Act relaxed, FERA replaced by FEMA.
- Import duties reduced; quantitative restrictions phased out.

## Gains

1. Higher GDP growth (from ~3.5% to 6–8%).
2. Services sector boom — IT, telecom, finance.
3. Strong forex reserves.
4. Rise of a large middle class.
5. Greater consumer choice and competition.

## Costs

1. **Jobless growth** — output grew faster than employment.
2. Agriculture neglected — public investment fell.
3. Small-scale industry exposed to competition.
4. Urban-rural and regional inequality widened.
5. Environment and labour standards under pressure.

## How to answer

Use the **balance sheet** format: 4 gains + 4 costs + a judgement line. Examiners reward the judgement: *"Reforms raised growth potential but distribution was uneven, so second-generation reforms must focus on human capital and agriculture."*

## 3-mark application

"Why is 1991 called a watershed year?" — because it marked a structural shift from a controlled, inward-looking economy to a market-led, outward-oriented one, with a new policy architecture that persisted.
`,
  },
  {
    chapterId: "apm-financial",
    title: "Financial Mathematics — EMI, Annuities and GST",
    updated: "2026-11-28",
    provenance: "CBSE Applied Mathematics (241) · 2026-27 Curriculum · Unit 8",
    markdown: `
## The three formulas you must not forget

1. **EMI** = P × i × (1 + i)ⁿ / ((1 + i)ⁿ − 1)
   - P = loan amount, i = monthly interest rate (annual ÷ 12 ÷ 100), n = number of months.
2. **Future value of annuity** = A × ((1 + i)ⁿ − 1) / i
3. **Compound amount** = P(1 + i)ⁿ

> EMI problems reward **setup**: convert the rate to a monthly decimal and count months carefully. A wrong i destroys everything after it.

## Worked EMI

Loan ₹5,00,000 at 12% p.a. for 5 years.

i = 0.12/12 = 0.01; n = 60; (1.01)⁶⁰ ≈ 1.8167.

EMI = 5,00,000 × 0.01 × 1.8167 / 0.8167 ≈ **₹11,122**.

Total payment = 11,122 × 60 ≈ ₹6,67,320 → interest ≈ ₹1,67,320.

## Shares and debentures

| Term | Meaning |
| --- | --- |
| Face value | Nominal value printed on the security |
| Market value | Price at which it trades |
| Dividend | Paid on face value by companies |
| Interest | Paid on debentures, usually fixed |
| Dividend yield | Dividend ÷ Market price × 100 |

If a share of face value ₹10 is bought at ₹120 and earns a 15% dividend: dividend = ₹1.50, yield = 1.25%.

## GST

- **Intra-state:** CGST + SGST (each half of the rate).
- **Inter-state:** IGST (full rate).
- Input tax credit reduces the net payable: GST payable = output tax − ITC.

> If the question says "trader in Delhi sells to a buyer in Delhi at 18%", split it into 9% + 9%. If the buyer is in Mumbai, use 18% IGST.

## Sinking fund and annuity due

- Sinking fund: periodic deposits to accumulate a target amount.
- Annuity due: payments at the **beginning** of each period, so multiply the ordinary annuity value by (1 + i).

## Marks strategy

Write the formula, substitute values, then compute. Even with an arithmetic slip you keep 60% of the marks for a correct method.
`,
  },
  {
    chapterId: "apm-inferential",
    title: "Inferential Statistics — t-test and Chi-Square",
    updated: "2026-11-27",
    provenance: "CBSE Applied Mathematics (241) · 2026-27 Curriculum · Unit 6",
    markdown: `
## The logic of hypothesis testing

1. State **H₀** (no difference / no association).
2. State **H₁** (the claim).
3. Choose the test and significance level (usually 5%).
4. Compute the test statistic.
5. Compare with the critical value.
6. Conclude in context.

> Never write "H₀ is accepted". Write "we **fail to reject** H₀" — that is the correct statistical language and examiners notice it.

## Standard error and t-test

**SE of mean = s / √n** (use σ if population SD is given).

**t = (x̄ − μ) / (s / √n)**, degrees of freedom = n − 1.

| Decision | Rule |
| --- | --- |
| Two-tailed, 5% | Reject H₀ if \\|t\\| > t-critical |
| One-tailed | Compare in the direction of H₁ |

### Worked example

Sample of 16 students, mean 72, s = 8. Test H₀: μ = 70 at 5%.

t = (72 − 70) / (8/4) = 1.0. Critical t₁₅ at 5% (two-tailed) ≈ 2.131. Since 1.0 < 2.131, we fail to reject H₀ — no significant difference.

## Chi-square goodness of fit

**χ² = Σ (O − E)² / E**, df = n − 1 (or (r−1)(c−1) for a contingency table).

- Compare with the critical value at the given df and level.
- If χ² > critical, reject H₀ → there **is** an association/difference.

## Sampling concepts

| Term | Meaning |
| --- | --- |
| Population | Complete set of units |
| Sample | Subset used for inference |
| Parameter | Population measure |
| Statistic | Sample measure |
| Sampling error | Difference between statistic and parameter |

## Common mistakes

- Forgetting to divide by √n.
- Using n instead of n − 1 for degrees of freedom.
- Concluding "H₀ is true" rather than "not rejected".
- Ignoring the direction of a one-tailed test.

## Practice

A die is rolled 120 times with frequencies 15, 22, 25, 18, 20, 20. Test fairness at 5% (critical χ²₅ = 11.07). *Expected: χ² ≈ 3.6 → fair.*
`,
  },
  {
    chapterId: "mat-integrals",
    title: "Integrals — Recognition Patterns and Speed",
    updated: "2026-11-26",
    provenance: "CBSE Mathematics (041) · NCERT Chapter 7",
    markdown: `
## The recognition table

| Pattern | Method |
| --- | --- |
| ∫ f′(x)/f(x) dx | ln\\|f(x)\\| + C |
| ∫ f′(x)·[f(x)]ⁿ dx | [f(x)]ⁿ⁺¹/(n+1) + C |
| Product of two functions | By parts (ILATE) |
| Rational function | Partial fractions |
| √(a² − x²), √(a² + x²) | Trigonometric substitution |
| Quadratic denominator | Complete the square |

## Standard results worth memorising

- ∫ dx/(x² + a²) = (1/a) tan⁻¹(x/a) + C
- ∫ dx/√(a² − x²) = sin⁻¹(x/a) + C
- ∫ dx/(x² − a²) = (1/2a) ln|(x − a)/(x + a)| + C
- ∫ eˣ(f(x) + f′(x)) dx = eˣ f(x) + C

## By parts

**∫u v dx = u∫v dx − ∫(u′ ∫v dx) dx**, with ILATE order:

Inverse → Logarithmic → Algebraic → Trigonometric → Exponential.

Choose u as the first function appearing in ILATE.

## Definite integral properties (worth 4 marks)

1. ∫₀ᵃ f(x) dx = ∫₀ᵃ f(a − x) dx
2. ∫₋ᵃᵃ f(x) dx = 2∫₀ᵃ f(x) dx if f is even, 0 if odd
3. ∫₀²ᵃ f(x) dx = ∫₀ᵃ f(x) dx + ∫₀ᵃ f(2a − x) dx
4. ∫ₐᵇ f(x) dx = ∫ₐᵇ f(a + b − x) dx

Property 1 solves most "hard-looking" trigonometric definite integrals. When the limits are 0 to π/2, try it first.

## Partial fractions quick guide

| Denominator | Split |
| --- | --- |
| (x−a)(x−b) | A/(x−a) + B/(x−b) |
| (x−a)² | A/(x−a) + B/(x−a)² |
| (x² + b²) | (Ax + B)/(x² + b²) |

## Exam tempo

- 2-mark integrals: substitution, standard forms.
- 3-mark: by parts or partial fractions.
- 5-mark: definite integral with properties.

Always add **+ C** for indefinite integrals — a silent but real mark loss.

## Drill

Evaluate ∫ x eˣ dx. *Answer: x eˣ − eˣ + C.*
Evaluate ∫₀^(π/2) sin x/(sin x + cos x) dx. *Answer: π/4 (use property 1).*
`,
  },
  {
    chapterId: "ped-yoga",
    title: "Yoga and Lifestyle — Asanas That Carry Marks",
    updated: "2026-11-25",
    provenance: "CBSE Physical Education (048) · 2026-27 Curriculum · Unit 3",
    markdown: `
## Yoga as a lifestyle

Yoga is a **way of life** — physical postures (asana), breath control (pranayama), meditation and ethical discipline. For board answers, always connect the asana to the **lifestyle disease** it addresses.

## The high-yield asana table

| Lifestyle disease | Asanas | Benefit |
| --- | --- | --- |
| Obesity | Vajrasana, Paschimottanasana, Ardha Matsyendrasana | Improve digestion, mobilise fat |
| Diabetes | Vajrasana, Mandukasana, Paschimottanasana | Stimulate pancreas, regulate sugar |
| Asthma | Bhujangasana, Ushtrasana, Matsyasana | Expand chest, improve lung capacity |
| Hypertension | Shavasana, Sukhasana, Anulom-Vilom | Calm the nervous system |
| Back pain | Bhujangasana, Tadasana, Makarasana | Strengthen and align the spine |
| Stress | Shavasana, Viparita Karani, meditation | Lower cortisol, improve sleep |

> In 5-mark answers, name the asana, state the **method in 3 steps**, then give **two benefits** — that is the CBSE marking split.

## Procedure example: Vajrasana

1. Kneel on the mat with knees together and toes pointing back.
2. Sit back on the heels, spine erect, palms on knees.
3. Breathe normally, hold 5–10 minutes.

*Benefits:* improves digestion, strengthens thigh muscles, relieves stiffness.

## Precautions

- Avoid inversions with high blood pressure or neck injury.
- Do not force a stretch; flexibility develops over weeks.
- Practise on an empty stomach, ideally in the morning.
- People with hernia or recent surgery should avoid deep forward bends.

## Pranayama

| Type | Effect |
| --- | --- |
| Anulom-Vilom | Balances nervous system |
| Bhastrika | Energises, improves lung capacity |
| Kapalbhati | Cleanses, strengthens abdomen |
| Bhramari | Calms, reduces anxiety |

## Answer template for 5 marks

Definition → asana 1 with method and benefit → asana 2 with method and benefit → precaution → closing line on lifestyle. Keep it under 150 words.

## Common mistake

Students list ten asanas without methods. Two asanas **with methods** score more than ten names.
`,
  },
  {
    chapterId: "pol-bipolarity",
    title: "The End of Bipolarity — USSR to 15 Republics",
    updated: "2026-11-27",
    provenance: "CBSE Political Science (028) · NCERT Contemporary World Politics Ch 1",
    markdown: `
## The Soviet system

After 1917, the USSR built a **state-owned, centrally planned** economy with a one-party system. It became a superpower — first in space, nuclear parity with the US — but the system carried structural flaws.

| Feature | Consequence |
| --- | --- |
| State ownership | No price signals, inefficiency |
| Central planning | Bureaucratic delays |
| One-party rule | No dissent, no feedback |
| Heavy industry focus | Consumer goods shortage |
| Nationalities policy | Latent secessionism |

## Gorbachev's reforms

- **Glasnost** — openness, relaxation of censorship.
- **Perestroika** — restructuring of the economy.
- Democratisation and the end of the monopoly of the Communist Party.

Reforms intended to save the system ended up **accelerating its collapse**: loosening control released nationalist and democratic pressures.

## Disintegration (1991)

Causes:

1. Economic stagnation and shortages.
2. Rising nationalism in the republics.
3. Gorbachev's reforms weakening party control.
4. The August 1991 coup and the rise of Yeltsin.

Consequences:

- 15 independent republics; Russia as successor state.
- End of the Cold War; US became the sole superpower.
- "Shock therapy" — rapid privatisation and inflation in Russia.
- NATO and EU expansion eastwards.
- Ethnic conflicts (Chechnya, Nagorno-Karabakh).

## How to write a 6-mark answer

Use three headings: **causes → process → consequences**, with two points each. Add one specific fact per heading (e.g., "the August 1991 coup", "Commonwealth of Independent States").

## 4-mark distinction

"Capitalist vs socialist economy" — ownership, price mechanism, profit motive, role of the state. A four-row table is the fastest full-mark answer.

## Cartoon questions

If a cartoon shows a falling statue of Lenin, the answer is about the collapse of communist legitimacy. Describe what you see, then interpret.
`,
  },
  {
    chapterId: "ip-sql",
    title: "SQL for the Board Exam — Query Patterns That Repeat",
    updated: "2026-11-28",
    provenance: "CBSE Informatics Practices (065) · NCERT Ch 3 · MySQL/PostgreSQL syntax",
    markdown: `
## Clause order (evaluation, not writing)

FROM → WHERE → GROUP BY → HAVING → SELECT → ORDER BY → LIMIT

Writing order is SELECT first, but the database evaluates FROM first. That explains why you cannot use a SELECT alias in WHERE.

## The six query shapes

1. **Projection + filter**
   \\\`SELECT name, marks FROM student WHERE marks > 80;\\\`
2. **Aggregate**
   \\\`SELECT AVG(marks) FROM student WHERE class = 12;\\\`
3. **Group + filter**
   \\\`SELECT dept, COUNT(*) FROM emp GROUP BY dept HAVING COUNT(*) > 5;\\\`
4. **Sort + limit**
   \\\`SELECT * FROM student ORDER BY marks DESC LIMIT 3;\\\`
5. **Join**
   \\\`SELECT s.name, c.course FROM student s JOIN course c ON s.cid = c.cid;\\\`
6. **Sub-query**
   \\\`SELECT name FROM student WHERE marks > (SELECT AVG(marks) FROM student);\\\`

## Aggregate functions

| Function | Returns |
| --- | --- |
| COUNT(*) | Rows including nulls |
| COUNT(col) | Non-null values only |
| SUM, AVG | Numeric totals |
| MIN, MAX | Extremes |
| ROUND(x, n) | Rounds to n decimals |

## WHERE vs HAVING

- WHERE filters **rows before grouping**; cannot use aggregates.
- HAVING filters **groups after aggregation**.

## Joins

| Join | Returns |
| --- | --- |
| INNER | Only matching rows |
| LEFT | All left rows + matches |
| RIGHT | All right rows + matches |
| FULL | All rows from both |

> If a question asks for "all students including those who have not enrolled", use **LEFT JOIN**. This is the most common trap in the paper.

## Null handling

- \\\`IS NULL\\\` and \\\`IS NOT NULL\\\` are correct; \\\`= NULL\\\` never matches.
- \\\`IFNULL(col, 0)\\\` or \\\`COALESCE\\\` substitute values.
- \\\`DISTINCT\\\` removes duplicate rows.

## String and date functions

UPPER/LOWER, LENGTH, SUBSTR, CONCAT, INSTR, TRIM; CURDATE(), NOW(), YEAR(), MONTH(), DATEDIFF().

## Practice set

Write queries for: (a) names of students scoring above the class average; (b) department-wise average salary where average > 40,000; (c) students who have never borrowed a book.

*(c) requires LEFT JOIN with a NULL check — the classic 3-marker.*
`,
  },
  {
    chapterId: "ip-pandas-1",
    title: "Pandas I — Series and DataFrame Operations",
    updated: "2026-11-27",
    provenance: "CBSE Informatics Practices (065) · NCERT Ch 1 · Pandas 2.x",
    markdown: `
## Series vs DataFrame

| Feature | Series | DataFrame |
| --- | --- | --- |
| Dimensions | 1-D | 2-D |
| Axis labels | Index only | Index + columns |
| Creation | \\\`pd.Series([1,2,3])\\\` | \\\`pd.DataFrame({...})\\\` |
| Access | \\\`s[0]\\\`, \\\`s.loc[label]\\\` | \\\`df['col']\\\`, \\\`df.loc[r,c]\\\` |

## Creating a DataFrame

\\\`\\\`\\\`python
import pandas as pd
df = pd.DataFrame({
    "roll": [1, 2, 3],
    "name": ["Aarav", "Diya", "Kabir"],
    "marks": [88, 92, 79]
})
\\\`\\\`\\\`

From a CSV: \\\`df = pd.read_csv("students.csv")\\\`.

## Inspecting structure

| Method | Returns |
| --- | --- |
| df.head(n) | First n rows |
| df.tail(n) | Last n rows |
| df.shape | (rows, columns) |
| df.size | rows × columns |
| df.columns | Column labels |
| df.index | Row labels |
| df.dtypes | Data types |
| df.info() | Types + non-null counts |
| df.describe() | Summary statistics |

## Selecting data

- Column: \\\`df["marks"]\\\`
- Multiple columns: \\\`df[["name", "marks"]]\\\`
- Label-based rows: \\\`df.loc[0:2]\\\`
- Position-based: \\\`df.iloc[0:2]\\\`
- Condition: \\\`df[df["marks"] > 80]\\\`

> \\\`loc\\\` includes the end label; \\\`iloc\\\` excludes the end position. This distinction is examined almost every year.

## Modifying

\\\`\\\`\\\`python
df["grade"] = ["A", "A", "B"]        # add column
df["marks"] = df["marks"] + 5        # update column
df.drop("grade", axis=1, inplace=True)  # drop column
df.drop(1, axis=0)                   # drop row by index
\\\`\\\`\\\`

## Iteration and sorting

\\\`for i, row in df.iterrows():\\\` gives index and row Series. \\\`df.sort_values("marks", ascending=False)\\\` gives a ranked view.

## 3-mark patterns

1. Write code to display the last three rows: \\\`print(df.tail(3))\\\`.
2. Write code to add a column "total" = marks + bonus.
3. Write code to display names of students scoring above 90.

Always use the column names given in the question — the examiner checks them literally.
`,
  },
];
