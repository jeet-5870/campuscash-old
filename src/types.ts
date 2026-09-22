export type UserRole = 'student' | 'institute_admin' | 'brand_manager' | 'super_admin';

export interface User {
  id: string;
  role: UserRole;
  phone: string;
  email: string | null;
  fullName: string;
  kycStatus: 'unverified' | 'pending' | 'verified' | 'rejected';
  panMasked: string;
  panDecrypted?: string | null;
  isPanCaptured: boolean;
  studentProfile?: StudentProfile;
  instituteAdmin?: { collegeId: string; designation: string };
  brandManager?: { brandId: string };
}

export interface StudentProfile {
  userId: string;
  collegeId?: string | null;
  courseId?: string | null;
  city?: string | null;
  district?: string | null;
  studentIdNumber?: string | null;
  idCardUrl?: string | null;
  verificationStatus: string;
  instagramHandle?: string | null;
  youtubeChannelUrl?: string | null;
}

export interface College {
  id: string;
  name: string;
  city: string;
  district: string;
  state: string;
  affiliationBody?: string | null;
  affiliationProofUrl?: string | null;
  approvalStatus: 'pending' | 'verified' | 'suspended' | 'rejected';
  primaryContactPhone?: string | null;
  primaryContactEmail?: string | null;
  courses?: Course[];
  agreement?: InstituteAgreement | null;
}

export interface Course {
  id: string;
  collegeId: string;
  name: string;
  category: string;
  durationMonths?: number | null;
  eligibilityCriteria?: {
    minPercentage?: number;
    requiredStream?: string;
  } | null;
  isActive: boolean;
  college?: College | null;
}

export interface InstituteAgreement {
  id: string;
  collegeId: string;
  incentiveAmount: number;
  studentBenefitAmount: number;
  platformFeeAmount: number;
  opportunityFundAmount: number;
  tdsDeductor: 'institute' | 'campuscash';
  legalQualification: 'benefit_only' | 'scholarship' | 'fee_waiver' | 'referral_service';
  contractUrl: string;
  validFrom: string;
  validTo?: string | null;
  status: 'active' | 'expired' | 'terminated';
}

export interface Application {
  id: string;
  studentId: string;
  collegeId: string;
  courseId: string;
  status: 'submitted' | 'under_review' | 'admitted' | 'rejected' | 'enrolled' | 'dropped';
  proofOfAdmissionUrl?: string | null;
  academicYear: string;
  submittedAt: string;
  reviewedBy?: string | null;
  reviewedAt?: string | null;
  college?: College | null;
  course?: Course | null;
  student?: User | null;
  benefitClaim?: AdmissionBenefitClaim | null;
}

export interface AuditTrailEntry {
  actor_id: string;
  action: string;
  note: string;
  at: string;
}

export interface AdmissionBenefitClaim {
  id: string;
  applicationId: string;
  studentId: string;
  instituteAgreementId: string;
  claimedAmount: number;
  approvedAmount?: number | null;
  status: 'pending_enrollment_proof' | 'under_institute_verification' | 'under_admin_audit' | 'approved' | 'rejected' | 'disbursed' | 'clawed_back';
  proofDocs: Array<{ type: string; url: string; uploaded_at: string }>;
  instituteVerifiedBy?: string | null;
  instituteVerifiedAt?: string | null;
  adminAuditedBy?: string | null;
  adminAuditedAt?: string | null;
  auditTrail: AuditTrailEntry[];
  application?: Application | null;
  college?: College | null;
  student?: User | null;
  agreement?: InstituteAgreement | null;
}

export interface Brand {
  id: string;
  legalName: string;
  gstin?: string | null;
  category?: string | null;
  verificationStatus: string;
}

export interface Campaign {
  id: string;
  brandId: string;
  title: string;
  brief: string;
  contentGuidelines?: string | null;
  deliverableType: 'instagram_reel' | 'youtube_short' | 'ugc_video';
  budgetTotal: number;
  perCreatorPayout: number;
  maxCreators: number;
  applicationDeadline: string;
  submissionDeadline: string;
  targetDistricts: string[];
  status: 'draft' | 'active' | 'closed' | 'archived';
  brand?: Brand | null;
}

export interface CampaignApplication {
  id: string;
  campaignId: string;
  studentId: string;
  status: 'applied' | 'shortlisted' | 'selected' | 'rejected' | 'withdrawn';
  pitchNote?: string | null;
  appliedAt: string;
  decidedAt?: string | null;
  campaign?: Campaign | null;
  student?: User | null;
  studentProfile?: StudentProfile | null;
  deliverable?: CreatorDeliverable | null;
}

export interface CreatorDeliverable {
  id: string;
  campaignApplicationId: string;
  submissionUrl: string;
  platform: string;
  captionText?: string | null;
  disclosureTagPresent: boolean;
  status: 'submitted' | 'under_review' | 'revision_requested' | 'approved' | 'rejected' | 'paid';
  reviewerId?: string | null;
  reviewedAt?: string | null;
  rejectionReason?: string | null;
  revisionCount: number;
  submittedAt: string;
  campaignApplication?: CampaignApplication | null;
  campaign?: Campaign | null;
  student?: User | null;
}

export interface Wallet {
  id: string;
  userId: string;
  availableBalance: number;
  holdBalance: number;
  lifetimeEarned: number;
  lifetimePaidOut: number;
  updatedAt: string;
}

export interface LedgerEntry {
  id: string;
  walletId: string;
  entryType: 'credit' | 'debit' | 'hold' | 'release_hold' | 'disbursed' | 'tds_deduction' | 'reversal';
  amount: number;
  sourceType: 'admission_benefit' | 'campaign_payout' | 'referral' | 'adjustment';
  sourceId: string;
  balanceAfter: number;
  note?: string | null;
  createdBy?: string | null;
  createdAt: string;
}

export interface BankAccount {
  id: string;
  userId: string;
  accountHolderName: string;
  accountNumberMasked: string;
  ifsc?: string | null;
  upiId?: string | null;
  verificationStatus: string;
}

export interface PayoutRequest {
  id: string;
  walletId: string;
  requestedAmount: number;
  bankAccountId: string;
  status: 'requested' | 'admin_review' | 'processing' | 'completed' | 'failed' | 'reversed';
  tdsAmount: number;
  netAmount: number;
  processedBy?: string | null;
  processedAt?: string | null;
  failureReason?: string | null;
  createdAt: string;
  student?: {
    id: string;
    fullName: string;
    phone: string;
    kycStatus: string;
    panMasked: string;
  } | null;
  bankAccount?: {
    id: string;
    accountHolderName: string;
    accountNumberMasked: string;
    ifsc?: string | null;
    upiId?: string | null;
  } | null;
}

export interface AuditLog {
  id: string;
  actorId?: string | null;
  action: string;
  entityType: string;
  entityId: string;
  beforeState?: string | null;
  afterState?: string | null;
  createdAt: string;
}
