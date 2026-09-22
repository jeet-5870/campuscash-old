import { sqliteTable, text, integer, real } from 'drizzle-orm/sqlite-core';
import { sql } from 'drizzle-orm';

// 1. Users
export const users = sqliteTable('users', {
  id: text('id').primaryKey(),
  role: text('role').notNull(),
  phone: text('phone').notNull().unique(),
  email: text('email').unique(),
  passwordHash: text('password_hash').notNull(),
  fullName: text('full_name').notNull(),
  dateOfBirth: text('date_of_birth'),
  gender: text('gender'),
  kycStatus: text('kyc_status').notNull().default('unverified'),
  panNumber: text('pan_number'),
  isActive: integer('is_active', { mode: 'boolean' }).notNull().default(true),
  lastLoginAt: text('last_login_at'),
  createdAt: text('created_at').notNull().default(sql`(CURRENT_TIMESTAMP)`),
  updatedAt: text('updated_at').notNull().default(sql`(CURRENT_TIMESTAMP)`)
});

// 2. Student Profiles
export const studentProfiles = sqliteTable('student_profiles', {
  userId: text('user_id').primaryKey().references(() => users.id, { onDelete: 'cascade' }),
  collegeId: text('college_id').references(() => colleges.id),
  courseId: text('course_id').references(() => courses.id),
  city: text('city'),
  district: text('district'),
  studentIdNumber: text('student_id_number'),
  idCardUrl: text('id_card_url'),
  verificationStatus: text('verification_status').notNull().default('unverified'),
  instagramHandle: text('instagram_handle'),
  youtubeChannelUrl: text('youtube_channel_url'),
  createdAt: text('created_at').notNull().default(sql`(CURRENT_TIMESTAMP)`)
});

// 3. Institute Admins
export const instituteAdmins = sqliteTable('institute_admins', {
  userId: text('user_id').primaryKey().references(() => users.id, { onDelete: 'cascade' }),
  collegeId: text('college_id').notNull().references(() => colleges.id),
  designation: text('designation'),
  permissionLevel: text('permission_level').notNull().default('standard')
});

// 4. Brand Managers
export const brandManagers = sqliteTable('brand_managers', {
  userId: text('user_id').primaryKey().references(() => users.id, { onDelete: 'cascade' }),
  brandId: text('brand_id').notNull().references(() => brands.id),
  permissionLevel: text('permission_level').notNull().default('standard')
});

// 5. Colleges
export const colleges = sqliteTable('colleges', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  city: text('city').notNull(),
  district: text('district').notNull(),
  state: text('state').notNull().default('Uttar Pradesh'),
  affiliationBody: text('affiliation_body'),
  affiliationProofUrl: text('affiliation_proof_url'),
  approvalStatus: text('approval_status').notNull().default('pending'),
  primaryContactPhone: text('primary_contact_phone'),
  primaryContactEmail: text('primary_contact_email'),
  onboardedBy: text('onboarded_by').references(() => users.id),
  createdAt: text('created_at').notNull().default(sql`(CURRENT_TIMESTAMP)`)
});

// 6. Courses
export const courses = sqliteTable('courses', {
  id: text('id').primaryKey(),
  collegeId: text('college_id').notNull().references(() => colleges.id, { onDelete: 'cascade' }),
  name: text('name').notNull(),
  category: text('category').notNull().default('pharmacy'),
  durationMonths: integer('duration_months'),
  eligibilityCriteria: text('eligibility_criteria'),
  isActive: integer('is_active', { mode: 'boolean' }).notNull().default(true),
  createdAt: text('created_at').notNull().default(sql`(CURRENT_TIMESTAMP)`)
});

// 7. Institute Agreements
export const instituteAgreements = sqliteTable('institute_agreements', {
  id: text('id').primaryKey(),
  collegeId: text('college_id').notNull().references(() => colleges.id),
  incentiveAmount: real('incentive_amount').notNull(),
  studentBenefitAmount: real('student_benefit_amount').notNull(),
  platformFeeAmount: real('platform_fee_amount').notNull(),
  opportunityFundAmount: real('opportunity_fund_amount').notNull().default(0),
  tdsDeductor: text('tds_deductor').notNull(),
  legalQualification: text('legal_qualification').notNull().default('benefit_only'),
  contractUrl: text('contract_url').notNull(),
  validFrom: text('valid_from').notNull(),
  validTo: text('valid_to'),
  status: text('status').notNull().default('active')
});

