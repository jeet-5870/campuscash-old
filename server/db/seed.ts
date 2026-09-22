import { client, db } from './index.ts';
import * as schema from './schema.ts';
import { encryptPII } from '../services/piiEncryption.ts';

export async function seedDatabase() {
  console.log('🌱 Checking database tables and seed initialization...');

  // Initialize SQLite tables using executeMultiple
  await client.executeMultiple(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      role TEXT NOT NULL,
      phone TEXT NOT NULL UNIQUE,
      email TEXT UNIQUE,
      password_hash TEXT NOT NULL,
      full_name TEXT NOT NULL,
      date_of_birth TEXT,
      gender TEXT,
      kyc_status TEXT NOT NULL DEFAULT 'unverified',
      pan_number TEXT,
      is_active INTEGER NOT NULL DEFAULT 1,
      last_login_at TEXT,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS colleges (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      city TEXT NOT NULL,
      district TEXT NOT NULL,
      state TEXT NOT NULL DEFAULT 'Uttar Pradesh',
      affiliation_body TEXT,
      affiliation_proof_url TEXT,
      approval_status TEXT NOT NULL DEFAULT 'pending',
      primary_contact_phone TEXT,
      primary_contact_email TEXT,
      onboarded_by TEXT,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS courses (
      id TEXT PRIMARY KEY,
      college_id TEXT NOT NULL REFERENCES colleges(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      category TEXT NOT NULL DEFAULT 'pharmacy',
      duration_months INTEGER,
      eligibility_criteria TEXT,
      is_active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS student_profiles (
      user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
      college_id TEXT REFERENCES colleges(id),
      course_id TEXT REFERENCES courses(id),
      city TEXT,
      district TEXT,
      student_id_number TEXT,
      id_card_url TEXT,
      verification_status TEXT NOT NULL DEFAULT 'unverified',
      instagram_handle TEXT,
      youtube_channel_url TEXT,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS institute_admins (
      user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
      college_id TEXT NOT NULL REFERENCES colleges(id),
      designation TEXT,
      permission_level TEXT NOT NULL DEFAULT 'standard'
    );

    CREATE TABLE IF NOT EXISTS brands (
      id TEXT PRIMARY KEY,
      legal_name TEXT NOT NULL,
      gstin TEXT,
      category TEXT,
      verification_status TEXT NOT NULL DEFAULT 'pending',
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS brand_managers (
      user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
      brand_id TEXT NOT NULL REFERENCES brands(id),
      permission_level TEXT NOT NULL DEFAULT 'standard'
    );

    CREATE TABLE IF NOT EXISTS institute_agreements (
      id TEXT PRIMARY KEY,
      college_id TEXT NOT NULL REFERENCES colleges(id),
      incentive_amount REAL NOT NULL,
      student_benefit_amount REAL NOT NULL,
      platform_fee_amount REAL NOT NULL,
      opportunity_fund_amount REAL NOT NULL DEFAULT 0,
      tds_deductor TEXT NOT NULL,
      legal_qualification TEXT NOT NULL DEFAULT 'benefit_only',
      contract_url TEXT NOT NULL,
      valid_from TEXT NOT NULL,
      valid_to TEXT,
      status TEXT NOT NULL DEFAULT 'active'
    );

    CREATE TABLE IF NOT EXISTS applications (
      id TEXT PRIMARY KEY,
      student_id TEXT NOT NULL REFERENCES users(id),
      college_id TEXT NOT NULL REFERENCES colleges(id),
      course_id TEXT NOT NULL REFERENCES courses(id),
      status TEXT NOT NULL DEFAULT 'submitted',
      proof_of_admission_url TEXT,
      academic_year TEXT NOT NULL,
      submitted_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      reviewed_by TEXT,
      reviewed_at TEXT
    );

    CREATE TABLE IF NOT EXISTS admission_benefit_claims (
      id TEXT PRIMARY KEY,
      application_id TEXT NOT NULL REFERENCES applications(id),
      student_id TEXT NOT NULL REFERENCES users(id),
      institute_agreement_id TEXT NOT NULL REFERENCES institute_agreements(id),
      claimed_amount REAL NOT NULL,
      approved_amount REAL,
      status TEXT NOT NULL DEFAULT 'pending_enrollment_proof',
      proof_docs TEXT NOT NULL DEFAULT '[]',
      institute_verified_by TEXT,
      institute_verified_at TEXT,
      admin_audited_by TEXT,
      admin_audited_at TEXT,
      audit_trail TEXT NOT NULL DEFAULT '[]',
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS campaigns (
      id TEXT PRIMARY KEY,
      brand_id TEXT NOT NULL REFERENCES brands(id),
      title TEXT NOT NULL,
      brief TEXT NOT NULL,
      content_guidelines TEXT,
      deliverable_type TEXT NOT NULL,
      budget_total REAL NOT NULL,
      per_creator_payout REAL NOT NULL,
      max_creators INTEGER NOT NULL,
      application_deadline TEXT NOT NULL,
      submission_deadline TEXT NOT NULL,
      target_districts TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'draft',
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS campaign_applications (
      id TEXT PRIMARY KEY,
      campaign_id TEXT NOT NULL REFERENCES campaigns(id),
      student_id TEXT NOT NULL REFERENCES users(id),
      status TEXT NOT NULL DEFAULT 'applied',
      pitch_note TEXT,
      applied_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      decided_at TEXT,
      decided_by TEXT
    );

    CREATE TABLE IF NOT EXISTS creator_deliverables (
      id TEXT PRIMARY KEY,
      campaign_application_id TEXT NOT NULL REFERENCES campaign_applications(id),
      submission_url TEXT NOT NULL,
      platform TEXT NOT NULL,
      caption_text TEXT,
      disclosure_tag_present INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'submitted',
      reviewer_id TEXT,
      reviewed_at TEXT,
      rejection_reason TEXT,
      revision_count INTEGER NOT NULL DEFAULT 0,
      submitted_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS wallets (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL UNIQUE REFERENCES users(id),
      available_balance REAL NOT NULL DEFAULT 0,
      hold_balance REAL NOT NULL DEFAULT 0,
      lifetime_earned REAL NOT NULL DEFAULT 0,
      lifetime_paid_out REAL NOT NULL DEFAULT 0,
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS ledger_entries (
      id TEXT PRIMARY KEY,
      wallet_id TEXT NOT NULL REFERENCES wallets(id),
      entry_type TEXT NOT NULL,
      amount REAL NOT NULL,
      source_type TEXT NOT NULL,
      source_id TEXT NOT NULL,
      balance_after REAL NOT NULL,
      note TEXT,
      created_by TEXT,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS bank_accounts (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id),
      account_holder_name TEXT NOT NULL,
      account_number TEXT NOT NULL,
      ifsc TEXT,
      upiId TEXT,
      verification_status TEXT NOT NULL DEFAULT 'pending',
      verified_at TEXT
    );

    CREATE TABLE IF NOT EXISTS payout_requests (
      id TEXT PRIMARY KEY,
      wallet_id TEXT NOT NULL REFERENCES wallets(id),
      requested_amount REAL NOT NULL,
      bank_account_id TEXT NOT NULL REFERENCES bank_accounts(id),
      status TEXT NOT NULL DEFAULT 'requested',
      tds_amount REAL NOT NULL DEFAULT 0,
      net_amount REAL,
      processed_by TEXT,
      processed_at TEXT,
      failure_reason TEXT,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS referrals (
      id TEXT PRIMARY KEY,
      referrer_user_id TEXT NOT NULL REFERENCES users(id),
      referred_user_id TEXT REFERENCES users(id),
      referral_code TEXT NOT NULL UNIQUE,
      status TEXT NOT NULL DEFAULT 'issued',
      reward_amount REAL,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS audit_logs (
      id TEXT PRIMARY KEY,
      actor_id TEXT,
      action TEXT NOT NULL,
      entity_type TEXT NOT NULL,
      entity_id TEXT NOT NULL,
      before_state TEXT,
      after_state TEXT,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
  `);

  // Check if data is already seeded
  const existingUsers = await db.select().from(schema.users);
  if (existingUsers.length > 0) {
    console.log('✅ Database already initialized with seed data.');
    return;
  }

  // 1. Users
  const userStudent = {
    id: 'usr_student_01',
    role: 'student',
    phone: '+919876543210',
    email: 'rohan.sharma@gmail.com',
    passwordHash: 'hashed_password_123',
    fullName: 'Rohan Sharma',
    dateOfBirth: encryptPII('2004-05-15'),
    gender: 'Male',
    kycStatus: 'verified',
    panNumber: encryptPII('ABCDE1234F'),
    isActive: true,
  };

  const userStudent2 = {
    id: 'usr_student_02',
    role: 'student',
    phone: '+919812345678',
    email: 'ananya.gupta@gmail.com',
    passwordHash: 'hashed_password_123',
    fullName: 'Ananya Gupta',
    dateOfBirth: encryptPII('2005-08-22'),
    gender: 'Female',
    kycStatus: 'unverified',
    panNumber: null,
    isActive: true,
  };

  const userInstAdmin = {
    id: 'usr_inst_admin_01',
    role: 'institute_admin',
    phone: '+919988776655',
    email: 'admin@kanpurpharmacy.edu.in',
    passwordHash: 'hashed_password_123',
    fullName: 'Dr. Vikas Verma',
    dateOfBirth: null,
    gender: 'Male',
    kycStatus: 'verified',
    panNumber: null,
    isActive: true,
  };

  const userBrandManager = {
    id: 'usr_brand_mgr_01',
    role: 'brand_manager',
    phone: '+919765432109',
    email: 'priya@chaipoint.com',
    passwordHash: 'hashed_password_123',
    fullName: 'Priya Mehta',
    dateOfBirth: null,
    gender: 'Female',
    kycStatus: 'verified',
    panNumber: null,
    isActive: true,
  };

  const userSuperAdmin = {
    id: 'usr_super_admin_01',
    role: 'super_admin',
    phone: '+919000000000',
    email: 'ops@campuscash.in',
    passwordHash: 'hashed_password_123',
    fullName: 'Ankit Kumar (Ops Super Admin)',
    dateOfBirth: null,
    gender: 'Male',
    kycStatus: 'verified',
    panNumber: encryptPII('XYZPS9999A'),
    isActive: true,
  };

  await db.insert(schema.users).values([userStudent, userStudent2, userInstAdmin, userBrandManager, userSuperAdmin]);

  // 2. Colleges (UP Beachhead: Kanpur, Etawah, Agra, Lucknow)
  const college1 = {
    id: 'col_kanpur_01',
    name: 'Kanpur Institute of Pharmaceutical Sciences',
    city: 'Kanpur',
    district: 'Kanpur',
    state: 'Uttar Pradesh',
    affiliationBody: 'PCI & AKTU, Lucknow',
    affiliationProofUrl: '/uploads/affiliation_kanpur.pdf',
    approvalStatus: 'verified',
    primaryContactPhone: '+915122345678',
    primaryContactEmail: 'info@kips.edu.in',
    onboardedBy: userSuperAdmin.id,
  };

  const college2 = {
    id: 'col_etawah_01',
    name: 'Etawah College of Pharmacy & Allied Sciences',
    city: 'Etawah',
    district: 'Etawah',
    state: 'Uttar Pradesh',
    affiliationBody: 'UPSMFAC, Lucknow',
    affiliationProofUrl: '/uploads/affiliation_etawah.pdf',
    approvalStatus: 'verified',
    primaryContactPhone: '+915688998877',
    primaryContactEmail: 'contact@etawahpharmacy.ac.in',
    onboardedBy: userSuperAdmin.id,
  };

  const college3 = {
    id: 'col_lucknow_01',
    name: 'Lucknow City College of Professional Studies',
    city: 'Lucknow',
    district: 'Lucknow',
    state: 'Uttar Pradesh',
    affiliationBody: 'AKTU Lucknow',
    affiliationProofUrl: '/uploads/affiliation_lucknow.pdf',
    approvalStatus: 'pending',
    primaryContactPhone: '+915229988776',
    primaryContactEmail: 'admissions@lccps.edu.in',
    onboardedBy: userSuperAdmin.id,
  };

  await db.insert(schema.colleges).values([college1, college2, college3]);

  // 3. Institute Admins
  await db.insert(schema.instituteAdmins).values([
    {
      userId: userInstAdmin.id,
      collegeId: college1.id,
      designation: 'Director of Admissions',
      permissionLevel: 'owner',
    }
  ]);

  // 4. Courses
  const course1 = {
    id: 'crs_dpharm_01',
    collegeId: college1.id,
    name: 'Diploma in Pharmacy (D.Pharm)',
    category: 'pharmacy',
    durationMonths: 24,
    eligibilityCriteria: JSON.stringify({ minPercentage: 45, requiredStream: 'Physics, Chemistry, Biology/Maths' }),
    isActive: true,
  };

  const course2 = {
    id: 'crs_bpharm_01',
    collegeId: college1.id,
    name: 'Bachelor of Pharmacy (B.Pharm)',
    category: 'pharmacy',
    durationMonths: 48,
    eligibilityCriteria: JSON.stringify({ minPercentage: 50, requiredStream: 'Science (PCB/PCM)' }),
    isActive: true,
  };

  const course3 = {
    id: 'crs_gnm_01',
    collegeId: college2.id,
    name: 'General Nursing & Midwifery (GNM)',
    category: 'nursing',
    durationMonths: 36,
    eligibilityCriteria: JSON.stringify({ minPercentage: 40, requiredStream: '10+2 Any Stream' }),
    isActive: true,
  };

  await db.insert(schema.courses).values([course1, course2, course3]);

  // 5. Student Profiles
  await db.insert(schema.studentProfiles).values([
    {
      userId: userStudent.id,
      collegeId: college1.id,
      courseId: course1.id,
      city: 'Kanpur',
      district: 'Kanpur',
      studentIdNumber: 'KIPS-2026-PH042',
      idCardUrl: '/uploads/id_rohan.png',
      verificationStatus: 'verified',
      instagramHandle: '@rohan_kanpur_creator',
      youtubeChannelUrl: 'https://youtube.com/@rohan_vlogs_up',
    },
    {
      userId: userStudent2.id,
      collegeId: college2.id,
      courseId: course3.id,
      city: 'Etawah',
      district: 'Etawah',
      studentIdNumber: 'ECP-2026-N109',
      idCardUrl: '/uploads/id_ananya.png',
      verificationStatus: 'verified',
      instagramHandle: '@ananya_etawah_official',
      youtubeChannelUrl: 'https://youtube.com/@ananya_daily',
    }
  ]);

  // 6. Brands & Brand Managers
  const brand1 = {
    id: 'brd_chaipoint_01',
    legalName: 'Chai Point UP Regional Ventures Pvt Ltd',
    gstin: '09AAACC1234D1Z5',
    category: 'food',
    verificationStatus: 'verified',
  };

  await db.insert(schema.brands).values([brand1]);
  await db.insert(schema.brandManagers).values([
    {
      userId: userBrandManager.id,
      brandId: brand1.id,
      permissionLevel: 'owner',
    }
  ]);

  // 7. Institute Agreements (Commercial Split)
  const agreement1 = {
    id: 'agr_kips_2026',
    collegeId: college1.id,
    incentiveAmount: 10000,
    studentBenefitAmount: 6000,
    platformFeeAmount: 3000,
    opportunityFundAmount: 1000,
    tdsDeductor: 'campuscash',
    legalQualification: 'benefit_only',
    contractUrl: '/uploads/contracts/kips_agreement_2026.pdf',
    validFrom: '2026-01-01',
    validTo: '2027-12-31',
    status: 'active',
  };

  await db.insert(schema.instituteAgreements).values([agreement1]);

  // 8. Applications & Benefit Claims
  const app1 = {
    id: 'app_rohan_01',
    studentId: userStudent.id,
    collegeId: college1.id,
    courseId: course1.id,
    status: 'enrolled',
    proofOfAdmissionUrl: '/uploads/fee_receipt_rohan.pdf',
    academicYear: '2026-2027',
    submittedAt: '2026-06-10T10:00:00Z',
    reviewedBy: userInstAdmin.id,
    reviewedAt: '2026-06-12T14:30:00Z',
  };

  await db.insert(schema.applications).values([app1]);

  const claim1 = {
    id: 'clm_rohan_01',
    applicationId: app1.id,
    studentId: userStudent.id,
    instituteAgreementId: agreement1.id,
    claimedAmount: 6000,
    approvedAmount: 6000,
    status: 'disbursed',
    proofDocs: JSON.stringify([{ type: 'fee_receipt', url: '/uploads/fee_receipt_rohan.pdf', uploaded_at: '2026-06-10' }]),
    instituteVerifiedBy: userInstAdmin.id,
    instituteVerifiedAt: '2026-06-13T11:00:00Z',
    adminAuditedBy: userSuperAdmin.id,
    adminAuditedAt: '2026-06-14T09:15:00Z',
    auditTrail: JSON.stringify([
      { actor_id: userStudent.id, action: 'CLAIM_SUBMITTED', note: 'Claim created with fee receipt proof.', at: '2026-06-10T10:00:00Z' },
      { actor_id: userInstAdmin.id, action: 'INSTITUTE_VERIFIED', note: 'Confirmed fee paid ₹45,000 for term 1.', at: '2026-06-13T11:00:00Z' },
      { actor_id: userSuperAdmin.id, action: 'ADMIN_AUDITED_APPROVED', note: 'Audited against agreement split. Disbursement approved.', at: '2026-06-14T09:15:00Z' }
    ]),
  };

  await db.insert(schema.admissionBenefitClaims).values([claim1]);

  // 9. Campaigns & Creator Deliverables
  const campaign1 = {
    id: 'cmp_chai_01',
    brandId: brand1.id,
    title: 'Kanpur Campus Chai & Chill Reels Campaign',
    brief: `Create an aesthetic 30-second Instagram Reel highlighting Chai Point's new student monsoon combos available near Kanpur University campus.

[MANDATORY ASCI COMPLIANCE DISCLOSURE]
You MUST include upfront disclosure in the caption: "#Ad #Sponsored #CampusCashPartner" in the first 3 lines of your caption per ASCI & regulatory guidelines. Submissions lacking this disclosure will be automatically BLOCKED from approval.`,
    contentGuidelines: 'Show the product clearly, mention the 15% student discount code "CAMPUSCHAI", keep vibe upbeat and energetic.',
    deliverableType: 'instagram_reel',
    budgetTotal: 15000,
    perCreatorPayout: 1500,
    maxCreators: 10,
    applicationDeadline: '2026-10-15T23:59:59Z',
    submissionDeadline: '2026-10-25T23:59:59Z',
    targetDistricts: JSON.stringify(['Kanpur', 'Etawah', 'Lucknow']),
    status: 'active',
  };

  await db.insert(schema.campaigns).values([campaign1]);

  const cmpApp1 = {
    id: 'capp_rohan_01',
    campaignId: campaign1.id,
    studentId: userStudent.id,
    status: 'selected',
    pitchNote: 'I have 12k followers on IG from Kanpur colleges. Can create vibrant reel!',
    appliedAt: '2026-09-01T12:00:00Z',
    decidedAt: '2026-09-02T16:00:00Z',
    decidedBy: userBrandManager.id,
  };

  await db.insert(schema.campaignApplications).values([cmpApp1]);

  const deliverable1 = {
    id: 'del_rohan_01',
    campaignApplicationId: cmpApp1.id,
    submissionUrl: 'https://instagram.com/reel/Cx987654321/',
    platform: 'instagram',
    captionText: 'Studying for D.Pharm exams at Chai Point Kanpur! ☕📖 Best student combos in town! #Ad #Sponsored #CampusCashPartner #ChaiPointKanpur',
    disclosureTagPresent: true,
    status: 'approved',
    reviewerId: userBrandManager.id,
    reviewedAt: '2026-09-05T14:20:00Z',
    rejectionReason: null,
    revisionCount: 0,
  };

  await db.insert(schema.creatorDeliverables).values([deliverable1]);

  // 10. Wallets & Double-Entry Ledger
  const walletStudent = {
    id: 'wlt_rohan_01',
    userId: userStudent.id,
    availableBalance: 7500,
    holdBalance: 0,
    lifetimeEarned: 7500,
    lifetimePaidOut: 0,
  };

  const walletStudent2 = {
    id: 'wlt_ananya_01',
    userId: userStudent2.id,
    availableBalance: 0,
    holdBalance: 0,
    lifetimeEarned: 0,
    lifetimePaidOut: 0,
  };

  await db.insert(schema.wallets).values([walletStudent, walletStudent2]);

  // Double-entry ledger history for Rohan
  await db.insert(schema.ledgerEntries).values([
    {
      id: 'ldg_001',
      walletId: walletStudent.id,
      entryType: 'credit',
      amount: 6000,
      sourceType: 'admission_benefit',
      sourceId: claim1.id,
      balanceAfter: 6000,
      note: 'Admission benefit disbursed for D.Pharm enrollment at KIPS Kanpur.',
      createdBy: userSuperAdmin.id,
      createdAt: '2026-06-14T09:15:00Z',
    },
    {
      id: 'ldg_002',
      walletId: walletStudent.id,
      entryType: 'credit',
      amount: 1500,
      sourceType: 'campaign_payout',
      sourceId: deliverable1.id,
      balanceAfter: 7500,
      note: 'Creator payout credited for Chai Point Instagram Reel campaign.',
      createdBy: userBrandManager.id,
      createdAt: '2026-09-05T14:20:00Z',
    }
  ]);

  // 11. Bank Account & Sample Audit Log
  const bankAcc1 = {
    id: 'bnk_rohan_01',
    userId: userStudent.id,
    accountHolderName: 'Rohan Sharma',
    accountNumber: encryptPII('9182736450192837'),
    ifsc: 'SBIN0001234',
    upiId: 'rohan@upi',
    verificationStatus: 'verified',
    verifiedAt: '2026-06-01T10:00:00Z',
  };

  await db.insert(schema.bankAccounts).values([bankAcc1]);

  await db.insert(schema.auditLogs).values([
    {
      id: 'aud_001',
      actorId: userSuperAdmin.id,
      action: 'SYSTEM_INITIALIZED',
      entityType: 'system',
      entityId: 'sys_root',
      beforeState: null,
      afterState: JSON.stringify({ status: 'active', environment: 'production_mvp' }),
      createdAt: '2026-09-01T00:00:00Z',
    }
  ]);

  console.log('✅ Database seeded successfully!');
}
