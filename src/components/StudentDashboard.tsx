import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { User, College, Course, Application, Campaign, CampaignApplication, Wallet, LedgerEntry, BankAccount } from '../types';
import { api } from '../api';
import { GraduationCap, Wallet as WalletIcon, Megaphone, FileCheck, Search, Filter, ShieldAlert, ArrowUpRight, Upload, AlertTriangle, CheckCircle, Clock, ExternalLink, RefreshCcw, Lock, DollarSign } from 'lucide-react';

interface StudentDashboardProps {
  currentUser: User;
}

export const StudentDashboard: React.FC<StudentDashboardProps> = ({ currentUser }) => {
  const navigate = useNavigate();
  const [activeSubTab, setActiveSubTab] = useState<'discovery' | 'applications' | 'campaigns' | 'wallet'>('discovery');

  // Data states
  const [collegesList, setCollegesList] = useState<College[]>([]);
  const [coursesList, setCoursesList] = useState<Course[]>([]);
  const [applicationsList, setApplicationsList] = useState<Application[]>([]);
  const [campaignsList, setCampaignsList] = useState<Campaign[]>([]);
  const [myCampaignApps, setMyCampaignApps] = useState<CampaignApplication[]>([]);
  const [walletData, setWalletData] = useState<Wallet | null>(null);
  const [ledgerEntries, setLedgerEntries] = useState<LedgerEntry[]>([]);
  const [bankAccounts, setBankAccounts] = useState<BankAccount[]>([]);
  const [userKycStatus, setUserKycStatus] = useState<string>('unverified');
  const [isPanCaptured, setIsPanCaptured] = useState<boolean>(false);
  const [panMasked, setPanMasked] = useState<string>('');

  // Filters
  const [selectedDistrict, setSelectedDistrict] = useState<string>('');
  const [selectedCategory, setSelectedCategory] = useState<string>('');

  // Modals & Actions
  const [applyingCourse, setApplyingCourse] = useState<Course | null>(null);
  const [uploadingProofApp, setUploadingProofApp] = useState<Application | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [submittingDeliverableApp, setSubmittingDeliverableApp] = useState<CampaignApplication | null>(null);
  const [deliverableUrl, setDeliverableUrl] = useState<string>('');
  const [deliverableCaption, setDeliverableCaption] = useState<string>('');
  const [payoutModalOpen, setPayoutModalOpen] = useState<boolean>(false);
  const [payoutAmount, setPayoutAmount] = useState<string>('500');
  const [selectedBankId, setSelectedBankId] = useState<string>('');
  const [panInputModalOpen, setPanInputModalOpen] = useState<boolean>(false);
  const [panInput, setPanInput] = useState<string>('');

  // Add Bank Modal
  const [addBankModalOpen, setAddBankModalOpen] = useState<boolean>(false);
  const [holderName, setHolderName] = useState<string>(currentUser.fullName);
  const [accNum, setAccNum] = useState<string>('');
  const [ifscCode, setIfscCode] = useState<string>('');

  const [loading, setLoading] = useState<boolean>(false);
  const [msg, setMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const districts = ['Kanpur', 'Etawah', 'Agra', 'Lucknow', 'Mainpuri', 'Auraiya', 'Farrukhabad', 'Kannauj'];

  useEffect(() => {
    loadData();
  }, [currentUser.id]);

  const loadData = async () => {
    setLoading(true);
    try {
      const [cols, crss, apps, cmps, myCmpApps, wData, lData] = await Promise.all([
        api.getColleges(),
        api.getCourses(),
        api.getApplications({ studentId: currentUser.id }),
        api.getCampaigns({ status: 'active' }),
        api.getCampaignApplications({ studentId: currentUser.id }),
        api.getWallet(currentUser.id),
        api.getLedger(currentUser.id),
      ]);

      setCollegesList(cols);
      setCoursesList(crss);
      setApplicationsList(apps);
      setCampaignsList(cmps);
      setMyCampaignApps(myCmpApps);
      setWalletData(wData.wallet);
      setUserKycStatus(wData.userKycStatus);
      setIsPanCaptured(wData.isPanCaptured);
      setPanMasked(wData.panMasked);
      setBankAccounts(wData.bankAccounts);
      if (wData.bankAccounts.length > 0) {
        setSelectedBankId(wData.bankAccounts[0].id);
      }
      setLedgerEntries(lData);
    } catch (err: any) {
      setMsg({ type: 'error', text: err.message });
    } finally {
      setLoading(false);
    }
  };

  const handleApplyCourse = async (course: Course) => {
    if (!course.college) return;
    try {
      setLoading(true);
      await api.submitApplication({
        studentId: currentUser.id,
        collegeId: course.collegeId,
        courseId: course.id,
        academicYear: '2026-2027',
      });
      setMsg({ type: 'success', text: `Application to ${course.name} at ${course.college.name} submitted successfully!` });
      setApplyingCourse(null);
      loadData();
    } catch (err: any) {
      setMsg({ type: 'error', text: err.message });
    } finally {
      setLoading(false);
    }
  };

  const handleUploadProof = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!uploadingProofApp || !selectedFile) return;
    try {
      setLoading(true);
      await api.uploadApplicationProof(uploadingProofApp.id, selectedFile);
      setMsg({ type: 'success', text: 'Proof of admission fee receipt uploaded! Status updated to under_institute_verification.' });
      setUploadingProofApp(null);
      setSelectedFile(null);
      loadData();
    } catch (err: any) {
      setMsg({ type: 'error', text: err.message });
    } finally {
      setLoading(false);
    }
  };

  const handleApplyCampaign = async (campaignId: string) => {
    try {
      setLoading(true);
      await api.applyToCampaign(campaignId, currentUser.id, 'I produce high-engagement reels for UP student audiences.');
      setMsg({ type: 'success', text: 'Campaign application submitted to brand!' });
      loadData();
    } catch (err: any) {
      setMsg({ type: 'error', text: err.message });
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitDeliverable = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!submittingDeliverableApp || !deliverableUrl) return;
    try {
      setLoading(true);
      const res = await api.submitDeliverable({
        campaignApplicationId: submittingDeliverableApp.id,
        submissionUrl: deliverableUrl,
        platform: 'instagram',
        captionText: deliverableCaption,
      });

      if (res.disclosureTagPresent) {
        setMsg({ type: 'success', text: 'Deliverable submitted! Mandatory ASCI tag detected (#Ad / #Sponsored).' });
      } else {
        setMsg({ type: 'error', text: 'Warning: No ASCI disclosure tag detected in caption! Please ensure #Ad or #Sponsored is included to pass review.' });
      }
      setSubmittingDeliverableApp(null);
      setDeliverableUrl('');
      setDeliverableCaption('');
      loadData();
    } catch (err: any) {
      setMsg({ type: 'error', text: err.message });
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyKycPan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!panInput || panInput.length < 10) {
      setMsg({ type: 'error', text: 'Please enter a valid 10-character PAN number.' });
      return;
    }
    try {
      setLoading(true);
      await api.verifyKyc(panInput);
      setMsg({ type: 'success', text: 'PAN captured and KYC verified successfully!' });
      setPanInputModalOpen(false);
      loadData();
    } catch (err: any) {
      setMsg({ type: 'error', text: err.message });
    } finally {
      setLoading(false);
    }
  };

  const handleAddBankAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!accNum || !ifscCode) return;
    try {
      setLoading(true);
      const res = await api.addBankAccount({
        userId: currentUser.id,
        accountHolderName: holderName,
        accountNumber: accNum,
        ifsc: ifscCode,
      });
      setMsg({ type: 'success', text: 'Bank account added successfully.' });
      setAddBankModalOpen(false);
      setSelectedBankId(res.bankAccount.id);
      loadData();
    } catch (err: any) {
      setMsg({ type: 'error', text: err.message });
    } finally {
      setLoading(false);
    }
  };

  const handleRequestPayout = async () => {
    const amt = parseFloat(payoutAmount);
    if (isNaN(amt) || amt < 200) {
      setMsg({ type: 'error', text: 'Minimum payout amount is ₹200.' });
      return;
    }

    if (amt >= 10000 && !isPanCaptured) {
      setPanInputModalOpen(true);
      setMsg({ type: 'error', text: 'Mandatory KYC & PAN capture required for payouts >= ₹10,000 per Sec 194R/194C rules.' });
      return;
    }

    if (!selectedBankId) {
      setMsg({ type: 'error', text: 'Please select or add a bank account for payout transfer.' });
      return;
    }

    try {
      setLoading(true);
      const res = await api.requestPayout(currentUser.id, amt, selectedBankId);
      setMsg({ type: 'success', text: res.message });
      setPayoutModalOpen(false);
      loadData();
    } catch (err: any) {
      setMsg({ type: 'error', text: err.message });
    } finally {
      setLoading(false);
    }
  };

  // Filtered courses
  const filteredCourses = coursesList.filter(c => {
    const matchDistrict = selectedDistrict ? c.college?.district.toLowerCase() === selectedDistrict.toLowerCase() : true;
    const matchCategory = selectedCategory ? c.category.toLowerCase() === selectedCategory.toLowerCase() : true;
    return matchDistrict && matchCategory;
  });

  return (
    <div className="space-[#12] py-6 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      {/* Toast Notification */}
      {msg && (
        <div className={`p-4 rounded-lg border mb-6 flex items-center justify-between text-sm ${
          msg.type === 'success' ? 'bg-emerald-950/80 border-emerald-500 text-emerald-200' : 'bg-red-950/80 border-red-500 text-red-200'
        }`}>
          <div className="flex items-center gap-2">
            {msg.type === 'success' ? <CheckCircle className="w-5 h-5 text-emerald-400" /> : <AlertTriangle className="w-5 h-5 text-red-400" />}
            <span>{msg.text}</span>
          </div>
          <button onClick={() => setMsg(null)} className="text-xs underline hover:text-white">Dismiss</button>
        </div>
      )}

      {/* Main Interactive Feature Menu (Positioned directly at top of dashboard) */}
      <div className="border-b border-slate-800 mb-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex space-x-8 overflow-x-auto">
          <button
            onClick={() => setActiveSubTab('discovery')}
            className={`pb-3 text-sm font-semibold flex items-center gap-2 border-b-2 transition-all ${
              activeSubTab === 'discovery' ? 'border-emerald-500 text-emerald-400 font-bold' : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <GraduationCap className="w-4 h-4" /> Course & Institute Discovery
          </button>

          <button
            onClick={() => setActiveSubTab('applications')}
            className={`pb-3 text-sm font-semibold flex items-center gap-2 border-b-2 transition-all relative ${
              activeSubTab === 'applications' ? 'border-emerald-500 text-emerald-400 font-bold' : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <FileCheck className="w-4 h-4" /> Application & Benefit Claims
            {applicationsList.length > 0 && (
              <span className="bg-emerald-950 text-emerald-400 text-xs px-1.5 py-0.5 rounded border border-emerald-800 font-mono">
                {applicationsList.length}
              </span>
            )}
          </button>

          <button
            onClick={() => setActiveSubTab('campaigns')}
            className={`pb-3 text-sm font-semibold flex items-center gap-2 border-b-2 transition-all ${
              activeSubTab === 'campaigns' ? 'border-emerald-500 text-emerald-400 font-bold' : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Megaphone className="w-4 h-4" /> Creator Campaign Hub
          </button>

          <button
            onClick={() => setActiveSubTab('wallet')}
            className={`pb-3 text-sm font-semibold flex items-center gap-2 border-b-2 transition-all ${
              activeSubTab === 'wallet' ? 'border-emerald-500 text-emerald-400 font-bold' : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <WalletIcon className="w-4 h-4" /> Dedicated Wallet & Ledger
          </button>
        </div>

        <button
          onClick={() => navigate('/payments')}
          className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 px-4 py-2 rounded-lg font-bold text-xs flex items-center gap-1.5 transition-all shadow-md shadow-emerald-500/20 mb-2"
        >
          <WalletIcon className="w-4 h-4" /> Dedicated Wallet Page →
        </button>
      </div>

      {/* SUB TAB 1: COURSE DISCOVERY */}
      {activeSubTab === 'discovery' && (
        <div>
          {/* Scoped Filters */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 mb-6 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-400 uppercase tracking-wider">
              <Filter className="w-4 h-4 text-emerald-400" />
              <span>UP Beachhead Filter (Pharmacy & Professional Verticals)</span>
            </div>

            <div className="flex items-center gap-3">
              <select
                value={selectedDistrict}
                onChange={(e) => setSelectedDistrict(e.target.value)}
                className="bg-slate-950 border border-slate-800 text-xs text-slate-200 rounded-lg px-3 py-2 focus:border-emerald-500 outline-none"
              >
                <option value="">All 8 UP Beachhead Districts</option>
                {districts.map((d) => (
                  <option key={d} value={d}>{d} District</option>
                ))}
              </select>

              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="bg-slate-950 border border-slate-800 text-xs text-slate-200 rounded-lg px-3 py-2 focus:border-emerald-500 outline-none"
              >
                <option value="">All Beachhead Courses</option>
                <option value="pharmacy">Pharmacy (D.Pharm / B.Pharm)</option>
                <option value="nursing">Nursing (GNM / ANM)</option>
                <option value="professional">Professional</option>
              </select>
            </div>
          </div>

          {/* Courses Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredCourses.map((course) => {
              const alreadyApplied = applicationsList.some(a => a.courseId === course.id);
              const agreement = course.college?.agreement;
              const benefitAmount = agreement ? agreement.studentBenefitAmount : 6000;

              return (
                <div key={course.id} className="bg-slate-900 border border-slate-800 rounded-xl p-5 hover:border-slate-700 transition-all flex flex-col justify-between">
                  <div>
                    <div className="flex items-start justify-between gap-2 mb-3">
                      <div>
                        <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-emerald-950 text-emerald-400 border border-emerald-800 font-semibold">
                          {course.category}
                        </span>
                        <h3 className="text-base font-bold text-white mt-1.5">{course.name}</h3>
                      </div>
                      <span className="text-xs text-slate-400 font-mono">{course.durationMonths} Months</span>
                    </div>

                    <div className="text-xs text-slate-300 mb-3">
                      <p className="font-semibold text-slate-200">{course.college?.name}</p>
                      <p className="text-slate-400">{course.college?.city}, {course.college?.district} District • {course.college?.affiliationBody}</p>
                    </div>

                    {/* Commercial Split Earmark Badge */}
                    <div className="bg-slate-950 border border-emerald-900/60 rounded-lg p-3 mb-4">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-slate-400 font-medium">Verified Student Benefit:</span>
                        <span className="text-emerald-400 font-extrabold font-mono text-sm">₹{benefitAmount.toLocaleString('en-IN')}</span>
                      </div>
                      <p className="text-[10px] text-slate-500 mt-1">
                        Guaranteed Student Savings: Credited to wallet upon enrollment confirmation.
                      </p>
                    </div>

                    {course.eligibilityCriteria && (
                      <div className="text-xs text-slate-400 mb-4 bg-slate-950/50 p-2.5 rounded border border-slate-800">
                        <span className="font-semibold text-slate-300">Eligibility: </span>
                        <span>Min {course.eligibilityCriteria.minPercentage}% in {course.eligibilityCriteria.requiredStream}</span>
                      </div>
                    )}
                  </div>

                  {alreadyApplied ? (
                    <button disabled className="w-full bg-slate-800 text-slate-400 py-2 rounded-lg text-xs font-semibold cursor-not-allowed">
                      ✓ Application Submitted
                    </button>
                  ) : (
                    <button
                      onClick={() => handleApplyCourse(course)}
                      className="w-full bg-emerald-500 hover:bg-emerald-400 text-slate-950 py-2 rounded-lg text-xs font-bold transition-all"
                    >
                      Apply Now for Academic Year 2026-27
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* SUB TAB 2: APPLICATIONS & BENEFIT CLAIMS */}
      {activeSubTab === 'applications' && (
        <div className="space-y-6">
          <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
            <div className="p-4 border-b border-slate-800 flex items-center justify-between">
              <h3 className="text-sm font-bold text-white uppercase tracking-wider">My Admission Applications & Benefit Claims Pipeline</h3>
              <span className="text-xs text-slate-400">Phase 1 Manual Document Audit Queue</span>
            </div>

            {applicationsList.length === 0 ? (
              <div className="p-8 text-center text-slate-400 text-sm">
                No applications submitted yet. Browse courses above to apply!
              </div>
            ) : (
              <div className="divide-y divide-slate-800">
                {applicationsList.map((app) => {
                  const claim = app.benefitClaim;
                  return (
                    <div key={app.id} className="p-5">
                      <div className="flex flex-wrap items-start justify-between gap-4 mb-3">
                        <div>
                          <span className="text-xs font-mono text-slate-400">ID: {app.id} • Year: {app.academicYear}</span>
                          <h4 className="text-base font-bold text-white">{app.course?.name}</h4>
                          <p className="text-xs text-slate-300">{app.college?.name} ({app.college?.district} District)</p>
                        </div>

                        {/* Status Badges */}
                        <div className="flex items-center gap-2">
                          <span className={`px-2.5 py-1 rounded text-xs font-semibold border ${
                            app.status === 'enrolled' ? 'bg-emerald-950 text-emerald-400 border-emerald-800' :
                            app.status === 'admitted' ? 'bg-emerald-900/40 text-emerald-300 border-emerald-700' :
                            app.status === 'rejected' ? 'bg-red-950 text-red-400 border-red-800' :
                            'bg-slate-800 text-slate-300 border-slate-700'
                          }`}>
                            Admission: {app.status.toUpperCase()}
                          </span>

                          {claim && (
                            <span className={`px-2.5 py-1 rounded text-xs font-semibold border ${
                              claim.status === 'disbursed' ? 'bg-emerald-950 text-emerald-400 border-emerald-800' :
                              claim.status === 'under_admin_audit' ? 'bg-amber-950 text-amber-300 border-amber-800' :
                              'bg-slate-900 text-slate-400 border-slate-800'
                            }`}>
                              Benefit Claim: {claim.status.replace(/_/g, ' ').toUpperCase()}
                            </span>
                          )}
                        </div>
                      </div>

                      {/* State Machine Stepper */}
                      <div className="bg-slate-950 border border-slate-800 rounded-lg p-3 mb-4">
                        <div className="text-xs font-semibold text-slate-400 mb-2">State Transition Timeline:</div>
                        <div className="flex items-center gap-2 text-xs">
                          <span className={`px-2 py-0.5 rounded font-mono ${app.status === 'submitted' ? 'bg-emerald-500 text-slate-950 font-bold' : 'text-slate-400'}`}>1. Submitted</span>
                          <span className="text-slate-600">→</span>
                          <span className={`px-2 py-0.5 rounded font-mono ${app.status === 'under_review' ? 'bg-emerald-500 text-slate-950 font-bold' : 'text-slate-400'}`}>2. Under Review</span>
                          <span className="text-slate-600">→</span>
                          <span className={`px-2 py-0.5 rounded font-mono ${app.status === 'admitted' ? 'bg-emerald-500 text-slate-950 font-bold' : 'text-slate-400'}`}>3. Admitted</span>
                          <span className="text-slate-600">→</span>
                          <span className={`px-2 py-0.5 rounded font-mono ${app.status === 'enrolled' ? 'bg-emerald-500 text-slate-950 font-bold' : 'text-slate-400'}`}>4. Enrolled</span>
                        </div>
                      </div>

                      {/* Document Upload & Claim Action */}
                      <div className="flex items-center justify-between text-xs pt-2">
                        <div className="text-slate-400">
                          {app.proofOfAdmissionUrl ? (
                            <span className="text-emerald-400 flex items-center gap-1 font-mono">
                              ✓ Fee receipt uploaded: <a href={app.proofOfAdmissionUrl} target="_blank" rel="noreferrer" className="underline">{app.proofOfAdmissionUrl.split('/').pop()}</a>
                            </span>
                          ) : (
                            <span>Upload fee receipt / admission confirmation letter to initiate verification</span>
                          )}
                        </div>

                        {app.status === 'enrolled' && (
                          <button
                            onClick={() => setUploadingProofApp(app)}
                            className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold px-3 py-1.5 rounded text-xs transition-all flex items-center gap-1"
                          >
                            <Upload className="w-3.5 h-3.5" /> Upload Fee Receipt / Proof
                          </button>
                        )}
                      </div>

                      {/* Audit Trail Log for this claim */}
                      {claim && claim.auditTrail && claim.auditTrail.length > 0 && (
                        <div className="mt-4 bg-slate-950/60 rounded p-3 border border-slate-800">
                          <div className="text-[11px] font-bold text-slate-300 uppercase tracking-wider mb-2">Immutable Audit Trail:</div>
                          <div className="space-y-1.5">
                            {claim.auditTrail.map((log, idx) => (
                              <div key={idx} className="text-xs flex items-center justify-between text-slate-400">
                                <div>
                                  <span className="font-mono text-emerald-400 font-semibold">[{log.action}]</span> {log.note}
                                </div>
                                <span className="text-[10px] text-slate-500 font-mono">{new Date(log.at).toLocaleDateString()}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* SUB TAB 3: CREATOR CAMPAIGN HUB */}
      {activeSubTab === 'campaigns' && (
        <div className="space-y-6">
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-white">Campus UGC Creator Campaigns</h3>
              <p className="text-xs text-slate-400">Monetize your campus reach with regional UGC creator campaigns and brand partner rewards.</p>
            </div>
            <span className="text-xs bg-emerald-950 text-emerald-400 border border-emerald-800 px-3 py-1 rounded font-semibold">
              Creator Campaign Hub
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {campaignsList.map((cmp) => {
              const myApp = myCampaignApps.find(a => a.campaignId === cmp.id);
              const isSelected = myApp?.status === 'selected';

              return (
                <div key={cmp.id} className="bg-slate-900 border border-slate-800 rounded-xl p-5 flex flex-col justify-between">
                  <div>
                    <div className="flex items-start justify-between mb-3">
                      <div>
                        <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-emerald-950 text-emerald-400 border border-emerald-800 font-semibold">
                          {cmp.deliverableType.replace(/_/g, ' ')}
                        </span>
                        <h4 className="text-base font-bold text-white mt-1.5">{cmp.title}</h4>
                      </div>
                      <div className="text-right">
                        <span className="text-emerald-400 font-extrabold text-lg font-mono">₹{cmp.perCreatorPayout.toLocaleString('en-IN')}</span>
                        <span className="text-[10px] text-slate-400 block">per creator</span>
                      </div>
                    </div>

                    <p className="text-xs text-slate-300 mb-3 whitespace-pre-line bg-slate-950 p-3 rounded border border-slate-800 font-sans text-slate-300">
                      {cmp.brief}
                    </p>

                    <div className="text-xs text-slate-400 space-y-1 mb-4">
                      <div><strong className="text-slate-300">Target Districts:</strong> {cmp.targetDistricts.join(', ')}</div>
                      <div><strong className="text-slate-300">Guidelines:</strong> {cmp.contentGuidelines}</div>
                    </div>
                  </div>

                  <div>
                    {myApp ? (
                      <div className="space-y-2">
                        <div className="flex items-center justify-between text-xs bg-slate-950 p-2.5 rounded border border-slate-800">
                          <span className="text-slate-400">Application Status:</span>
                          <span className={`font-bold uppercase ${isSelected ? 'text-emerald-400' : 'text-amber-400'}`}>
                            {myApp.status}
                          </span>
                        </div>

                        {isSelected && (
                          <button
                            onClick={() => setSubmittingDeliverableApp(myApp)}
                            className="w-full bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold py-2 rounded text-xs transition-all flex items-center justify-center gap-1.5"
                          >
                            <Upload className="w-3.5 h-3.5" /> Submit Content Link & Caption
                          </button>
                        )}
                      </div>
                    ) : (
                      <button
                        onClick={() => handleApplyCampaign(cmp.id)}
                        className="w-full bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold py-2 rounded text-xs transition-all"
                      >
                        Apply as Creator
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* SUB TAB 4: TRANSPARENT WALLET & LEDGER (Strict Isolation to /payments) */}
      {activeSubTab === 'wallet' && (
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-8 text-center max-w-2xl mx-auto space-y-4 my-6">
          <div className="w-12 h-12 rounded-full bg-emerald-950 border border-emerald-800 flex items-center justify-center mx-auto text-emerald-400">
            <WalletIcon className="w-6 h-6" />
          </div>
          <h3 className="text-xl font-extrabold text-white tracking-tight">Strict Wallet & Payment Isolation</h3>
          <p className="text-xs text-slate-300 leading-relaxed">
            In accordance with platform security and wallet isolation rules, all monetary balances, double-entry financial ledgers, card management, bank accounts, and payout requests are strictly confined to your dedicated Wallet Page.
          </p>
          <div className="pt-2">
            <button
              onClick={() => navigate('/payments')}
              className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs px-6 py-3 rounded-lg inline-flex items-center gap-2 transition-all shadow-md shadow-emerald-500/20"
            >
              <WalletIcon className="w-4 h-4" /> Open Dedicated Wallet & Payments Page <ArrowUpRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* MODAL 1: PAYOUT REQUEST */}
      {payoutModalOpen && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 max-w-md w-full">
            <h3 className="text-base font-bold text-white mb-2">Request Bank / UPI Payout</h3>
            <p className="text-xs text-slate-400 mb-4">Minimum payout: ₹200. Direct payout processing to your verified bank or UPI account.</p>

            <div className="space-y-4">
              <div>
                <label className="text-xs font-semibold text-slate-300 block mb-1">Amount to Transfer (₹)</label>
                <input
                  type="number"
                  min="200"
                  value={payoutAmount}
                  onChange={(e) => setPayoutAmount(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 text-sm text-white rounded-lg p-2.5 focus:border-emerald-500 outline-none font-mono"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-300 block mb-1">Select Bank Account / UPI</label>
                {bankAccounts.length === 0 ? (
                  <button
                    onClick={() => setAddBankModalOpen(true)}
                    className="w-full border border-dashed border-slate-700 text-xs text-emerald-400 py-2.5 rounded-lg hover:border-emerald-500"
                  >
                    + Add New Bank Account / UPI ID
                  </button>
                ) : (
                  <select
                    value={selectedBankId}
                    onChange={(e) => setSelectedBankId(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 text-xs text-slate-200 rounded-lg p-2.5 outline-none"
                  >
                    {bankAccounts.map((b) => (
                      <option key={b.id} value={b.id}>{b.accountHolderName} • {b.accountNumberMasked} ({b.ifsc || 'UPI'})</option>
                    ))}
                  </select>
                )}
              </div>

              {/* Payout Summary Preview */}
              {parseFloat(payoutAmount) >= 200 && (
                <div className="bg-slate-950 border border-emerald-900/60 rounded p-3 text-xs text-emerald-300">
                  <div className="font-bold mb-1">Savings Payout Breakdown:</div>
                  <div className="flex justify-between"><span>Requested Amount:</span><span>₹{parseFloat(payoutAmount || '0').toLocaleString('en-IN')}</span></div>
                  <div className="flex justify-between font-bold border-t border-slate-800 pt-1 mt-1 text-white">
                    <span>Net Transfer Amount:</span>
                    <span>₹{parseFloat(payoutAmount || '0').toLocaleString('en-IN')}</span>
                  </div>
                </div>
              )}

              <div className="flex items-center justify-end gap-3 pt-2">
                <button onClick={() => setPayoutModalOpen(false)} className="text-xs text-slate-400 hover:text-white px-3 py-2">
                  Cancel
                </button>
                <button
                  onClick={handleRequestPayout}
                  disabled={loading}
                  className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold px-4 py-2 rounded text-xs transition-all"
                >
                  Confirm Payout Request
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 2: PAN / KYC INPUT */}
      {panInputModalOpen && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 max-w-md w-full">
            <h3 className="text-base font-bold text-white mb-2">Mandatory PAN Capture for Regulatory Gate</h3>
            <p className="text-xs text-slate-400 mb-4">Required under IT Sec 194R/194C for payouts crossing threshold. Your data is encrypted at rest.</p>

            <form onSubmit={handleVerifyKycPan} className="space-y-4">
              <div>
                <label className="text-xs font-semibold text-slate-300 block mb-1">PAN Card Number (10 Characters)</label>
                <input
                  type="text"
                  maxLength={10}
                  placeholder="e.g. ABCDE1234F"
                  value={panInput}
                  onChange={(e) => setPanInput(e.target.value.toUpperCase())}
                  className="w-full bg-slate-950 border border-slate-800 text-sm text-white rounded-lg p-2.5 font-mono uppercase focus:border-emerald-500 outline-none"
                  required
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button type="button" onClick={() => setPanInputModalOpen(false)} className="text-xs text-slate-400 hover:text-white px-3 py-2">
                  Cancel
                </button>
                <button type="submit" disabled={loading} className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold px-4 py-2 rounded text-xs">
                  Save & Verify PAN
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 3: UPLOAD PROOF OF ADMISSION */}
      {uploadingProofApp && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 max-w-md w-full">
            <h3 className="text-base font-bold text-white mb-2">Upload Fee Receipt / Proof of Admission</h3>
            <p className="text-xs text-slate-400 mb-4">Upload college fee payment receipt or ID card for manual institutional verification.</p>

            <form onSubmit={handleUploadProof} className="space-y-4">
              <div>
                <input
                  type="file"
                  accept="image/*,.pdf"
                  onChange={(e) => setSelectedFile(e.target.files ? e.target.files[0] : null)}
                  className="w-full text-xs text-slate-300 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-xs file:font-bold file:bg-emerald-950 file:text-emerald-400 hover:file:bg-emerald-900 cursor-pointer"
                  required
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button type="button" onClick={() => setUploadingProofApp(null)} className="text-xs text-slate-400 hover:text-white px-3 py-2">
                  Cancel
                </button>
                <button type="submit" disabled={loading} className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold px-4 py-2 rounded text-xs">
                  Upload Document
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 4: SUBMIT CREATOR DELIVERABLE */}
      {submittingDeliverableApp && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 max-w-lg w-full">
            <h3 className="text-base font-bold text-white mb-2">Submit Creator Reel / Video Link</h3>
            <p className="text-xs text-slate-400 mb-4">
              ASCI Gate Enforcement: You MUST include upfront disclosure tags (<strong className="text-emerald-400">#Ad #Sponsored #CampusCashPartner</strong>) in your caption.
            </p>

            <form onSubmit={handleSubmitDeliverable} className="space-y-4">
              <div>
                <label className="text-xs font-semibold text-slate-300 block mb-1">Instagram Reel / YouTube URL</label>
                <input
                  type="url"
                  placeholder="https://instagram.com/reel/..."
                  value={deliverableUrl}
                  onChange={(e) => setDeliverableUrl(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 text-xs text-white rounded-lg p-2.5 focus:border-emerald-500 outline-none"
                  required
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-300 block mb-1">Full Caption Text (ASCI Tag Scanner)</label>
                <textarea
                  rows={3}
                  placeholder="Studying D.Pharm at Kanpur! #Ad #Sponsored #CampusCashPartner"
                  value={deliverableCaption}
                  onChange={(e) => setDeliverableCaption(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 text-xs text-white rounded-lg p-2.5 focus:border-emerald-500 outline-none"
                  required
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button type="button" onClick={() => setSubmittingDeliverableApp(null)} className="text-xs text-slate-400 hover:text-white px-3 py-2">
                  Cancel
                </button>
                <button type="submit" disabled={loading} className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold px-4 py-2 rounded text-xs">
                  Submit Deliverable for Review
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 5: ADD BANK ACCOUNT */}
      {addBankModalOpen && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 max-w-md w-full">
            <h3 className="text-base font-bold text-white mb-2">Add Bank Account for Direct Transfer</h3>

            <form onSubmit={handleAddBankAccount} className="space-y-4">
              <div>
                <label className="text-xs font-semibold text-slate-300 block mb-1">Account Holder Name</label>
                <input
                  type="text"
                  value={holderName}
                  onChange={(e) => setHolderName(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 text-xs text-white rounded-lg p-2.5 outline-none"
                  required
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-300 block mb-1">Bank Account Number</label>
                <input
                  type="text"
                  placeholder="e.g. 9182736450192837"
                  value={accNum}
                  onChange={(e) => setAccNum(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 text-xs text-white rounded-lg p-2.5 font-mono outline-none"
                  required
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-300 block mb-1">IFSC Code</label>
                <input
                  type="text"
                  placeholder="e.g. SBIN0001234"
                  value={ifscCode}
                  onChange={(e) => setIfscCode(e.target.value.toUpperCase())}
                  className="w-full bg-slate-950 border border-slate-800 text-xs text-white rounded-lg p-2.5 font-mono uppercase outline-none"
                  required
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button type="button" onClick={() => setAddBankModalOpen(false)} className="text-xs text-slate-400 hover:text-white px-3 py-2">
                  Cancel
                </button>
                <button type="submit" disabled={loading} className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold px-4 py-2 rounded text-xs">
                  Save Bank Details
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