// 8. Applications
export const applications = sqliteTable('applications', {
  id: text('id').primaryKey(),
  studentId: text('student_id').notNull().references(() => users.id),
  collegeId: text('college_id').notNull().references(() => colleges.id),
  courseId: text('course_id').notNull().references(() => courses.id),
  status: text('status').notNull().default('submitted'),
  proofOfAdmissionUrl: text('proof_of_admission_url'),
  academicYear: text('academic_year').notNull(),
  submittedAt: text('submitted_at').notNull().default(sql`(CURRENT_TIMESTAMP)`),
  reviewedBy: text('reviewed_by').references(() => users.id),
  reviewedAt: text('reviewed_at')
});

// 9. Admission Benefit Claims
export const admissionBenefitClaims = sqliteTable('admission_benefit_claims', {
  id: text('id').primaryKey(),
  applicationId: text('application_id').notNull().references(() => applications.id),
  studentId: text('student_id').notNull().references(() => users.id),
  instituteAgreementId: text('institute_agreement_id').notNull().references(() => instituteAgreements.id),
  claimedAmount: real('claimed_amount').notNull(),
  approvedAmount: real('approved_amount'),
  status: text('status').notNull().default('pending_enrollment_proof'),
  proofDocs: text('proof_docs').notNull().default('[]'),
  instituteVerifiedBy: text('institute_verified_by').references(() => users.id),
  instituteVerifiedAt: text('institute_verified_at'),
  adminAuditedBy: text('admin_audited_by').references(() => users.id),
  adminAuditedAt: text('admin_audited_at'),
  auditTrail: text('audit_trail').notNull().default('[]'),
  createdAt: text('created_at').notNull().default(sql`(CURRENT_TIMESTAMP)`)
});

// 10. Brands
export const brands = sqliteTable('brands', {
  id: text('id').primaryKey(),
  legalName: text('legal_name').notNull(),
  gstin: text('gstin'),
  category: text('category'),
  verificationStatus: text('verification_status').notNull().default('pending'),
  createdAt: text('created_at').notNull().default(sql`(CURRENT_TIMESTAMP)`)
});

// 11. Campaigns
export const campaigns = sqliteTable('campaigns', {
  id: text('id').primaryKey(),
  brandId: text('brand_id').notNull().references(() => brands.id),
  title: text('title').notNull(),
  brief: text('brief').notNull(),
  contentGuidelines: text('content_guidelines'),
  deliverableType: text('deliverable_type').notNull(),
  budgetTotal: real('budget_total').notNull(),
  perCreatorPayout: real('per_creator_payout').notNull(),
  maxCreators: integer('max_creators').notNull(),
  applicationDeadline: text('application_deadline').notNull(),
  submissionDeadline: text('submission_deadline').notNull(),
  targetDistricts: text('target_districts').notNull(),
  status: text('status').notNull().default('draft'),
  createdAt: text('created_at').notNull().default(sql`(CURRENT_TIMESTAMP)`)
});

// 12. Campaign Applications
export const campaignApplications = sqliteTable('campaign_applications', {
  id: text('id').primaryKey(),
  campaignId: text('campaign_id').notNull().references(() => campaigns.id),
  studentId: text('student_id').notNull().references(() => users.id),
  status: text('status').notNull().default('applied'),
  pitchNote: text('pitch_note'),
  appliedAt: text('applied_at').notNull().default(sql`(CURRENT_TIMESTAMP)`),
  decidedAt: text('decided_at'),
  decidedBy: text('decided_by').references(() => users.id)
});

