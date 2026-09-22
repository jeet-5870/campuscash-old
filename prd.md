# Product Requirement Document: CampusCash MVP & Phase 1 Web Platform

> **Source of truth**: CampusCash Investor Proposal & Business Blueprint (Founder: Ankit Kumar, HO Kanpur, Launch Market: UP). This PRD translates that business blueprint into an execution-ready technical spec. Where the blueprint is commercially "illustrative" (e.g. the ₹10,000 institute split, the ₹700/creator campaign math), this document treats those as **configurable parameters**, not hardcoded business rules — every deal is contract-driven and must be stored as data, never as code constants.
>
> **Assumptions introduced beyond the blueprint are marked `[ASSUMPTION]`** and must be validated with legal/CA/compliance counsel before pilot launch, since the source document explicitly defers exact commercial/legal structuring to contracts and applicable law.

---

## 1. Executive Summary & Problem Scope

### 1.1 Problem Definition
CampusCash sits at the intersection of three distinct, previously unconnected transactions:

1. **Educational lead-generation** — institutes spend on admission marketing/counselling but lack visibility into the full student journey (Blueprint §4, §5A).
2. **Student monetization** — students have no structured way to earn from campus reach, creator skill, or the admission process itself (Blueprint §2, §4, §9).
3. **Brand creator discovery** — brands want authentic, regional, Gen-Z micro-content but lack a scalable way to source and manage hundreds of student creators (Blueprint §4, §10).

CampusCash's technical job is to run these three transaction types on one identity graph (the verified student), without letting the *institute-benefit* transaction get legally mischaracterized as a capitation payment or unlawful referral fee, and without letting the *creator-payout* transaction skip statutory disclosure or tax withholding.

### 1.2 Target Personas

| Persona | Description | Primary Jobs on Platform |
|---|---|---|
| **Student (Tier-2/3 UP, Pharmacy/Professional)** | Class 12 / Diploma / UG / Professional-course students in Kanpur, Etawah, Agra, Lucknow, Mainpuri, Auraiya, Farrukhabad, Kannauj (Blueprint §12–13) | Discover courses, apply, claim admission benefit, apply to campaigns, submit content, track wallet, request payout |
| **Institute Admin** | Staff at a partnered pharmacy/professional college | List courses, verify applications, approve/dispute benefit claims, view leads/admissions dashboard |
| **Brand Manager** | Regional brand or agency running a UGC/creator campaign | Create campaign briefs, review/approve submissions, fund campaign budget |
| **CampusCash Internal Ops (Super Admin)** | Founder-side ops/compliance team | Verify institutes, audit benefit claims, run ASCI disclosure checks, approve payouts, manage disputes |

### 1.3 In-Scope vs. Out-of-Scope — Phase 1 MVP

Per Blueprint §17 ("Technology Roadmap"), Phase 1 is explicitly **not** app-first and **not** national. This PRD covers the transition from the Phase 1 MVP (website + CRM + manual tracking) into the Phase 2 Web Platform (student/institute/brand dashboards), since that is where the schemas and state machines below are needed.

**In Scope (MVP → Phase 1 Web Platform):**
- Web-based student registration, login, and profile (no native app).
- Course/institute discovery limited to the **Pharmacy + Professional Education beachhead** in the 8 named UP districts (Blueprint §12–13).
- Institute onboarding restricted to a **manually vetted allowlist** of 5–10 pilot institutes (Blueprint §13).
- Manual/document-based proof-of-admission verification (fee receipt / ID card upload), reviewed by human ops — **no automated OCR pipeline in MVP** (Blueprint §17: "manual benefit tracking").
- Admission Benefit claim → audit → wallet credit flow, contract-bound per institute.
- Creator campaign lifecycle: brief → application → selection → submission (Instagram/YouTube link) → review → ASCI-compliant approval → payout.
- Wallet as a **ledger of record**, even though blueprint frames the wallet UI as a "future differentiator" (Blueprint §11, §18) — the ledger must exist from day one because money is moving from day one; only the polished wallet *UI* is phased.
- Institute, Brand, and Ops web dashboards (Blueprint §17 Phase 2 list).

**Out of Scope for Phase 1 (explicitly de-scoped per Blueprint §17, §13):**
- **Native mobile app** — Blueprint §17 places this at Phase 3 ("Do NOT immediately spend heavily on app development"). No iOS/Android build, no push notifications infra, no app-store compliance work in this phase.
- **Multi-course, national listings** — beachhead is Pharmacy + Professional courses in UP only (Blueprint §13, §14: "After validating the model → Expand to other courses"). Course taxonomy in the data model must support future categories, but discovery UI/search in Phase 1 ships filtered to the beachhead vertical and region only.
- Automated OCR/ID-verification vendor integration (manual review only).
- Payment gateway auto-disbursement (Phase 1 payout is admin-triggered bank transfer with ledger reconciliation, not an automated payout API).
- Skill courses, certifications, job marketplace (Blueprint §14 Revenue Stream 5 — future).

---

## 2. Regulatory, Legal & Compliance Constraints (Crucial)

This section is the highest-risk part of the product. Blueprint §7 is explicit that CampusCash "will never represent a payment as a scholarship, fee waiver or guaranteed admission unless it legally and contractually qualifies as such," and that the commercial split is "institution-specific, contractual, transparent, subject to applicable education, tax and other laws."

