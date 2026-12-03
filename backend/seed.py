from datetime import date, timedelta
from sqlalchemy.orm import Session
from backend.core.security import hash_password
from backend.models.domain import (
    User, StudentProfile, AcademicSession, Subject, StudentSubject,
    Chapter, Topic, Lesson, Question, Examination, TopicMastery, RevisionItem
)
from backend.modules.mastery.service import compute_mastery
from backend.modules.planning.service import generate_deterministic_plan


def seed_database(db: Session):
    if db.query(AcademicSession).filter(AcademicSession.code == "2026-27").first():
        return

    # 1. Academic Session
    session_26 = AcademicSession(code="2026-27", name="CBSE Academic Session 2026–27", is_active=True)
    db.add(session_26)
    db.flush()

    # 2. Subjects (Section 02)
    subjects_data = [
        dict(
            code="ACC", name="Accountancy", name_hi="लेखाशास्त्र", name_ta="கணக்கியல்",
            description="Partnership Firms, Company Accounts, Financial Statement Analysis & Cash Flow Statement.",
            is_core=True, is_optional_math=False, total_marks=80, color="indigo"
        ),
        dict(
            code="BST", name="Business Studies", name_hi="व्यवसाय अध्ययन", name_ta="வணிகவியல்",
            description="Principles & Functions of Management, Business Finance and Marketing.",
            is_core=True, is_optional_math=False, total_marks=80, color="emerald"
        ),
        dict(
            code="ECO", name="Economics", name_hi="अर्थशास्त्र", name_ta="பொருளியல்",
            description="Introductory Macroeconomics & Indian Economic Development (IED).",
            is_core=True, is_optional_math=False, total_marks=80, color="amber"
        ),
        dict(
            code="ENG", name="English Core", name_hi="अंग्रेज़ी कोर", name_ta="ஆங்கிலம்",
            description="Reading Comprehension, Creative Writing Skills & Literature (Flamingo, Vistas).",
            is_core=True, is_optional_math=False, total_marks=80, color="rose"
        ),
        dict(
            code="MAT", name="Mathematics", name_hi="गणित", name_ta="கணிதம்",
            description="Optional: Relations & Functions, Matrices, Calculus, Vectors & Linear Programming.",
            is_core=False, is_optional_math=True, total_marks=80, color="violet"
        ),
        dict(
            code="APMAT", name="Applied Mathematics", name_hi="अनुप्रयुक्त गणित", name_ta="பயன்பாட்டு கணிதம்",
            description="Optional: Financial Mathematics, Matrices, Calculus, Probability & Index Numbers.",
            is_core=False, is_optional_math=True, total_marks=80, color="cyan"
        ),
    ]
    sub_map = {}
    for sd in subjects_data:
        sub = Subject(session_id=session_26.id, **sd)
        db.add(sub)
        db.flush()
        sub_map[sd["code"]] = sub

    # 3. Chapters, Topics, Lessons
    chapters_seed = [
        # Accountancy
        (
            "ACC", 1, "Accounting for Partnership Firms — Fundamentals",
            "साझेदारी फर्मों का लेखांकन — मूल तत्व", "கூட்டாண்மை நிறுவன கணக்கியல் — அடிப்படைகள்",
            12, 75,
            "Profit & Loss Appropriation Account, Interest on Capital/Drawings, Past Adjustments & Guarantee of Profit.",
            "Profit & Loss Appropriation Account & Interest on Drawings",
            """## Profit & Loss Appropriation Account

The **Profit & Loss Appropriation Account** is an extension of the Profit & Loss Account prepared by partnership firms to distribute net profit among partners as per the Partnership Deed.

### Key Rules (Indian Partnership Act, 1932)
1. **Absence of Partnership Deed**:
   - Profit sharing ratio is **Equal (1:1)**.
   - No Interest on Capital or Drawings.
   - No Salary or Commission to any partner.
   - Interest on Partner's Loan = **6% p.a.** (charge against profit).
2. **Charge vs Appropriation**:
   - Rent to a partner and Interest on Partner's Loan are **charges against profit** (debited to P&L A/c).
   - Interest on Capital, Partner's Salary, and Commission are **appropriations of profit**.

### Worked Example
A and B share profits equally. A withdraws ₹2,000 at the **beginning of every month** for 12 months. Rate of interest on drawings is 10% p.a.
- Total Drawings = ₹2,000 × 12 = ₹24,000
- Average Period = (12 + 1) / 2 = **6.5 months**
- Interest on Drawings = 24,000 × (10/100) × (6.5/12) = **₹1,300**.""",
            [
                "In absence of Partnership Deed, Interest on Partner's Loan is 6% p.a. and profits are shared equally.",
                "P&L Appropriation A/c is a Nominal Account showing distribution of Net Profit.",
                "Always show Working Notes (WN) for Interest on Drawings and Past Adjustments to secure full step-wise CBSE marks."
            ],
            [
                {"name": "Interest on Drawings (Monthly - Beginning)", "expression": "Total Drawings × (Rate/100) × (6.5/12)"},
                {"name": "Interest on Drawings (Monthly - End)", "expression": "Total Drawings × (Rate/100) × (5.5/12)"},
                {"name": "Interest on Drawings (Quarterly - Beginning)", "expression": "Total Drawings × (Rate/100) × (7.5/12)"}
            ]
        ),
        (
            "ACC", 2, "Accounting for Share Capital & Debentures",
            "अंश पूंजी एवं ऋणपत्रों का लेखांकन", "பங்கு மூலதனம் மற்றும் கடன் பத்திர கணக்கியல்",
            16, 90,
            "Issue of shares at par/premium, Pro-rata allotment, Forfeiture and Reissue of shares.",
            "Forfeiture & Reissue of Shares (Pro-rata)",
            """## Forfeiture and Reissue of Shares

When a shareholder fails to pay allotment or call money after due notice, the company may **forfeit** their shares.

### Standard Journal Entry for Forfeiture (Issued at Par)
- **Share Capital A/c** (Called-up amount) ... Dr.
- To **Share Forfeiture A/c** (Amount received)
- To **Calls-in-Arrears A/c** (Amount unpaid)

### Transfer to Capital Reserve
After reissue of forfeited shares, any surplus remaining in Share Forfeiture A/c relating to the **reissued shares** is transferred to **Capital Reserve A/c**.""",
            [
                "Securities Premium already received is NEVER debited at the time of forfeiture.",
                "Maximum discount on reissue cannot exceed the amount forfeited on those shares.",
                "Capital Reserve is calculated proportionately when only part of forfeited shares are reissued."
            ],
            [
                {"name": "Capital Reserve Transfer", "expression": "(Forfeited Amt / Forfeited Shares × Reissued Shares) - Discount on Reissue"}
            ]
        ),
        # Business Studies
        (
            "BST", 1, "Principles of Management (Fayol & Taylor)",
            "प्रबंध के सिद्धांत", "மேலாண்மை கோட்பாடுகள்",
            10, 60,
            "14 Principles of Henri Fayol and Scientific Management principles & techniques by F.W. Taylor.",
            "Fayol's 14 Principles vs Taylor's Scientific Management",
            """## Principles of Management

Management principles are broad and general guidelines for managerial decision-making and behaviour.

### Henri Fayol's Key Principles
- **Division of Work**: Specialisation increases efficiency.
- **Unity of Command**: One subordinate should receive orders from only **one boss** (prevents dual subordination).
- **Unity of Direction**: One head and one plan for a group of activities having the same objective.
- **Scalar Chain & Gang Plank**: Formal line of authority; Gang Plank allows direct horizontal communication in emergencies.

### F.W. Taylor's Scientific Management
- **Science, not Rule of Thumb**
- **Harmony, not Discord** (Mental Revolution)
- **Functional Foremanship** (8 specialists — 4 Planning, 4 Production).""",
            [
                "Unity of Command prevents confusion for an individual employee; Unity of Direction prevents overlapping of activities across the organisation.",
                "In CBSE case studies, always quote the exact line from the paragraph before naming the principle.",
                "Functional Foremanship violates Unity of Command intentionally to gain specialist supervision."
            ],
            []
        ),
        # Economics
        (
            "ECO", 1, "National Income and Related Aggregates",
            "राष्ट्रीय आय और संबंधित समुच्चय", "தேசிய வருமானம் மற்றும் தொடர்புடைய தொகுப்புகள்",
            10, 70,
            "GDP, GNP, NNP at FC/MP, Value Added, Income and Expenditure methods of calculating National Income.",
            "Three Methods of National Income Accounting",
            """## National Income (NNP at Factor Cost)

National Income is the money value of all final goods and services produced by the **normal residents** of a country during an accounting year.

### Core Conversions
- **Gross to Net**: Subtract Depreciation (`Net = Gross - Depreciation`)
- **Domestic to National**: Add NFIA (`National = Domestic + NFIA`)
- **Market Price to Factor Cost**: Subtract Net Indirect Taxes (`FC = MP - NIT`, where `NIT = Indirect Taxes - Subsidies`)

### Income Method Formula
`NDP_FC = Compensation of Employees + Operating Surplus + Mixed Income of Self-Employed`
Then `NNP_FC = NDP_FC + NFIA`.""",
            [
                "Transfer payments (pensions, scholarships) are excluded from National Income.",
                "Intermediate goods are excluded to avoid the problem of double counting.",
                "Always state the unit (e.g., ₹ in crores) in your final CBSE numerical answer."
            ],
            [
                {"name": "National Income (NNP_FC)", "expression": "GDP_MP - Depreciation - NIT + NFIA"},
                {"name": "Net Indirect Taxes (NIT)", "expression": "Indirect Taxes - Subsidies"}
            ]
        ),
        # English Core
        (
            "ENG", 1, "Reading Comprehension & Formal Writing Skills",
            "अपठित गद्यांश एवं औपचारिक लेखन", "வாசிப்பு புரிதல் மற்றும் முறையான எழுத்துத் திறன்",
            12, 50,
            "Unseen factual/case-based passages, Notice Writing, Invitations, Letter to Editor & Job Application.",
            "CBSE Formal Writing Formats & Marking Rubric",
            """## CBSE Class XII Writing Skills Rubric

CBSE evaluates creative writing on three explicit pillars:
1. **Format (1 mark)**: Box for Notice, Sender's Address, Date, Receiver's Address, Subject, Salutation, Complimentary Close.
2. **Content (2 marks)**: Relevance to prompt, covering all value points concisely within word limit (50 words for Notice; 120–150 words for Letters/Articles).
3. **Expression & Accuracy (1–2 marks)**: Formal register, coherence, spelling, and grammar.""",
            [
                "A Notice MUST be enclosed in a neat box and stay strictly around 50 words.",
                "Job Applications require both a Cover Letter and a structured Bio-Data/Resume."
            ],
            []
        ),
        # Applied Mathematics
        (
            "APMAT", 1, "Financial Mathematics — EMI, Perpetuity & Sinking Fund",
            "वित्तीय गणित", "நிதி கணிதம்",
            15, 65,
            "Perpetuity, Sinking Funds, EMI calculation (Flat Rate & Reducing Balance), CAGR and Linear Depreciation.",
            "Reducing Balance EMI & CAGR",
            """## Financial Mathematics (Applied Mathematics)

Financial Mathematics equips Commerce students with practical quantitative tools used in banking, corporate finance, and investment analysis.

### Key Concepts
- **EMI (Reducing Balance Method)**: Interest is calculated on the outstanding principal each period.
- **Sinking Fund**: A fund created by setting aside a fixed periodic sum to accumulate a target amount for future asset replacement or debt redemption.""",
            [
                "Always convert annual interest rate to monthly rate (i = r / 1200) when calculating monthly EMI.",
                "CAGR measures the smoothed annual rate of return over multiple periods."
            ],
            [
                {"name": "EMI (Reducing Balance)", "expression": "P × i × (1+i)^n / ((1+i)^n - 1)"},
                {"name": "CAGR", "expression": "((Ending Value / Beginning Value)^(1/n)) - 1"}
            ]
        ),
    ]

    ch_map = {}
    for sub_code, idx, title, t_hi, t_ta, wt, mins, summary, topic_title, md, notes, formulas in chapters_seed:
        ch = Chapter(
            subject_id=sub_map[sub_code].id,
            order_index=idx,
            title=title,
            title_hi=t_hi,
            title_ta=t_ta,
            weightage_marks=wt,
            estimated_minutes=mins,
            summary=summary,
        )
        db.add(ch)
        db.flush()
        ch_map[f"{sub_code}_{idx}"] = ch

        topic = Topic(
            chapter_id=ch.id,
            order_index=1,
            title=topic_title,
            learning_objectives=[f"Master {topic_title} per CBSE 2026-27 syllabus"],
        )
        db.add(topic)
        db.flush()

        lesson = Lesson(
            topic_id=topic.id,
            title=topic_title,
            language="en",
            version=1,
            status="published",
            source_provenance="NCERT / CBSE 2026-27 Syllabus",
            author_name="Dr. Meenakshi Iyer (Academic Lead)",
            reviewer_name="Prof. R. Subramanian",
            content_markdown=md,
            key_notes=notes,
            formulas=formulas,
            estimated_minutes=25,
        )
        db.add(lesson)

    # Add one draft lesson in Content Studio to demonstrate review workflow
    acc_topic = db.query(Topic).filter(Topic.chapter_id == ch_map["ACC_1"].id).first()
    draft_lesson = Lesson(
        topic_id=acc_topic.id,
        title="Past Adjustments — Single Adjustment Entry (Draft)",
        language="en",
        version=1,
        status="human_reviewed",
        source_provenance="Teacher Original + AI Assisted",
        author_name="Ms. Kavita Sharma",
        reviewer_name="Dr. Meenakshi Iyer",
        content_markdown="## Past Adjustments\nWhen errors or omissions are discovered after closing the partnership accounts, a single adjustment journal entry is passed through Partners' Capital/Current Accounts using an Analytical Table.",
        key_notes=["Always prepare an Adjustment Table showing Credit/Debit effects before passing the single journal entry."],
        formulas=[],
        estimated_minutes=20,
    )
    db.add(draft_lesson)
    db.flush()

    # 4. Questions (MCQ, Accountancy Numerical, Business Studies Case Study, Economics Numerical)
    questions_seed = [
        Question(
            subject_id=sub_map["ACC"].id,
            chapter_id=ch_map["ACC_1"].id,
            question_type="mcq",
            difficulty="easy",
            marks=1.0,
            prompt="In the absence of a Partnership Deed, interest on a partner's loan to the firm is allowed at:",
            options=[
                {"id": "A", "text": "No interest is allowed"},
                {"id": "B", "text": "6% per annum"},
                {"id": "C", "text": "10% per annum"},
                {"id": "D", "text": "12% per annum"},
            ],
            correct_answer="B",
            explanation="Under the Indian Partnership Act, 1932, interest on partner's loan is 6% p.a. even if the firm incurs a loss.",
            tags=["partnership", "deed", "cbse-sqp"],
        ),
        Question(
            subject_id=sub_map["ACC"].id,
            chapter_id=ch_map["ACC_1"].id,
            question_type="numerical",
            difficulty="medium",
            marks=3.0,
            prompt="Rohan, a partner, withdraws ₹3,000 at the beginning of every month for 12 months. Interest on drawings is charged at 10% p.a. Calculate the Interest on Drawings and show your working steps.",
            options=[],
            correct_answer="1950",
            rubric_criteria=[
                {"criterion": "Total Drawings = 3,000 × 12 = ₹36,000", "marks": 1.0, "keywords": ["36000", "36,000", "total drawings"]},
                {"criterion": "Average Period = (12 + 1) / 2 = 6.5 months", "marks": 1.0, "keywords": ["6.5", "average period"]},
                {"criterion": "Final Interest on Drawings = ₹1,950", "marks": 1.0, "is_final_answer": True, "keywords": ["1950", "1,950"]},
            ],
            explanation="Total Drawings = ₹36,000; Average Period = 6.5 months; Interest = 36,000 × 10/100 × 6.5/12 = ₹1,950.",
            tags=["accountancy", "numerical", "drawings"],
        ),
        Question(
            subject_id=sub_map["BST"].id,
            chapter_id=ch_map["BST_1"].id,
            question_type="case_study",
            difficulty="medium",
            marks=3.0,
            prompt="In a retail company, sales executives receive conflicting instructions from both the Regional Manager and the Marketing Head, causing delays and confusion. Identify and explain the principle of Henri Fayol violated here, and state one consequence of its violation.",
            options=[],
            correct_answer="Unity of Command",
            rubric_criteria=[
                {"criterion": "Correct identification: Unity of Command", "marks": 1.0, "keywords": ["unity of command"]},
                {"criterion": "Explanation: One subordinate should receive orders from one superior only", "marks": 1.0, "keywords": ["one boss", "one superior", "dual subordination"]},
                {"criterion": "Consequence: Confusion, undermined authority, or ego clashes", "marks": 1.0, "keywords": ["confusion", "authority", "discipline", "delay", "conflict"]},
            ],
            explanation="Unity of Command states that each employee should receive orders from and be accountable to only one superior.",
            tags=["fayol", "case-study", "bst"],
        ),
        Question(
            subject_id=sub_map["ECO"].id,
            chapter_id=ch_map["ECO_1"].id,
            question_type="numerical",
            difficulty="medium",
            marks=3.0,
            prompt="Calculate National Income (NNP at FC) given: GDP at MP = ₹5,000 crore, Depreciation = ₹400 crore, Net Indirect Taxes = ₹300 crore, and Net Factor Income from Abroad (NFIA) = ₹200 crore.",
            options=[],
            correct_answer="4500",
            rubric_criteria=[
                {"criterion": "Formula: NNP_FC = GDP_MP - Depreciation - NIT + NFIA", "marks": 1.0, "keywords": ["depreciation", "nfia", "nit", "formula"]},
                {"criterion": "Substitution: 5000 - 400 - 300 + 200", "marks": 1.0, "keywords": ["5000", "400", "300", "200"]},
                {"criterion": "Final Answer = ₹4,500 crore", "marks": 1.0, "is_final_answer": True, "keywords": ["4500", "4,500"]},
            ],
            explanation="NNP_FC = 5,000 - 400 - 300 + 200 = ₹4,500 crore.",
            tags=["macroeconomics", "national-income", "numerical"],
        ),
        Question(
            subject_id=sub_map["ACC"].id,
            chapter_id=ch_map["ACC_2"].id,
            question_type="mcq",
            difficulty="medium",
            marks=1.0,
            prompt="When forfeited shares are reissued at a discount, the maximum discount allowed cannot exceed:",
            options=[
                {"id": "A", "text": "10% of the face value"},
                {"id": "B", "text": "The amount forfeited (already received) on those shares"},
                {"id": "C", "text": "The called-up value of the shares"},
                {"id": "D", "text": "The Securities Premium balance"},
            ],
            correct_answer="B",
            explanation="As per Companies Act, discount on reissue of forfeited shares cannot exceed the amount credited to Share Forfeiture A/c on those shares.",
            tags=["share-capital", "forfeiture", "mcq"],
        ),
    ]
    q_ids = []
    for q in questions_seed:
        db.add(q)
        db.flush()
        q_ids.append(q.id)

    # 5. Mock Examination
    mock_exam = Examination(
        title="CBSE Class XII Commerce — Diagnostic & Mini-Mock (2026–27)",
        exam_type="mock",
        subject_id=None,
        duration_minutes=20,
        total_marks=11.0,
        version=1,
        question_ids=q_ids,
        instructions="Server-authoritative timer. Answers autosave reliably. Show working notes for Accountancy & Economics numericals to earn step-wise CBSE marks.",
        is_published=True,
    )
    db.add(mock_exam)
    db.flush()

    # 6. Demo Users (Student + Admin/Reviewer)
    student = User(
        email="ananya@commerce-os.edu",
        full_name="Ananya Sundaram",
        password_hash=hash_password("demo1234"),
        role="student",
    )
    admin = User(
        email="admin@commerce-os.edu",
        full_name="Dr. Meenakshi Iyer",
        password_hash=hash_password("admin1234"),
        role="admin",
    )
    db.add_all([student, admin])
    db.flush()

    profile = StudentProfile(
        user_id=student.id,
        academic_session_id=session_26.id,
        ui_language="en",
        teaching_language="en",
        exam_language="en",
        target_score=95,
        exam_date=date(2027, 2, 20),
        daily_study_minutes=180,
        onboarding_completed=True,
        diagnostic_completed=True,
    )
    db.add(profile)
    db.flush()

    for code in ["ACC", "BST", "ECO", "ENG", "APMAT"]:
        db.add(StudentSubject(student_id=profile.id, subject_id=sub_map[code].id))

    # Seed initial Mastery records
    mastery_seeds = [
        ("ACC_1", "ACC", 78.0, 72.0, 85.0, 70.0, 5),
        ("ACC_2", "ACC", 55.0, 50.0, 40.0, 45.0, 2),
        ("BST_1", "BST", 84.0, 80.0, 90.0, 76.0, 6),
        ("ECO_1", "ECO", 66.0, 60.0, 70.0, 62.0, 4),
        ("ENG_1", "ENG", 88.0, 85.0, 80.0, 82.0, 4),
    ]
    for ch_key, sub_code, a, r, c, t, ev in mastery_seeds:
        ch = ch_map[ch_key]
        db.add(TopicMastery(
            user_id=student.id,
            subject_id=sub_map[sub_code].id,
            chapter_id=ch.id,
            accuracy_score=a,
            retention_score=r,
            completion_score=c,
            transfer_score=t,
            mastery_score=compute_mastery(a, r, c, t),
            evidence_count=ev,
        ))

    # Seed Revision Queue
    db.add_all([
        RevisionItem(
            user_id=student.id,
            subject_id=sub_map["ACC"].id,
            chapter_id=ch_map["ACC_1"].id,
            due_date=date.today(),
            interval_days=3,
            status="due",
        ),
        RevisionItem(
            user_id=student.id,
            subject_id=sub_map["ECO"].id,
            chapter_id=ch_map["ECO_1"].id,
            due_date=date.today() + timedelta(days=1),
            interval_days=5,
            status="due",
        ),
    ])

    db.commit()
    generate_deterministic_plan(db, student.id, days_horizon=7)