// 13. Creator Deliverables
export const creatorDeliverables = sqliteTable('creator_deliverables', {
  id: text('id').primaryKey(),
  campaignApplicationId: text('campaign_application_id').notNull().references(() => campaignApplications.id),
  submissionUrl: text('submission_url').notNull(),
  platform: text('platform').notNull(),
  captionText: text('caption_text'),
  disclosureTagPresent: integer('disclosure_tag_present', { mode: 'boolean' }).notNull().default(false),
  status: text('status').notNull().default('submitted'),
  reviewerId: text('reviewer_id').references(() => users.id),
  reviewedAt: text('reviewed_at'),
  rejectionReason: text('rejection_reason'),
  revisionCount: integer('revision_count').notNull().default(0),
  submittedAt: text('submitted_at').notNull().default(sql`(CURRENT_TIMESTAMP)`)
});

// 14. Wallets
export const wallets = sqliteTable('wallets', {
  id: text('id').primaryKey(),
  userId: text('user_id').notNull().unique().references(() => users.id),
  availableBalance: real('available_balance').notNull().default(0),
  holdBalance: real('hold_balance').notNull().default(0),
  lifetimeEarned: real('lifetime_earned').notNull().default(0),
  lifetimePaidOut: real('lifetime_paid_out').notNull().default(0),
  updatedAt: text('updated_at').notNull().default(sql`(CURRENT_TIMESTAMP)`)
});

// 15. Ledger Entries
export const ledgerEntries = sqliteTable('ledger_entries', {
  id: text('id').primaryKey(),
  walletId: text('wallet_id').notNull().references(() => wallets.id),
  entryType: text('entry_type').notNull(),
  amount: real('amount').notNull(),
  sourceType: text('source_type').notNull(),
  sourceId: text('source_id').notNull(),
  balanceAfter: real('balance_after').notNull(),
  note: text('note'),
  createdBy: text('created_by').references(() => users.id),
  createdAt: text('created_at').notNull().default(sql`(CURRENT_TIMESTAMP)`)
});

// 16. Bank Accounts
export const bankAccounts = sqliteTable('bank_accounts', {
  id: text('id').primaryKey(),
  userId: text('user_id').notNull().references(() => users.id),
  accountHolderName: text('account_holder_name').notNull(),
  accountNumber: text('account_number').notNull(),
  ifsc: text('ifsc'),
  upiId: text('upi_id'),
  verificationStatus: text('verification_status').notNull().default('pending'),
  verifiedAt: text('verified_at')
});

// 17. Payout Requests
export const payoutRequests = sqliteTable('payout_requests', {
  id: text('id').primaryKey(),
  walletId: text('wallet_id').notNull().references(() => wallets.id),
  requestedAmount: real('requested_amount').notNull(),
  bankAccountId: text('bank_account_id').notNull().references(() => bankAccounts.id),
  status: text('status').notNull().default('requested'),
  tdsAmount: real('tds_amount').notNull().default(0),
  netAmount: real('net_amount'),
  processedBy: text('processed_by').references(() => users.id),
  processedAt: text('processed_at'),
  failureReason: text('failure_reason'),
  createdAt: text('created_at').notNull().default(sql`(CURRENT_TIMESTAMP)`)
});

// 18. Referrals
export const referrals = sqliteTable('referrals', {
  id: text('id').primaryKey(),
  referrerUserId: text('referrer_user_id').notNull().references(() => users.id),
  referredUserId: text('referred_user_id').references(() => users.id),
  referralCode: text('referral_code').notNull().unique(),
  status: text('status').notNull().default('issued'),
  rewardAmount: real('reward_amount'),
  createdAt: text('created_at').notNull().default(sql`(CURRENT_TIMESTAMP)`)
});

// 19. Audit Logs
export const auditLogs = sqliteTable('audit_logs', {
  id: text('id').primaryKey(),
  actorId: text('actor_id').references(() => users.id),
  action: text('action').notNull(),
  entityType: text('entity_type').notNull(),
  entityId: text('entity_id').notNull(),
  beforeState: text('before_state'),
  afterState: text('after_state'),
  createdAt: text('created_at').notNull().default(sql`(CURRENT_TIMESTAMP)`)
});