### 2.1 Institute Revenue vs. Student Benefit Separation

**Risk being mitigated:** If structured incorrectly, a per-admission payment to a student for enrolling could be read as a capitation fee (prohibited under most state/AICTE/professional-council education regulations) or as CampusCash acting as an unlicensed admission agent/tout paying students to enroll, or as the institute paying an unlawful referral fee via the student.

**Structural mitigation (data + contract level):**
- The `institute_agreements` table (§3.3) stores the arrangement as a **service contract between CampusCash and the Institute** for "student acquisition / counselling / digital outreach / platform services" (Blueprint §14 Revenue Stream 1) — the institute pays CampusCash, not the student directly.
- The **Student Benefit is contractually earmarked by the institute inside that service agreement**, disclosed to the student in writing *before* application (not after enrollment, to avoid an inducement characterization), and paid out **only after independent enrollment verification** — never conditioned on the student's future conduct as a brand/referral agent.
- No claim, UI copy, or notification may use the words "scholarship," "fee waiver," "cashback," or "commission" unless the specific `institute_agreements` record is flagged `legal_qualification = "scholarship" | "fee_waiver" | "referral_service" | "benefit_only"` by counsel — this flag gates which template strings the notification service is allowed to render for that college (`[ASSUMPTION]`: build a small string-template allowlist keyed to this enum, since the blueprint gives no exact wording rules but is explicit that mislabeling is a hard line).
- `admission_benefit_claims.status` must pass through an **explicit institute verification step** before CampusCash's own audit (§4.1) — this creates a documented chain of institute-confirmed enrollment, which is the primary defense against a "phantom admission" or "payment for signing" characterization.
- Every disbursement writes an immutable `audit_trail` (jsonb array: actor, timestamp, action, note) on the claim record — required for any future regulatory inquiry.

### 2.2 ASCI Compliance & Disclosure for Student UGC

Blueprint §5B and §19 directly cite ASCI's requirement that "paid collaborations will be transparently disclosed" and that "disclosures should be upfront and prominent" wherever there's a "material connection such as monetary compensation, gifts or other incentives."

**Enforcement mechanism (not just a guideline — a hard gate in the state machine):**
- `creator_deliverables.disclosure_tag_present` is a **required boolean**, computed at submission time by a simple text/caption scan for an allowlisted disclosure tag set (e.g. `#Ad`, `#Sponsored`, `#CampusCashPartner`) plus a human reviewer checkbox confirmation.
- A deliverable **cannot transition to `approved`** while `disclosure_tag_present = false`. The review UI blocks the "Approve" action and only allows `revision_requested` in that case.
- The campaign brief (`campaigns.brief`) must include a mandatory, non-editable disclosure clause injected server-side at creation time — brand managers cannot remove it from the brief text.
- Disclosure requirement applies regardless of payment size — the ledger has no de minimis exception, matching ASCI's material-connection standard (any compensation, not just cash, triggers it, so non-cash incentive campaigns must also pass through this same field).

### 2.3 KYC, PAN Verification & TDS Handling (194R / 194C)

Blueprint §18–19 flags "appropriate legal, tax and payment compliance" for the wallet without prescribing mechanics — this section defines the mechanics `[ASSUMPTION, validate with CA before go-live]`.

