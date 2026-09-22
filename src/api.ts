import {
  User, College, Course, Application, AdmissionBenefitClaim,
  Campaign, CampaignApplication, CreatorDeliverable, Wallet,
  LedgerEntry, BankAccount, PayoutRequest, AuditLog
} from './types';

const API_BASE = '/api';

async function request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const res = await fetch(`${API_BASE}${endpoint}`, {
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
    ...options,
  });

  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'API Request failed');
  }
  return data as T;
}

export const api = {
  // Auth & Persona
  getMe: () => request<User>('/auth/me'),
  switchPersona: (role: string) => request<{ success: boolean; user: User }>('/auth/switch-persona', {
    method: 'POST',
    body: JSON.stringify({ role }),
  }),
  verifyKyc: (panNumber: string) => request<{ success: boolean }>('/auth/verify-kyc', {
    method: 'POST',
    body: JSON.stringify({ panNumber }),
  }),

  // Discovery (Colleges & Courses)
  getColleges: (district?: string) => request<College[]>(`/colleges${district ? `?district=${district}` : ''}`),
  getCourses: (category?: string, district?: string) => {
    const params = new URLSearchParams();
    if (category) params.append('category', category);
    if (district) params.append('district', district);
    return request<Course[]>(`/colleges/courses?${params.toString()}`);
  },

  // Applications
  getApplications: (params: { studentId?: string; collegeId?: string; status?: string } = {}) => {
    const searchParams = new URLSearchParams();
    if (params.studentId) searchParams.append('studentId', params.studentId);
    if (params.collegeId) searchParams.append('collegeId', params.collegeId);
    if (params.status) searchParams.append('status', params.status);
    return request<Application[]>(`/applications?${searchParams.toString()}`);
  },
  submitApplication: (data: { studentId: string; collegeId: string; courseId: string; academicYear?: string }) =>
    request<{ success: boolean; application: Application }>('/applications', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  updateApplicationStatus: (id: string, status: string, reviewedBy?: string) =>
    request<{ success: boolean }>(`/applications/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status, reviewedBy }),
    }),
  uploadApplicationProof: async (applicationId: string, file: File) => {
    const formData = new FormData();
    formData.append('proofFile', file);
    const res = await fetch(`/api/applications/${applicationId}/proof`, {
      method: 'POST',
      body: formData,
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to upload proof');
    return data as { success: boolean; proofUrl: string };
  },

  // Benefit Claims
  getBenefitClaims: (params: { studentId?: string; collegeId?: string; status?: string } = {}) => {
    const searchParams = new URLSearchParams();
    if (params.studentId) searchParams.append('studentId', params.studentId);
    if (params.collegeId) searchParams.append('collegeId', params.collegeId);
    if (params.status) searchParams.append('status', params.status);
    return request<AdmissionBenefitClaim[]>(`/benefit-claims?${searchParams.toString()}`);
  },
  instituteVerifyClaim: (id: string, action: 'approve' | 'reject', verifiedBy?: string, note?: string) =>
    request<{ success: boolean; status: string }>(`/benefit-claims/${id}/institute-verify`, {
      method: 'PATCH',
      body: JSON.stringify({ verifiedBy, action, note }),
    }),
  adminAuditClaim: (id: string, action: 'approve' | 'reject', auditedBy?: string, note?: string, approvedAmount?: number) =>
    request<{ success: boolean; status: string; newAvailableBalance?: number }>(`/benefit-claims/${id}/admin-audit`, {
      method: 'PATCH',
      body: JSON.stringify({ auditedBy, action, note, approvedAmount }),
    }),

  // Campaigns & Deliverables
  getCampaigns: (params: { brandId?: string; district?: string; status?: string } = {}) => {
    const searchParams = new URLSearchParams();
    if (params.brandId) searchParams.append('brandId', params.brandId);
    if (params.district) searchParams.append('district', params.district);
    if (params.status) searchParams.append('status', params.status);
    return request<Campaign[]>(`/campaigns?${searchParams.toString()}`);
  },
  createCampaign: (data: Partial<Campaign>) =>
    request<{ success: boolean; campaign: Campaign }>('/campaigns', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  getCampaignApplications: (params: { campaignId?: string; studentId?: string; status?: string } = {}) => {
    const searchParams = new URLSearchParams();
    if (params.campaignId) searchParams.append('campaignId', params.campaignId);
    if (params.studentId) searchParams.append('studentId', params.studentId);
    if (params.status) searchParams.append('status', params.status);
    return request<CampaignApplication[]>(`/campaigns/applications?${searchParams.toString()}`);
  },
  applyToCampaign: (campaignId: string, studentId: string, pitchNote?: string) =>
    request<{ success: boolean; application: CampaignApplication }>(`/campaigns/${campaignId}/apply`, {
      method: 'POST',
      body: JSON.stringify({ studentId, pitchNote }),
    }),
  updateCampaignAppStatus: (id: string, status: string, decidedBy?: string) =>
    request<{ success: boolean }>(`/campaigns/applications/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status, decidedBy }),
    }),

  // Deliverables & ASCI Gate
  getDeliverables: (params: { status?: string; campaignApplicationId?: string } = {}) => {
    const searchParams = new URLSearchParams();
    if (params.status) searchParams.append('status', params.status);
    if (params.campaignApplicationId) searchParams.append('campaignApplicationId', params.campaignApplicationId);
    return request<CreatorDeliverable[]>(`/deliverables?${searchParams.toString()}`);
  },
  submitDeliverable: (data: { campaignApplicationId: string; submissionUrl: string; platform?: string; captionText?: string }) =>
    request<{ success: boolean; deliverable: CreatorDeliverable; disclosureTagPresent: boolean }>('/deliverables', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  reviewDeliverable: (id: string, action: 'approve' | 'request_revision' | 'reject', reviewerId?: string, rejectionReason?: string, overrideDisclosureTag?: boolean) =>
    request<{ success: boolean; status: string; payoutAmount?: number }>(`/deliverables/${id}/review`, {
      method: 'PATCH',
      body: JSON.stringify({ action, reviewerId, rejectionReason, overrideDisclosureTag }),
    }),

  // Wallet & Payouts
  getWallet: (userId: string) =>
    request<{
      wallet: Wallet;
      userKycStatus: string;
      panMasked: string;
      isPanCaptured: boolean;
      bankAccounts: BankAccount[];
    }>(`/wallet/${userId}`),
  getLedger: (userId: string) => request<LedgerEntry[]>(`/wallet/${userId}/ledger`),
  addBankAccount: (data: { userId: string; accountHolderName: string; accountNumber?: string; ifsc?: string; upiId?: string }) =>
    request<{ success: boolean; bankAccount: BankAccount }>('/wallet/bank-account', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  requestPayout: (userId: string, requestedAmount: number, bankAccountId: string) =>
    request<{
      success: boolean;
      payoutId: string;
      requestedAmount: number;
      tdsAmount: number;
      netAmount: number;
      newAvailableBalance: number;
    }>('/wallet/payout-request', {
      method: 'POST',
      body: JSON.stringify({ userId, requestedAmount, bankAccountId }),
    }),

  // Admin & Ops
  getPayoutRequests: () => request<PayoutRequest[]>('/admin/payouts'),
  processPayout: (id: string, status: 'completed' | 'failed', processedBy?: string, failureReason?: string) =>
    request<{ success: boolean }>(`/admin/payouts/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status, processedBy, failureReason }),
    }),
  updateCollegeApproval: (id: string, approvalStatus: string, onboardedBy?: string) =>
    request<{ success: boolean }>(`/admin/colleges/${id}/approval`, {
      method: 'PATCH',
      body: JSON.stringify({ approvalStatus, onboardedBy }),
    }),
  getAuditLogs: () => request<AuditLog[]>('/admin/audit-logs'),
};
