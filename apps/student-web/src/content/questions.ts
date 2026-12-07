import type { Question } from "./types";

const SRC = "CBSE SQP pattern 2026-27";

const m = (
  id: string,
  subject: Question["subject"],
  chapterId: string,
  difficulty: Question["difficulty"],
  prompt: string,
  options: string[],
  correctIndex: number,
  explanation: string,
  source = SRC
): Question => ({
  id,
  subject,
  chapterId,
  type: "mcq",
  marks: 1,
  difficulty,
  prompt,
  options,
  correctIndex,
  answer: options[correctIndex],
  explanation,
  source,
});

const s = (
  id: string,
  subject: Question["subject"],
  chapterId: string,
  type: Question["type"],
  marks: number,
  difficulty: Question["difficulty"],
  prompt: string,
  answer: string,
  explanation?: string,
  source = SRC
): Question => ({ id, subject, chapterId, type, marks, difficulty, prompt, answer, explanation, source });

export const QUESTIONS: Question[] = [
  /* ------------------------------- ACCOUNTANCY ------------------------------- */
  m("acc-q1", "ACC", "acc-npo", "easy", "Life membership fees received by a Not-for-Profit Organisation are normally:", ["Credited to Income & Expenditure A/c", "Capitalised and added to Capital Fund", "Shown as a liability", "Ignored"], 1, "Life membership fees are a capital receipt and are added to the capital fund."),
  m("acc-q2", "ACC", "acc-npo", "medium", "Subscription outstanding at the end of the year is:", ["Deducted from subscription income", "Added to subscription income and shown as an asset", "Shown as a liability", "Added to capital fund"], 1, "Accrual basis: outstanding subscription is income of the year and a current asset."),
  m("acc-q3", "ACC", "acc-partnership-basics", "medium", "In the absence of a partnership deed, interest on a partner's loan is allowed at:", ["5% p.a.", "6% p.a.", "9% p.a.", "No interest"], 1, "The Partnership Act 1932 prescribes 6% p.a. on a partner's loan when the deed is silent."),
  m("acc-q4", "ACC", "acc-partnership-basics", "easy", "Which account is prepared to distribute salary, interest on capital and share of profit?", ["Profit & Loss A/c", "Profit & Loss Appropriation A/c", "Trading A/c", "Capital A/c"], 1, "Appropriation account distributes profit among partners; these items are not charges against profit."),
  m("acc-q5", "ACC", "acc-admission", "medium", "Goodwill brought in by an incoming partner is credited to:", ["All partners in the new ratio", "Sacrificing partners in the sacrificing ratio", "The incoming partner", "Old partners equally"], 1, "Only partners who sacrifice a share of profit are compensated."),
  m("acc-q6", "ACC", "acc-admission", "hard", "A and B share profits 3:2. C is admitted for 1/5th share which he acquires equally from A and B. The new ratio is:", ["3:2:1", "2:2:1", "5:3:2", "3:3:1"], 2, "A gives 1/10 → 3/5 − 1/10 = 1/2; B gives 1/10 → 2/5 − 1/10 = 3/10; C = 1/5. Ratio = 5:3:2."),
  m("acc-q7", "ACC", "acc-share-capital", "medium", "Securities Premium received on issue of shares is credited to:", ["Statement of P&L", "Securities Premium Reserve", "Share Capital", "General Reserve"], 1, "It is a capital receipt and is shown under Reserves & Surplus."),
  m("acc-q8", "ACC", "acc-share-capital", "hard", "X applied for 2,000 shares of ₹10 each at a premium of ₹2, paid application ₹3 (including premium) and failed to pay the first call of ₹4. Shares forfeited. Share Capital will be debited by:", ["₹20,000", "₹12,000", "₹8,000", "₹6,000"], 0, "Forfeiture debits the called-up amount: 2,000 × ₹10 = ₹20,000. The premium already received is not reversed."),
  m("acc-q9", "ACC", "acc-debentures", "medium", "Debenture interest is:", ["Appropriated from profits", "A charge against profits", "Paid only if profits exist", "Debited to DRR"], 1, "Interest is a contractual obligation, hence a charge against profit."),
  m("acc-q10", "ACC", "acc-debentures", "easy", "Debenture Redemption Reserve is created out of:", ["Share capital", "Profits", "Securities premium", "Debenture proceeds"], 1, "DRR is created out of divisible profits before redemption."),
  m("acc-q11", "ACC", "acc-analysis", "medium", "Current assets ₹6,00,000; inventory ₹1,50,000; prepaid ₹30,000; current liabilities ₹2,10,000. Quick ratio is:", ["2.86:1", "2.00:1", "1.29:1", "1.43:1"], 1, "(6,00,000 − 1,50,000 − 30,000) / 2,10,000 = 2.0:1."),
  m("acc-q12", "ACC", "acc-analysis", "medium", "Which ratio measures the ability of a firm to pay long-term obligations?", ["Current ratio", "Quick ratio", "Debt−equity ratio", "Inventory turnover"], 2, "Solvency ratios such as debt−equity measure long-term financial risk."),
  s("acc-q13", "ACC", "acc-partnership-basics", "long", 6, "hard", "A and B are partners sharing profits 3:2 with capitals of ₹4,00,000 and ₹2,00,000. The deed allows interest on capital @ 10% p.a. and a salary of ₹48,000 p.a. to B. Profit before these adjustments is ₹1,60,000. Prepare the Profit & Loss Appropriation Account.", "Interest on capital: A ₹40,000, B ₹20,000. Salary to B ₹48,000. Total appropriation ₹1,08,000. Divisible profit = ₹52,000 → A ₹31,200, B ₹20,800.", "Appropriation question — show the account and a working note for divisible profit."),
  s("acc-q14", "ACC", "acc-npo", "long", 6, "hard", "From the following, compute subscription income for 2026-27: subscription received ₹3,20,000; outstanding at beginning ₹18,000; outstanding at end ₹24,000; advance at beginning ₹6,000; advance at end ₹10,000.", "Subscription income = 3,20,000 + 24,000 − 18,000 − 6,000 + 10,000 = ₹3,30,000.", "Apply the four-case subscription formula; show each adjustment separately."),

  /* ------------------------------ BUSINESS STUDIES ------------------------------ */
  m("bst-q1", "BST", "bst-nature", "easy", "Which of the following is NOT a characteristic of management?", ["Goal-oriented", "All-pervasive", "Rigid process", "Group activity"], 2, "Management is dynamic and continuous, not rigid."),
  m("bst-q2", "BST", "bst-nature", "medium", "Coordination is best described as:", ["A separate function of management", "The essence of management", "A level of management", "An objective of management"], 1, "Coordination runs through all functions and levels — it is the essence of management."),
  m("bst-q3", "BST", "bst-principles", "medium", "Functional foremanship is a technique of:", ["Fayol", "Taylor", "Maslow", "Herzberg"], 1, "Taylor proposed eight functional specialists under a foreman."),
  m("bst-q4", "BST", "bst-principles", "easy", "Which principle states that an employee should receive orders from only one superior?", ["Unity of direction", "Unity of command", "Scalar chain", "Esprit de corps"], 1, "Unity of command prevents conflicting instructions."),
  m("bst-q5", "BST", "bst-organising", "medium", "Accountability in an organisation:", ["Can be delegated", "Cannot be delegated", "Is optional", "Flows downward"], 1, "Authority may be delegated and responsibility assigned, but accountability always remains with the superior."),
  m("bst-q6", "BST", "bst-organising", "medium", "A company producing four unrelated product lines should adopt:", ["Functional structure", "Divisional structure", "Matrix structure", "Flat structure"], 1, "Divisional structure gives product focus and accountability."),
  m("bst-q7", "BST", "bst-directing", "easy", "According to Maslow, which need comes immediately after safety needs?", ["Esteem", "Social", "Physiological", "Self-actualisation"], 1, "The order is physiological → safety → social → esteem → self-actualisation."),
  m("bst-q8", "BST", "bst-controlling", "medium", "Management by exception means:", ["Controlling every deviation", "Attending only to significant deviations", "Ignoring standards", "Delegating control"], 1, "It frees managers from routine review by focusing on exceptions beyond tolerance limits."),
  m("bst-q9", "BST", "bst-finance", "medium", "Trading on equity benefits shareholders when:", ["ROI < cost of debt", "ROI > cost of debt", "ROI = cost of debt", "Debt is zero"], 1, "Debt magnifies earnings only when returns exceed the interest cost."),
  m("bst-q10", "BST", "bst-financial-markets", "easy", "Treasury bills are issued by:", ["Commercial banks", "Reserve Bank of India", "SEBI", "Companies"], 1, "T-bills are short-term money market instruments issued by the RBI on behalf of the Government."),
  m("bst-q11", "BST", "bst-marketing", "medium", "Selling a new product at a high initial price is called:", ["Penetration pricing", "Skimming pricing", "Value pricing", "Psychological pricing"], 1, "Skimming targets early adopters willing to pay a premium."),
  m("bst-q12", "BST", "bst-consumer", "medium", "The three-tier consumer redressal machinery does NOT include:", ["District Commission", "State Commission", "National Commission", "Supreme Court"], 3, "The Act provides District, State and National Commissions; appeals may go to the Supreme Court but it is not part of the machinery."),
  s("bst-q13", "BST", "bst-nature", "short", 4, "medium", "\"Management is both a science and an art.\" Explain.", "Science because it has a systematised body of knowledge and principles; art because it requires personalised application, creativity and practice. Conclude that management blends both.", "Structure: 2 points for science, 2 for art, 1 conclusion."),
  s("bst-q14", "BST", "bst-marketing", "long", 6, "hard", "A firm selling organic skincare products wants to expand. Explain any four elements of the marketing mix it should decide, with an example for each.", "Product (organic certification, packaging), Price (premium value-based pricing), Place (selective distribution through pharmacies and D2C), Promotion (influencer education + sampling). Link each to the organic positioning.", "6 marks = four elements × 1.5 marks; application to the case is essential."),

  /* --------------------------------- ECONOMICS --------------------------------- */
  m("eco-q1", "ECO", "eco-national-income", "medium", "NNP at factor cost is also known as:", ["GDP at market price", "National income", "Personal income", "Disposable income"], 1, "National income = NNP at FC = sum of factor incomes of normal residents."),
  m("eco-q2", "ECO", "eco-national-income", "medium", "Which of the following is a transfer payment?", ["Salary of a teacher", "Old age pension", "Rent received", "Interest on a loan"], 1, "Pension is a transfer payment and is excluded from national income."),
  m("eco-q3", "ECO", "eco-money-banking", "medium", "If CRR is 5%, the theoretical money multiplier is:", ["5", "10", "20", "25"], 2, "Multiplier = 1/0.05 = 20."),
  m("eco-q4", "ECO", "eco-money-banking", "easy", "Which of the following is a qualitative instrument of credit control?", ["Repo rate", "CRR", "Moral suasion", "Open market operations"], 2, "Moral suasion is selective/qualitative; the others are quantitative."),
  m("eco-q5", "ECO", "eco-income-employment", "medium", "If MPC = 0.75, the investment multiplier is:", ["2", "3", "4", "5"], 2, "k = 1/(1 − 0.75) = 4."),
  m("eco-q6", "ECO", "eco-income-employment", "medium", "Deficient demand leads to:", ["Inflation", "Unemployment", "Balance of payments surplus", "Excess reserves"], 1, "AD below full-employment output leaves resources idle."),
  m("eco-q7", "ECO", "eco-budget", "medium", "Fiscal deficit equals:", ["Revenue expenditure − Revenue receipts", "Total expenditure − Total receipts excluding borrowings", "Fiscal deficit − Interest payments", "Capital expenditure − Capital receipts"], 1, "It measures the total borrowing requirement of the government."),
  m("eco-q8", "ECO", "eco-bop", "easy", "Balance of trade is the difference between:", ["Exports and imports of goods", "Exports and imports of goods and services", "Current and capital account", "Receipts and payments"], 0, "Balance of trade covers visible goods only."),
  m("eco-q9", "ECO", "eco-lpg", "medium", "The 1991 crisis was triggered mainly by:", ["Oil surplus", "Foreign exchange reserves falling to two weeks of imports", "High exports", "Deflation"], 1, "Reserves could finance barely two weeks of imports, forcing IMF conditionality."),
  m("eco-q10", "ECO", "eco-lpg", "medium", "Disinvestment of PSUs is an example of:", ["Liberalisation", "Privatisation", "Globalisation", "Nationalisation"], 1, "Transferring ownership/control to the private sector is privatisation."),
  m("eco-q11", "ECO", "eco-human-capital", "easy", "Which is NOT a source of human capital formation?", ["Education", "Health expenditure", "Migration", "Depreciation"], 3, "Depreciation is a physical capital concept."),
  m("eco-q12", "ECO", "eco-environment", "medium", "The tragedy of the commons refers to:", ["Overuse of common property resources", "Underuse of public goods", "Excessive regulation", "Balanced growth"], 0, "Individual incentives deplete shared resources."),
  s("eco-q13", "ECO", "eco-national-income", "long", 6, "hard", "Explain the value-added method of estimating national income. State any two precautions.", "Value added = value of output − intermediate consumption, summed across all producing units. Precautions: avoid double counting, exclude second-hand sales and transfer payments, impute self-consumed output.", "6 marks: 3 for method, 2 for precautions, 1 for example."),
  s("eco-q14", "ECO", "eco-lpg", "long", 6, "medium", "\"The 1991 reforms raised growth but not employment.\" Evaluate.", "Discuss liberalisation, privatisation and globalisation; gains in GDP, services, forex; costs of jobless growth, agricultural neglect, inequality; conclude with second-generation reform priorities.", "Use a gains/costs balance and end with a judgement line."),

  /* ----------------------------- APPLIED MATHEMATICS ----------------------------- */
  m("apm-q1", "APMAT", "apm-numbers", "medium", "15 ≡ 3 (mod 4) because:", ["4 divides 15 + 3", "4 divides 15 − 3", "3 divides 15", "15 is prime"], 1, "a ≡ b (mod m) when m divides (a − b); 12 is divisible by 4."),
  m("apm-q2", "APMAT", "apm-numerical", "medium", "A boat travels 24 km downstream in 2 hours and returns in 3 hours. Speed of the stream is:", ["1 km/h", "2 km/h", "3 km/h", "4 km/h"], 1, "Downstream 12, upstream 8 → stream = (12 − 8)/2 = 2 km/h."),
  m("apm-q3", "APMAT", "apm-numerical", "medium", "The angle between the hands of a clock at 3:30 is:", ["75°", "85°", "80°", "70°"], 0, "|30×3 − 5.5×30| = |90 − 165| = 75°."),
  m("apm-q4", "APMAT", "apm-matrices", "easy", "A square matrix A is singular if:", ["|A| = 1", "|A| = 0", "A = Aᵀ", "A² = I"], 1, "A singular matrix has no inverse because its determinant is zero."),
  m("apm-q5", "APMAT", "apm-calculus", "medium", "If TC = 2q² + 10q + 50, marginal cost at q = 5 is:", ["20", "30", "40", "50"], 1, "MC = 4q + 10 = 30 at q = 5."),
  m("apm-q6", "APMAT", "apm-probability", "medium", "For a binomial distribution with n = 10, p = 0.4, the mean is:", ["2.4", "4", "6", "0.24"], 1, "Mean = np = 4; variance = npq = 2.4."),
  m("apm-q7", "APMAT", "apm-inferential", "medium", "Degrees of freedom for a single-sample t-test with 16 observations is:", ["16", "15", "14", "17"], 1, "df = n − 1 = 15."),
  m("apm-q8", "APMAT", "apm-index", "medium", "Fisher's ideal index is the:", ["Arithmetic mean of Laspeyres and Paasche", "Geometric mean of Laspeyres and Paasche", "Simple average of prices", "Weighted average of quantities"], 1, "Fisher's index = √(L × P)."),
  m("apm-q9", "APMAT", "apm-financial", "hard", "EMI on ₹2,00,000 at 12% p.a. for 2 years is closest to (i = 0.01/month):", ["₹9,410", "₹9,880", "₹8,880", "₹10,200"], 0, "EMI = 2,00,000 × 0.01 × (1.01)²⁴/((1.01)²⁴ − 1) ≈ ₹9,415."),
  m("apm-q10", "APMAT", "apm-financial", "medium", "For an intra-state sale of ₹10,000 at 18% GST, the CGST is:", ["₹1,800", "₹900", "₹360", "₹1,620"], 1, "CGST = SGST = 9% of ₹10,000 = ₹900."),
  s("apm-q11", "APMAT", "apm-inferential", "long", 5, "hard", "A sample of 25 bulbs has mean life 1,180 hours with s = 90 hours. Test at 5% whether the population mean is 1,200 hours (critical t₂₄ = 2.064).", "t = (1180 − 1200)/(90/5) = −1.111. |t| = 1.111 < 2.064 → fail to reject H₀; no significant difference.", "Write H₀, H₁, statistic, critical value, conclusion."),
  s("apm-q12", "APMAT", "apm-calculus", "long", 5, "medium", "The demand function is p = 100 − 2q. Find total revenue, marginal revenue and the output at which revenue is maximised.", "TR = 100q − 2q²; MR = 100 − 4q; MR = 0 → q = 25; check MR′ < 0 for maximum.", "Differentiate TR and set MR to zero."),

  /* --------------------------------- MATHEMATICS --------------------------------- */
  m("mat-q1", "MAT", "mat-relations", "medium", "The number of equivalence relations on the set {1, 2, 3} containing (1,2) is:", ["1", "2", "3", "4"], 1, "Partitions with 1 and 2 together: {1,2,3} and {1,2}{3} → 2 relations."),
  m("mat-q2", "MAT", "mat-inverse-trig", "easy", "sin⁻¹(1/2) + cos⁻¹(1/2) equals:", ["π/2", "π/3", "π/6", "π"], 0, "sin⁻¹x + cos⁻¹x = π/2 for x ∈ [−1, 1]."),
  m("mat-q3", "MAT", "mat-determinants", "easy", "If A is a 3×3 matrix with |A| = 4, then |adj A| is:", ["4", "16", "64", "12"], 1, "|adj A| = |A|ⁿ⁻¹ = 4² = 16."),
  m("mat-q4", "MAT", "mat-continuity", "medium", "f(x) = |x| at x = 0 is:", ["Continuous but not differentiable", "Differentiable but not continuous", "Neither", "Both"], 0, "Left and right derivatives differ (−1 and 1) but the function is continuous."),
  m("mat-q5", "MAT", "mat-aod", "medium", "The function f(x) = x³ − 3x is increasing on:", ["(−1, 1)", "(−∞, −1) ∪ (1, ∞)", "(0, ∞)", "(−∞, 0)"], 1, "f′(x) = 3x² − 3 > 0 for |x| > 1."),
  m("mat-q6", "MAT", "mat-integrals", "medium", "∫ eˣ (sin x + cos x) dx equals:", ["eˣ sin x + C", "eˣ cos x + C", "eˣ (sin x − cos x) + C", "−eˣ cos x + C"], 0, "Use ∫eˣ(f + f′) = eˣf with f = sin x."),
  m("mat-q7", "MAT", "mat-diff-eq", "medium", "Order and degree of (d²y/dx²)³ + (dy/dx)² + y = 0 are:", ["2 and 3", "3 and 2", "2 and 2", "1 and 3"], 0, "Highest derivative is second order; its power is 3."),
  m("mat-q8", "MAT", "mat-vectors", "medium", "If a·b = 0 and both are non-zero, the vectors are:", ["Parallel", "Perpendicular", "Collinear", "Equal"], 1, "Zero dot product means cos θ = 0, so θ = 90°."),
  m("mat-q9", "MAT", "mat-3d", "medium", "The direction cosines of a line satisfy:", ["l + m + n = 1", "l² + m² + n² = 1", "lmn = 1", "l² − m² + n² = 1"], 1, "The sum of squares of direction cosines is always 1."),
  m("mat-q10", "MAT", "mat-lpp", "easy", "The optimal value of a linear programming problem with a bounded feasible region occurs at:", ["The centre", "A corner point", "Any interior point", "The origin"], 1, "Corner-point theorem: the optimum lies at a vertex of the feasible polygon."),

  /* ------------------------------ PHYSICAL EDUCATION ------------------------------ */
  m("ped-q1", "PED", "ped-trends", "easy", "Khelo India is associated with:", ["Sports infrastructure and talent identification", "Only Olympic funding", "Academic curriculum", "Sports equipment manufacturing"], 0, "Khelo India funds grassroots talent and infrastructure."),
  m("ped-q2", "PED", "ped-olympism", "easy", "The Olympic motto is:", ["Citius, Altius, Fortius", "Mens sana in corpore sano", "Fair play first", "Unity in diversity"], 0, "Faster, Higher, Stronger."),
  m("ped-q3", "PED", "ped-yoga", "medium", "Which asana is most useful for managing diabetes?", ["Vajrasana", "Shavasana", "Bhujangasana", "Tadasana"], 0, "Vajrasana improves digestion and is linked with pancreatic stimulation."),
  m("ped-q4", "PED", "ped-test-measurement", "medium", "BMI of 26.5 indicates:", ["Underweight", "Normal", "Overweight", "Obese"], 2, "BMI 25–29.9 is classified as overweight."),
  m("ped-q5", "PED", "ped-anatomy", "medium", "Cardiac output equals:", ["Stroke volume × heart rate", "Heart rate / stroke volume", "Blood pressure × pulse", "Stroke volume + heart rate"], 0, "CO = SV × HR, roughly 5 L/min at rest."),
  m("ped-q6", "PED", "ped-biomechanics", "easy", "A pair of scissors is an example of which class of lever?", ["First", "Second", "Third", "Fourth"], 0, "The fulcrum lies between the load and effort."),
  m("ped-q7", "PED", "ped-psychology", "medium", "The inverted-U hypothesis relates performance to:", ["Arousal", "Height", "Age", "Nutrition"], 0, "Performance peaks at moderate arousal."),
  m("ped-q8", "PED", "ped-training", "medium", "Which is NOT a principle of training?", ["Overload", "Progression", "Specificity", "Uniformity"], 3, "Training is individualised and progressive, never uniform."),
  s("ped-q9", "PED", "ped-yoga", "short", 5, "medium", "Explain the procedure and benefits of Bhujangasana for asthma patients.", "Lie prone, palms beside chest, raise the torso with inhalation, hold, release. Benefits: chest expansion, lung capacity, spinal flexibility. Precaution: avoid with hernia or pregnancy.", "Method (3) + benefits (2) is the CBSE split."),
  s("ped-q10", "PED", "ped-training", "long", 5, "medium", "What is doping? Explain any three harmful effects and two preventive measures.", "Use of prohibited performance-enhancing substances; effects on liver, heart, hormones and psychological dependence; prevention via WADA testing, education and strict penalties.", "Definition 1 mark, effects 3, prevention 1."),

  /* ------------------------------ POLITICAL SCIENCE ------------------------------ */
  m("pol-q1", "POL", "pol-bipolarity", "medium", "Glasnost refers to:", ["Economic restructuring", "Openness and transparency", "Military expansion", "Collectivisation"], 1, "Gorbachev's policy of openness."),
  m("pol-q2", "POL", "pol-bipolarity", "medium", "The Soviet Union disintegrated in:", ["1989", "1990", "1991", "1992"], 2, "December 1991."),
  m("pol-q3", "POL", "pol-centres", "medium", "ASEAN's decision-making is based on:", ["Majority voting", "Consensus", "Weighted voting", "Veto power"], 1, "ASEAN follows consultation and consensus."),
  m("pol-q4", "POL", "pol-intl-orgs", "easy", "The number of permanent members of the UN Security Council is:", ["5", "10", "15", "20"], 0, "China, France, Russia, UK and USA."),
  m("pol-q5", "POL", "pol-security", "medium", "Human security primarily focuses on:", ["Border defence", "Protection of individuals from hunger, disease and repression", "Nuclear deterrence", "Military alliances"], 1, "It shifts the referent from the state to the individual."),
  m("pol-q6", "POL", "pol-environment", "medium", "Common but differentiated responsibilities is a principle of:", ["UNFCCC", "WTO", "IMF", "NATO"], 0, "It underpins climate negotiations."),
  m("pol-q7", "POL", "pol-nation-building", "medium", "The States Reorganisation Act was passed in:", ["1953", "1956", "1960", "1966"], 1, "Following the SRC report, 1956."),
  m("pol-q8", "POL", "pol-one-party", "easy", "The first general election in India was held in:", ["1947", "1950", "1952", "1957"], 2, "1952."),
  m("pol-q9", "POL", "pol-external", "medium", "Non-alignment meant:", ["Isolation from world affairs", "Strategic autonomy in foreign policy", "Joining the Soviet bloc", "Joining the US bloc"], 1, "It was about independent decision-making, not neutrality."),
  m("pol-q10", "POL", "pol-democratic-order", "medium", "The Emergency was proclaimed in:", ["1971", "1974", "1975", "1977"], 2, "June 1975, and lifted in 1977."),
  s("pol-q11", "POL", "pol-bipolarity", "long", 6, "medium", "Explain any three consequences of the disintegration of the USSR.", "15 independent republics; end of Cold War and US unipolarity; economic shock therapy and instability; NATO/EU expansion; ethnic conflicts; rise of China as a power.", "Three consequences × 2 marks, each with a fact."),
  s("pol-q12", "POL", "pol-regional", "long", 6, "medium", "Discuss regional aspirations in Punjab and how they were accommodated.", "Anandpur Sahib resolution, militancy, Operation Blue Star, 1985 accord, return of normal politics; conclusion on accommodation within federalism.", "Timeline + evaluation."),

  /* ---------------------------- INFORMATICS PRACTICES ---------------------------- */
  m("ip-q1", "IP", "ip-pandas-1", "easy", "A DataFrame is a:", ["1-D labelled structure", "2-D labelled structure", "3-D array", "Python list"], 1, "It has row and column labels."),
  m("ip-q2", "IP", "ip-pandas-1", "medium", "df.loc[2:4] returns:", ["Rows at positions 2,3", "Rows with labels 2,3,4", "Columns 2 to 4", "A single cell"], 1, "loc is label-inclusive."),
  m("ip-q3", "IP", "ip-pandas-1", "medium", "To add a new column 'total' to df:", ["df.append('total')", "df['total'] = df['a'] + df['b']", "df.add('total')", "df.insert('total')"], 1, "Assigning to a new key adds the column."),
  m("ip-q4", "IP", "ip-pandas-2", "medium", "Which function counts non-null values column-wise?", ["df.count()", "df.size", "df.shape", "df.isna()"], 0, "count() excludes nulls by default."),
  m("ip-q5", "IP", "ip-sql", "medium", "Which clause filters groups after aggregation?", ["WHERE", "HAVING", "ORDER BY", "LIMIT"], 1, "HAVING applies to grouped results."),
  m("ip-q6", "IP", "ip-sql", "medium", "To list students with no library record, use:", ["INNER JOIN", "LEFT JOIN with IS NULL", "RIGHT JOIN", "CROSS JOIN"], 1, "Left join plus a null check finds unmatched rows."),
  m("ip-q7", "IP", "ip-sql", "medium", "SELECT COUNT(*) FROM student WHERE marks > (SELECT AVG(marks) FROM student); returns:", ["All students", "Number of students above average", "Average marks", "Error"], 1, "The sub-query supplies the average for comparison."),
  m("ip-q8", "IP", "ip-networks", "easy", "Which device forwards data only to the intended host?", ["Hub", "Switch", "Repeater", "Modem"], 1, "A switch learns MAC addresses and forwards selectively."),
  m("ip-q9", "IP", "ip-societal", "medium", "Phishing is:", ["A network topology", "Fraudulent attempt to obtain sensitive information", "A data structure", "A backup method"], 1, "It typically uses fake emails or sites."),
  m("ip-q10", "IP", "ip-societal", "easy", "The law governing personal data protection in India (2023) is:", ["IT Act 2000", "DPDP Act", "Copyright Act", "Companies Act"], 1, "Digital Personal Data Protection Act, 2023."),

  /* ---------------------------------- ENGLISH ---------------------------------- */
  m("eng-q1", "ENG", "eng-writing", "medium", "A notice must be written in:", ["First person, past tense", "Third person, future tense, box format", "Second person, present tense", "Any format"], 1, "Notices are formal, impersonal and boxed."),
  m("eng-q2", "ENG", "eng-writing", "medium", "An article should ideally be:", ["80–100 words", "120–150 words", "200–250 words", "300 words"], 1, "CBSE prescribes 120–150 words for articles."),
  m("eng-q3", "ENG", "eng-flamingo-prose", "medium", "In 'The Last Lesson', the central theme is:", ["Colonial prosperity", "Linguistic identity and loss", "War strategy", "Industrialisation"], 1, "Alphonse Daudet links language to identity."),
  m("eng-q4", "ENG", "eng-flamingo-prose", "medium", "The Rattrap is best described as:", ["A detective story", "A moral allegory", "A travelogue", "A satire on education"], 1, "The peddler's transformation makes it an allegory of redemption."),
  m("eng-q5", "ENG", "eng-flamingo-poetry", "medium", "In 'Keeping Quiet', Neruda advocates:", ["Rapid industrialisation", "Stillness and introspection", "Political revolution", "Migration"], 1, "The poem asks readers to pause and reflect."),
  m("eng-q6", "ENG", "eng-vistas", "medium", "The Tiger King is a satire on:", ["Wildlife conservation", "Absolute power and vanity", "British rule only", "Taxation"], 1, "Kalki mocks the maharaja's arrogance and self-fulfilling prophecy."),
  m("eng-q7", "ENG", "eng-reading", "medium", "Note-making requires:", ["Full sentences", "Headings, indentation and abbreviations", "Poetic language", "Long paragraphs"], 1, "Notes use a structured, abbreviated format with a key."),
  m("eng-q8", "ENG", "eng-flamingo-prose", "hard", "In 'Deep Water', William Douglas's fear is finally overcome by:", ["Ignoring it", "Systematic practice with an instructor", "Avoiding water", "Reading about swimming"], 1, "He conquers fear through incremental, guided exposure."),
];

export const QUESTIONS_BY_ID = Object.fromEntries(QUESTIONS.map((q) => [q.id, q])) as Record<string, Question>;

export const questionsForChapter = (chapterId: string) => QUESTIONS.filter((q) => q.chapterId === chapterId);
export const questionsForSubject = (subject: string) => QUESTIONS.filter((q) => q.subject === subject);

export const objectiveCount = (subject?: string) =>
  QUESTIONS.filter((q) => (subject ? q.subject === subject : true) && (q.type === "mcq" || q.type === "assertion")).length;