- **KYC**: A payout request cannot leave `admin_review` state unless the student's `kyc_status = verified`, which requires: full name matching bank account, PAN captured, and a verified bank account or UPI ID (`bank_accounts.verification_status = verified` via penny-drop or manual bank statement check in Phase 1).
- **PAN capture threshold**: PAN is mandatory before *any* single payout ≥ ₹10,000 or cumulative annual payouts to one student ≥ ₹20,000 (aligned to the statutory 194R benefit-or-perquisite trigger point) — collect PAN at wallet-payout-request time, not at registration, to reduce onboarding friction for students who never cross the threshold.
- **TDS 194R** applies to the **Admission Benefit** ledger line (a benefit/perquisite arising in connection with the institute's business, routed through CampusCash) once a student's aggregate benefits from a given institute in a financial year cross the statutory threshold. The institute (or CampusCash acting under the institute agreement, per contract terms) is the deductor of record — `institute_agreements` must store which party is the TDS deductor (`tds_deductor = "institute" | "campuscash"`), because this is a contract-level decision, not a platform default.
- **TDS 194C/194J** applies to the **Creator Payout** ledger line (payment for a "work"/professional service — content creation), with CampusCash as deductor once payments to a single creator cross the statutory single-payment or aggregate-annual thresholds.
- Every deduction produces a `ledger_entries` row of `entry_type = tds_deduction` linked to the source payout, so `net_amount` paid to the student's bank always reconciles against `gross_amount − tds_amount`, and CampusCash can generate Form 26Q-ready data extracts at quarter-end.
- Wallet balances display **gross accrued** and **net payable** separately in the student dashboard, so a student is never surprised by a TDS-adjusted payout.

---

## 3. System Architecture & Entity Relationship (ER) Model

PostgreSQL 15+. All monetary columns are `numeric(12,2)` (paise-safe), all PII columns (`pan_number`, `account_number`, `id_card_url` target file, `date_of_birth`) are encrypted at the application layer before storage (see §6.3). All tables carry `created_at timestamptz default now()` and `updated_at timestamptz` maintained by trigger (omitted below for brevity except where semantically important).

### 3.1 Identity & Access

```sql
CREATE TYPE user_role AS ENUM ('student', 'institute_admin', 'brand_manager', 'super_admin');

CREATE TABLE users (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  role              user_role NOT NULL,
  phone             varchar(15) NOT NULL,
  email             varchar(255),
  password_hash     text NOT NULL,
  full_name         varchar(255) NOT NULL,
  date_of_birth     date,               -- encrypted at app layer
  gender            varchar(20),
  kyc_status        varchar(20) NOT NULL DEFAULT 'unverified', -- unverified, pending, verified, rejected
  pan_number        text,               -- encrypted at app layer, nullable until payout threshold hit
  is_active         boolean NOT NULL DEFAULT true,
  last_login_at     timestamptz,
  created_at        timestamptz NOT NULL DEFAULT now(),
  updated_at        timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX idx_users_phone ON users(phone);
CREATE UNIQUE INDEX idx_users_email ON users(email) WHERE email IS NOT NULL;
CREATE INDEX idx_users_role ON users(role);

CREATE TABLE student_profiles (
  user_id           uuid PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  college_id        uuid REFERENCES colleges(id),      -- nullable until enrolled
  course_id         uuid REFERENCES courses(id),
  city              varchar(100),
  district          varchar(100),
  student_id_number varchar(100),
  id_card_url       text,               -- encrypted-at-rest object storage path
  verification_status varchar(20) NOT NULL DEFAULT 'unverified',
  instagram_handle  varchar(100),
  youtube_channel_url text,
  created_at        timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_student_profiles_district ON student_profiles(district);
CREATE INDEX idx_student_profiles_college ON student_profiles(college_id);

CREATE TABLE institute_admins (
  user_id           uuid PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  college_id        uuid NOT NULL REFERENCES colleges(id),
  designation       varchar(100),
  permission_level  varchar(20) NOT NULL DEFAULT 'standard' -- standard, owner
);
CREATE INDEX idx_institute_admins_college ON institute_admins(college_id);

CREATE TABLE brand_managers (
  user_id           uuid PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  brand_id          uuid NOT NULL REFERENCES brands(id),
  permission_level  varchar(20) NOT NULL DEFAULT 'standard'
);
CREATE INDEX idx_brand_managers_brand ON brand_managers(brand_id);
```

### 3.2 Colleges & Courses

```sql
CREATE TYPE approval_status AS ENUM ('pending', 'verified', 'suspended', 'rejected');

CREATE TABLE colleges (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name              varchar(255) NOT NULL,
  city              varchar(100) NOT NULL,
  district          varchar(100) NOT NULL,   -- constrained to beachhead districts in Phase 1 app logic
  state             varchar(100) NOT NULL DEFAULT 'Uttar Pradesh',
  affiliation_body  varchar(255),            -- e.g. UPSMFAC / relevant pharmacy/professional council
  affiliation_proof_url text,
  approval_status   approval_status NOT NULL DEFAULT 'pending',
  primary_contact_phone varchar(15),
  primary_contact_email varchar(255),
  onboarded_by      uuid REFERENCES users(id), -- super_admin who verified
  created_at        timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_colleges_city_district ON colleges(city, district);
CREATE INDEX idx_colleges_status ON colleges(approval_status);

CREATE TABLE courses (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  college_id        uuid NOT NULL REFERENCES colleges(id) ON DELETE CASCADE,
  name              varchar(255) NOT NULL,     -- e.g. "D.Pharm", "B.Pharm", "GNM"
  category          varchar(50) NOT NULL DEFAULT 'pharmacy', -- pharmacy, professional, nursing, other (future)
  duration_months   int,
  eligibility_criteria jsonb,       -- {"min_percentage": 45, "required_stream": "science", "entrance_exam": "UPSEE"}
  is_active         boolean NOT NULL DEFAULT true,
  created_at        timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_courses_college ON courses(college_id);
CREATE INDEX idx_courses_category ON courses(category) WHERE is_active;
```

### 3.3 Institute Agreements, Applications & Admission Benefit Claims

```sql
CREATE TABLE institute_agreements (
  id                    uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  college_id            uuid NOT NULL REFERENCES colleges(id),
  incentive_amount      numeric(12,2) NOT NULL,          -- total institute → CampusCash service fee, per admission
  student_benefit_amount numeric(12,2) NOT NULL,         -- earmarked pass-through to student
  platform_fee_amount   numeric(12,2) NOT NULL,          -- CampusCash service revenue
  opportunity_fund_amount numeric(12,2) NOT NULL DEFAULT 0,
  tds_deductor          varchar(20) NOT NULL,             -- 'institute' | 'campuscash'
  legal_qualification   varchar(30) NOT NULL DEFAULT 'benefit_only', -- gates UI copy per §2.1
  contract_url          text NOT NULL,
  valid_from            date NOT NULL,
  valid_to              date,
  status                varchar(20) NOT NULL DEFAULT 'active', -- active, expired, terminated
  CONSTRAINT chk_split CHECK (student_benefit_amount + platform_fee_amount + opportunity_fund_amount <= incentive_amount)
);
CREATE INDEX idx_institute_agreements_college ON institute_agreements(college_id, status);

CREATE TYPE application_status AS ENUM (
  'submitted', 'under_review', 'admitted', 'rejected', 'enrolled', 'dropped'
);

CREATE TABLE applications (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id        uuid NOT NULL REFERENCES users(id),
  college_id        uuid NOT NULL REFERENCES colleges(id),
  course_id         uuid NOT NULL REFERENCES courses(id),
  status            application_status NOT NULL DEFAULT 'submitted',
  proof_of_admission_url text,      -- fee receipt / admission letter, manual review in Phase 1
  academic_year     varchar(9) NOT NULL,  -- '2026-2027' — used for duplicate-admission fraud check
  submitted_at      timestamptz NOT NULL DEFAULT now(),
  reviewed_by       uuid REFERENCES users(id),
  reviewed_at       timestamptz,
  UNIQUE (student_id, college_id, academic_year)   -- prevents duplicate-admission fraud (§6.2)
);
CREATE INDEX idx_applications_student_status ON applications(student_id, status);
CREATE INDEX idx_applications_college_status ON applications(college_id, status);

CREATE TYPE claim_status AS ENUM (
  'pending_enrollment_proof', 'under_institute_verification', 'under_admin_audit',
  'approved', 'rejected', 'disbursed', 'clawed_back'
);

CREATE TABLE admission_benefit_claims (
  id                    uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  application_id        uuid NOT NULL REFERENCES applications(id),
  student_id            uuid NOT NULL REFERENCES users(id),
  institute_agreement_id uuid NOT NULL REFERENCES institute_agreements(id),
  claimed_amount        numeric(12,2) NOT NULL,
  approved_amount       numeric(12,2),
  status                claim_status NOT NULL DEFAULT 'pending_enrollment_proof',
  proof_docs            jsonb NOT NULL DEFAULT '[]',   -- [{type, url, uploaded_at}]
  institute_verified_by uuid REFERENCES users(id),
  institute_verified_at timestamptz,
  admin_audited_by      uuid REFERENCES users(id),
  admin_audited_at      timestamptz,
  audit_trail           jsonb NOT NULL DEFAULT '[]',   -- [{actor_id, action, note, at}] — append-only
  created_at            timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_benefit_claims_student ON admission_benefit_claims(student_id, status);
CREATE INDEX idx_benefit_claims_status ON admission_benefit_claims(status);
```

### 3.4 Brands, Campaigns, Creator Deliverables

```sql
CREATE TABLE brands (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  legal_name        varchar(255) NOT NULL,
  gstin             varchar(20),
  category          varchar(50),      -- food, fashion, electronics, education, cafes, fitness, travel (Blueprint §21)
  verification_status varchar(20) NOT NULL DEFAULT 'pending',
  created_at        timestamptz NOT NULL DEFAULT now()
);

CREATE TYPE campaign_status AS ENUM ('draft', 'active', 'closed', 'archived');
CREATE TYPE deliverable_type AS ENUM ('instagram_reel', 'youtube_short', 'youtube_video', 'ugc_video', 'instagram_story');

CREATE TABLE campaigns (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  brand_id          uuid NOT NULL REFERENCES brands(id),
  title             varchar(255) NOT NULL,
  brief             text NOT NULL,              -- disclosure clause server-injected, not brand-editable
  content_guidelines text,
  deliverable_type  deliverable_type NOT NULL,
  budget_total      numeric(12,2) NOT NULL,
  per_creator_payout numeric(12,2) NOT NULL,
  max_creators      int NOT NULL,
  application_deadline timestamptz NOT NULL,
  submission_deadline timestamptz NOT NULL,
  target_districts  text[],           -- e.g. {'Kanpur','Etawah'}
  status            campaign_status NOT NULL DEFAULT 'draft',
  created_at        timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT chk_budget CHECK (per_creator_payout * max_creators <= budget_total)
);
CREATE INDEX idx_campaigns_status_deadline ON campaigns(status, application_deadline);
CREATE INDEX idx_campaigns_brand ON campaigns(brand_id);

CREATE TYPE campaign_app_status AS ENUM ('applied', 'shortlisted', 'selected', 'rejected', 'withdrawn');

CREATE TABLE campaign_applications (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id       uuid NOT NULL REFERENCES campaigns(id),
  student_id        uuid NOT NULL REFERENCES users(id),
  status            campaign_app_status NOT NULL DEFAULT 'applied',
  pitch_note        text,
  applied_at        timestamptz NOT NULL DEFAULT now(),
  decided_at        timestamptz,
  decided_by        uuid REFERENCES users(id),
  UNIQUE (campaign_id, student_id)
);
CREATE INDEX idx_campaign_apps_campaign_status ON campaign_applications(campaign_id, status);
CREATE INDEX idx_campaign_apps_student ON campaign_applications(student_id);

CREATE TYPE deliverable_status AS ENUM (
  'submitted', 'under_review', 'revision_requested', 'approved', 'rejected', 'paid'
);

CREATE TABLE creator_deliverables (
  id                    uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_application_id uuid NOT NULL REFERENCES campaign_applications(id),
  submission_url        text NOT NULL,             -- Instagram/YouTube link
  platform              varchar(20) NOT NULL,      -- instagram, youtube
  caption_text          text,
  disclosure_tag_present boolean NOT NULL DEFAULT false,  -- computed + reviewer-confirmed, see §2.2
  status                deliverable_status NOT NULL DEFAULT 'submitted',
  reviewer_id           uuid REFERENCES users(id),
  reviewed_at           timestamptz,
  rejection_reason      text,
  revision_count        int NOT NULL DEFAULT 0,    -- capped at 2 (§4.3 edge case)
  submitted_at          timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_deliverables_app_status ON creator_deliverables(campaign_application_id, status);
CREATE INDEX idx_deliverables_status ON creator_deliverables(status);
```

### 3.5 Wallet & Ledger (Double-Entry)

```sql
CREATE TABLE wallets (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id           uuid NOT NULL UNIQUE REFERENCES users(id),
  available_balance numeric(12,2) NOT NULL DEFAULT 0,   -- withdrawable now
  hold_balance      numeric(12,2) NOT NULL DEFAULT 0,   -- pending audit/dispute window
  lifetime_earned   numeric(12,2) NOT NULL DEFAULT 0,
  lifetime_paid_out numeric(12,2) NOT NULL DEFAULT 0,
  updated_at        timestamptz NOT NULL DEFAULT now()
);

CREATE TYPE ledger_entry_type AS ENUM (
  'credit', 'debit', 'hold', 'release_hold', 'disbursed', 'tds_deduction', 'reversal'
);
CREATE TYPE ledger_source_type AS ENUM (
  'admission_benefit', 'campaign_payout', 'referral', 'adjustment'
);

CREATE TABLE ledger_entries (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  wallet_id         uuid NOT NULL REFERENCES wallets(id),
  entry_type        ledger_entry_type NOT NULL,
  amount            numeric(12,2) NOT NULL,     -- always positive; sign implied by entry_type
  source_type       ledger_source_type NOT NULL,
  source_id         uuid NOT NULL,              -- FK to admission_benefit_claims.id / creator_deliverables.id / referrals.id
  balance_after     numeric(12,2) NOT NULL,     -- available_balance snapshot immediately after this entry
  note              text,
  created_by        uuid REFERENCES users(id),  -- null if system-generated
  created_at        timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_ledger_wallet_time ON ledger_entries(wallet_id, created_at DESC);
CREATE INDEX idx_ledger_source ON ledger_entries(source_type, source_id);

-- Ledger is append-only at the application layer: no UPDATE/DELETE grants on this table for any role.
-- Corrections are made via a new 'reversal' entry referencing the original, never by mutating history.

CREATE TYPE payout_status AS ENUM (
  'requested', 'admin_review', 'processing', 'completed', 'failed', 'reversed'
);

CREATE TABLE bank_accounts (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id           uuid NOT NULL REFERENCES users(id),
  account_holder_name varchar(255) NOT NULL,
  account_number    text NOT NULL,     -- encrypted at app layer
  ifsc              varchar(11),
  upi_id            varchar(100),
  verification_status varchar(20) NOT NULL DEFAULT 'pending', -- pending, verified, failed
  verified_at       timestamptz
);
CREATE INDEX idx_bank_accounts_user ON bank_accounts(user_id);

CREATE TABLE payout_requests (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  wallet_id         uuid NOT NULL REFERENCES wallets(id),
  requested_amount  numeric(12,2) NOT NULL,
  bank_account_id   uuid NOT NULL REFERENCES bank_accounts(id),
  status            payout_status NOT NULL DEFAULT 'requested',
  tds_amount        numeric(12,2) NOT NULL DEFAULT 0,
  net_amount        numeric(12,2),
  processed_by      uuid REFERENCES users(id),
  processed_at      timestamptz,
  failure_reason    text,
  created_at        timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT chk_min_payout CHECK (requested_amount >= 200)  -- [ASSUMPTION] Phase 1 min payout threshold
);
CREATE INDEX idx_payout_requests_status ON payout_requests(status, created_at);

CREATE TABLE referrals (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  referrer_user_id  uuid NOT NULL REFERENCES users(id),
  referred_user_id  uuid REFERENCES users(id),
  referral_code     varchar(20) NOT NULL UNIQUE,
  status            varchar(20) NOT NULL DEFAULT 'issued', -- issued, converted, rewarded
  reward_amount     numeric(12,2),
  created_at        timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE audit_logs (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id          uuid REFERENCES users(id),
  action            varchar(100) NOT NULL,
  entity_type       varchar(50) NOT NULL,
  entity_id         uuid NOT NULL,
  before_state       jsonb,
  after_state        jsonb,
  created_at        timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_audit_logs_entity ON audit_logs(entity_type, entity_id);
```

**Double-entry invariant**: every ledger-affecting operation writes exactly two rows in the same DB transaction where applicable — e.g. a campaign payout writes `debit` against the *campaign budget accrual account* (modeled as a `wallets` row owned by a system user per brand, or tracked in `campaigns.budget_total` minus a rolling sum of `credit` entries citing that campaign — `[ASSUMPTION]`: Phase 1 tracks budget consumption via a `SUM(ledger_entries.amount) WHERE source_type='campaign_payout' AND source_id IN (deliverables for this campaign)` rather than a full mirrored brand-side ledger, since brands are not yet wallet-holding entities in Phase 1) and a `credit` to the student's wallet — both referencing the same `source_id` (the `creator_deliverables.id`), so the two sides can always be reconciled.

---

## 4. User Journeys & State Machines

### 4.1 Admission Lead → Enrollment Confirmation → Benefit Validation → Wallet Credit

```
[applications.status]
submitted → under_review → admitted → enrolled → dropped
                ↓
             rejected

[admission_benefit_claims.status] (created only once applications.status = 'enrolled')
pending_enrollment_proof
   → under_institute_verification   (student/institute uploads fee receipt / ID card)
      → under_admin_audit           (institute_admin confirms; escalates to CampusCash ops)
         → approved                 (super_admin signs off amount against institute_agreements split)
            → disbursed             (ledger_entries: credit to student wallet, source_type='admission_benefit')
         → rejected                 (fraud / mismatch / ineligible course — terminal, audit_trail logged)
      → rejected                    (institute disputes enrollment — terminal)
   [claw-back path, from 'disbursed'] → clawed_back  (see §4.3 edge case)
```

**Actors & triggers per transition:**
| Transition | Actor | Trigger |
|---|---|---|
| `submitted → under_review` | System | Application created |
| `under_review → admitted/rejected` | institute_admin | Manual decision in Institute Dashboard |
| `admitted → enrolled` | institute_admin | Confirms fee payment / seat lock (this is the gate that *creates* the benefit claim) |
| `pending_enrollment_proof → under_institute_verification` | student | Uploads proof docs |
| `under_institute_verification → under_admin_audit` | institute_admin | Confirms proof matches their records |
| `under_admin_audit → approved` | super_admin | Independent audit pass (§2.1 anti-inducement control) |
| `approved → disbursed` | System (batch job, admin-triggered in Phase 1) | Ledger credit written; wallet `available_balance` incremented after a configurable **hold period** `[ASSUMPTION: 7 days]` to allow dispute |

### 4.2 Campaign Brief → Creator Application → Content Review → ASCI Validation → Payout Release

```
[campaigns.status]
draft → active → closed → archived

[campaign_applications.status]
applied → shortlisted → selected
       → rejected
selected → withdrawn (student-initiated, before submission deadline)

[creator_deliverables.status] (created only once campaign_applications.status = 'selected')
submitted → under_review
   → revision_requested → submitted   (max 2 cycles — see §4.3)
   → approved   [BLOCKED unless disclosure_tag_present = true]
      → paid    (ledger_entries: credit to student wallet, source_type='campaign_payout')
   → rejected   (terminal — no payout; e.g. plagiarism, brand-guideline violation, fraud)
```

**ASCI gate detail**: the `under_review → approved` transition is a compound check, not a single click:
1. Reviewer opens submission, confirms disclosure tag visible **upfront** (not buried in a comment or after a "more" fold) per Blueprint §19.
2. Reviewer confirms content matches brief/deliverable type.
3. Only if both pass does the API allow `PATCH /deliverables/{id}/approve`; otherwise only `/request-revision` or `/reject` are valid actions (enforced server-side, not just hidden in UI).

### 4.3 Edge Cases

| Edge Case | Handling |
|---|---|
| **Dropped admission** (`applications.status → dropped`, post-disbursement) | If within the claw-back window (`[ASSUMPTION: same academic term]`), system creates a `reversal` ledger entry against the student wallet and moves the claim to `clawed_back`; if `available_balance` insufficient (already withdrawn), the deficit is recorded as a `receivable` flag on the student profile blocking future disbursements until settled — no negative wallet balances permitted. |
| **Content rejection** | Deliverable enters `rejected`; the corresponding `campaign_applications` slot is freed for reallocation if `campaigns.status = active` and deadline not passed, so the brand still gets its `max_creators` count. |
| **Revision loop abuse** | `revision_count` capped at 2; on the 3rd failed review the deliverable auto-transitions to `rejected` rather than looping indefinitely — protects reviewer bandwidth and gives the brand budget predictability. |
| **Fraudulent engagement / spoofed social accounts** | At application time, `student_profiles.instagram_handle` / `youtube_channel_url` must be verified via a one-time bio-link/code-in-bio check (student posts a CampusCash-issued code in their bio for 24h, ops confirms) before `campaign_applications.status` can move to `selected`. Re-verification triggered if a handle changes. |
| **Duplicate admission fraud** | Enforced at the DB level via `UNIQUE(student_id, college_id, academic_year)` on `applications` — a student cannot claim two benefit claims for the same college/year. Cross-college duplicate claims (same student, multiple colleges, same term) are flagged by a nightly reconciliation job for manual review rather than hard-blocked, since a student legitimately switching colleges is possible. |
| **Delayed institutional payout** (institute is slow to confirm enrollment or the institute itself hasn't paid CampusCash under `institute_agreements`) | `under_institute_verification` has an SLA timer (`[ASSUMPTION: 10 business days]`); breach triggers an ops escalation notification and a dashboard flag, but does **not** auto-approve — student-facing status shows "Verification in progress" rather than exposing the institute-side payment delay. |

---

## 5. Functional Requirements & Feature Breakdown

### Module A — Admission & Discovery Engine

- **Course/institute filtering**: `GET /api/v1/courses?district=&category=pharmacy&min_percentage=` returns only `colleges.approval_status='verified'` and `courses.is_active=true`, scoped to the beachhead districts in Phase 1 config.
- **Institute portal**: institute_admin views leads (`applications` where `college_id = their college`), can bulk-update status, and cannot see other colleges' data (RBAC, §6.1).
- **Application submission**: `POST /api/v1/applications` — student selects course, uploads any early documents; `proof_of_admission_url` is optional at this stage, required before `enrolled`.
- **Proof-of-admission upload**: `POST /api/v1/applications/{id}/proof` accepts fee receipt / ID card image or PDF, stored in encrypted object storage; **manual review only in Phase 1** — no OCR auto-extraction endpoint exists yet; the review queue is a human task list (Module D).
- **Admission tracking**: student-facing `GET /api/v1/applications/mine` returns status + next-action copy per state.

### Module B — Creator & Campaign Engine

- **Brief listing**: `GET /api/v1/campaigns?status=active&district=` — students see only campaigns targeting their district or "all districts."
- **Application**: `POST /api/v1/campaigns/{id}/apply` — blocked if `campaign_applications` count for that campaign ≥ `max_creators` and status not yet `applied`-capped `[ASSUMPTION: applications remain open past max_creators to build a waitlist, since brands may want a shortlist pool]`.
- **Selection**: brand_manager (or ops on brand's behalf in Phase 1, since brand dashboards are basic) calls `PATCH /api/v1/campaign-applications/{id}` to set `shortlisted`/`selected`/`rejected`.
- **Submission**: `POST /api/v1/deliverables` with `{campaign_application_id, submission_url, platform, caption_text}` — server runs the disclosure-tag scan against `caption_text` immediately and pre-populates `disclosure_tag_present` (reviewer can override on manual inspection of the actual post, since a tag can be present in the platform caption but not in the CampusCash-stored text).
- **Review & approval queue**: `GET /api/v1/deliverables?status=submitted` for reviewers; actions constrained per §4.2's compound gate.

### Module C — Student Wallet & Ledger

- **Ledger read**: `GET /api/v1/wallet` returns `available_balance`, `hold_balance`, `lifetime_earned`, and a paginated `GET /api/v1/wallet/ledger` transaction history.
- **Eligibility lockups**: `available_balance` only increases when a `hold` window (§4.1) expires without dispute; `hold_balance` is shown separately so students understand pending vs. spendable funds.
- **Payout request**: `POST /api/v1/payout-requests` — validated against: `kyc_status='verified'`, `bank_accounts.verification_status='verified'`, `requested_amount ≤ available_balance`, `requested_amount ≥ 200` (chk_min_payout). Response includes estimated `tds_amount` computed against §2.3 thresholds before the student confirms.
- **Bank/UPI validation**: `POST /api/v1/bank-accounts` triggers a penny-drop verification `[ASSUMPTION: via a third-party bank-verification API in Phase 2; Phase 1 MVP may use manual admin verification of a cancelled cheque/passbook photo, consistent with Blueprint §17's "manual" Phase 1 posture]`.

### Module D — Admin Operations Portal

- **Institute verification queue**: list of `colleges.approval_status='pending'` with affiliation proof preview, approve/reject actions.
- **Benefit claim audit queue**: list of `admission_benefit_claims.status='under_admin_audit'`, showing proof docs, institute agreement terms, and computed split amounts; approve/reject with mandatory `audit_trail` note.
- **Campaign/content moderation queue**: cross-brand view of `creator_deliverables.status IN ('submitted','under_review')` with the ASCI compound-gate UI from §4.2.
- **Payout queue**: `payout_requests.status='admin_review'` list; admin marks `processing` after initiating the actual bank transfer (manual/NEFT in Phase 1), then `completed` once confirmed, entering the final `disbursed` ledger entry.
- **Global audit log viewer**: read-only view over `audit_logs`, filterable by entity/actor, for compliance review.

---

## 6. Non-Functional & Security Requirements

### 6.1 RBAC Matrix

| Resource / Action | student | institute_admin | brand_manager | super_admin |
|---|---|---|---|---|
| View own profile/wallet | ✅ | ✅ (own) | ✅ (own) | ✅ (all) |
| Submit application | ✅ | ❌ | ❌ | ❌ |
| Approve/reject application (own college only) | ❌ | ✅ | ❌ | ✅ |
| Create/edit college & course listing | ❌ | ✅ (own college, pending re-approval on edit) | ❌ | ✅ |
| View benefit claims (own college only) | ❌ (own claims only) | ✅ (own college) | ❌ | ✅ (all) |
| Audit/approve benefit claim | ❌ | ❌ | ❌ | ✅ |
| Create/edit campaign | ❌ | ❌ | ✅ (own brand) | ✅ |
| Apply to campaign | ✅ | ❌ | ❌ | ❌ |
| Approve/reject deliverable | ❌ | ❌ | ✅ (own brand, subject to ASCI gate) | ✅ |
| Request payout | ✅ (own wallet) | ❌ | ❌ | ❌ |
| Process/complete payout | ❌ | ❌ | ❌ | ✅ |
| View audit logs | ❌ | ❌ | ❌ | ✅ |

Enforced via a middleware policy layer checking `(role, resource_owner_id, action)` on every request — never solely via hidden UI elements. Institute admins and brand managers are additionally scoped by a `college_id`/`brand_id` claim in their session token so a compromised institute_admin account cannot enumerate other colleges' data even if it guesses IDs.

### 6.2 Rate Limiting & Anti-Fraud Controls

- **Rate limits**: `[ASSUMPTION]` 10 req/min per IP on auth endpoints (login/OTP), 5 application submissions/day per student account, 20 API calls/min per authenticated session on read endpoints.
- **Duplicate admission prevention**: DB-level unique constraint (§3.3) plus a nightly cross-college reconciliation job flagging same-student multi-college claims in the same term.
- **Spoofed social account prevention**: bio-link/code verification before campaign selection (§4.3); handle-change re-triggers verification; a `social_handle_history` audit trail `[ASSUMPTION table]` records handle changes to catch handle-recycling abuse.
- **Manipulated engagement**: Phase 1 relies on manual reviewer judgment plus screenshot/analytics-at-submission-time capture (store a screenshot of the post's engagement stats at submission, since live API pulls from Instagram/YouTube are out of scope for MVP) — full automated engagement-fraud detection is a Phase 2+ item.
- **Institute impersonation**: institute_admin accounts are provisioned only by super_admin invitation tied to a verified `colleges.affiliation_proof_url` — no self-serve institute signup in Phase 1.

### 6.3 Data Privacy & Storage

- **PII encryption**: `pan_number`, `account_number`, `date_of_birth`, and uploaded ID documents (`id_card_url`, `proof_of_admission_url`) are encrypted at the application layer (envelope encryption, e.g., AES-256 with keys managed via a KMS) before persisting; object storage buckets are private with signed, short-lived URLs for viewing.
- **Retention**: student identity documents retained only as long as required for the active claim/audit plus a statutory look-back period `[ASSUMPTION: 8 years, aligned to general Indian tax-record retention norms]`; thereafter purged or anonymized per a scheduled job — subject to CA/legal confirmation.
- **DPDP Act 2023 alignment** `[ASSUMPTION, verify with counsel]`: explicit consent capture at registration for use of admission/identity data for benefit verification and (separately, opt-in) for brand targeting per Blueprint §16 ("With proper consent, privacy controls and lawful data practices"); a consent ledger (`consents` table: `user_id, purpose, granted_at, revoked_at`) should be added before any data-sharing-with-brands feature ships.
- **Latency targets**: p95 < 400ms for read endpoints (course discovery, wallet balance), p95 < 800ms for write endpoints involving file upload metadata (excludes actual file transfer time), admin queue list views p95 < 1s at MVP scale (≤10,000 students, per Blueprint §23 Month 7-9 target).

---

## 7. Metrics, KPIs & Phase 1 Acceptance Criteria

### 7.1 Primary Operational KPIs (mapped from Blueprint §24)

| KPI | Definition | Phase 1 Target (aligned to Blueprint §23 Months 1–4) |
|---|---|---|
| CAC (student) | Total acquisition spend ÷ registered students | Track against Blueprint §26 illustrative ₹100/student baseline |
| Institute verification turnaround | Time from `colleges.approval_status='pending'` to `verified` | ≤ 5 business days |
| Benefit claim audit turnaround | Time from `under_admin_audit` to `approved`/`rejected` | ≤ 7 business days |
| Creator delivery rate | `paid` deliverables ÷ `selected` campaign_applications | ≥ 70% |
| Disclosure compliance rate | Deliverables approved with `disclosure_tag_present=true` ÷ total approved | 100% (hard gate, so this should structurally always be 100% — track as a canary that the gate isn't being bypassed) |
| Payout processing time | `requested` → `completed` | ≤ 5 business days |
| Duplicate-admission flags caught | Count from nightly reconciliation job | Monitored, target trending to 0 false-negatives |

### 7.2 MVP Sign-Off Acceptance Criteria (Kanpur/Etawah Pilot)

Aligned to Blueprint §13 (beachhead) and §23 (Months 1–4 targets: 5 institutes / 500–1,000 students / 50–100 creators / 3–5 paid campaigns):

- [ ] At least **5 institutes** onboarded with `approval_status='verified'` and a signed `institute_agreements` record specifying `legal_qualification` and `tds_deductor`.
- [ ] Full admission journey (§4.1) demonstrable end-to-end for at least 10 real applications, including one disbursed benefit claim with a complete `audit_trail`.
- [ ] At least **1 live brand campaign** run end-to-end (§4.2) with at least one deliverable blocked at the ASCI gate and successfully revised, proving the gate is enforced, not just documented.
- [ ] Wallet ledger reconciles to zero variance between `SUM(ledger_entries)` and `wallets.available_balance + hold_balance` across all test accounts (double-entry integrity check).
- [ ] At least one **claw-back** scenario (§4.3) executed in staging without producing a negative wallet balance.
- [ ] RBAC matrix (§6.1) verified via automated access-control tests — an institute_admin token cannot read another college's applications; a brand_manager token cannot approve another brand's deliverables.
- [ ] PAN/KYC gate verified: a payout request above the configured threshold is blocked without `kyc_status='verified'`.
- [ ] Legal/CA sign-off obtained on: the institute agreement template's `legal_qualification` wording, the 194R/194C TDS mechanics, and the DPDP consent flow — **required before any real money moves**, independent of engineering readiness.
- [ ] District/course scoping confirmed: discovery UI shows only the 8 named UP districts and Pharmacy/Professional courses — no other course category or geography is browsable.

---

*End of PRD. All `[ASSUMPTION]` items require confirmation against the actual institute contracts, CA guidance, and legal review before Phase 1 pilot go-live — the source blueprint explicitly defers these to "applicable education, tax and other laws" and contract-specific terms.*
