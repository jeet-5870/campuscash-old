import { useState, useEffect } from 'react';
import { User, Application, AdmissionBenefitClaim, College, Course, InstituteAgreement } from '../types';
import { api } from '../api';
import { Building2, Users, FileCheck, CheckCircle2, XCircle, AlertTriangle, FileText, Lock, RefreshCw, Eye } from 'lucide-react';

interface InstitutePortalProps {
  currentUser: User;
}

export const InstitutePortal: React.FC<InstitutePortalProps> = ({ currentUser }) => {
  const [activeTab, setActiveTab] = useState<'applications' | 'claims' | 'agreements' | 'courses'>('applications');

  const [colleges, setColleges] = useState<College[]>([]);
  const [applications, setApplications] = useState<Application[]>([]);
  const [benefitClaims, setBenefitClaims] = useState<AdmissionBenefitClaim[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [agreements, setAgreements] = useState<InstituteAgreement[]>([]);

  const [myCollege, setMyCollege] = useState<College | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [msg, setMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Selected for preview
  const [viewingDocUrl, setViewingDocUrl] = useState<string | null>(null);

  useEffect(() => {
    loadData();
  }, [currentUser.id]);

  const loadData = async () => {
    setLoading(true);
    try {
      const collegeId = currentUser.instituteAdmin?.collegeId || 'col_kanpur_01';

      const [cols, apps, claims, crss] = await Promise.all([
        api.getColleges(),
        api.getApplications({ collegeId }),
        api.getBenefitClaims({ collegeId }),
        api.getCourses(undefined, undefined),
      ]);

      const foundCollege = cols.find(c => c.id === collegeId) || cols[0];
      setMyCollege(foundCollege || null);
      setColleges(cols);
      setApplications(apps);
      setBenefitClaims(claims);

      const colCourses = crss.filter(c => c.collegeId === collegeId);
      setCourses(colCourses);

      if (foundCollege && foundCollege.agreement) {
        setAgreements([foundCollege.agreement]);
      }
    } catch (err: any) {
      setMsg({ type: 'error', text: err.message });
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateAppStatus = async (appId: string, status: 'admitted' | 'rejected' | 'enrolled') => {
    try {
      setLoading(true);
      await api.updateApplicationStatus(appId, status, currentUser.id);
      setMsg({ type: 'success', text: `Application status updated to ${status}.` });
      loadData();
    } catch (err: any) {
      setMsg({ type: 'error', text: err.message });
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyClaim = async (claimId: string, action: 'approve' | 'reject') => {
    try {
      setLoading(true);
      await api.instituteVerifyClaim(claimId, action, currentUser.id, action === 'approve' ? 'Fee receipt verified against institute records.' : 'Fee payment disputed.');
      setMsg({ type: 'success', text: `Benefit claim ${action === 'approve' ? 'verified' : 'rejected'}. Status updated to under_admin_audit.` });
      loadData();
    } catch (err: any) {
      setMsg({ type: 'error', text: err.message });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="py-6 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
      {/* Toast Notification */}
      {msg && (
        <div className={`p-4 rounded-lg border flex items-center justify-between text-sm ${
          msg.type === 'success' ? 'bg-emerald-950/80 border-emerald-500 text-emerald-200' : 'bg-red-950/80 border-red-500 text-red-200'
        }`}>
          <div className="flex items-center gap-2">
            {msg.type === 'success' ? <CheckCircle2 className="w-5 h-5 text-emerald-400" /> : <AlertTriangle className="w-5 h-5 text-red-400" />}
            <span>{msg.text}</span>
          </div>
          <button onClick={() => setMsg(null)} className="text-xs underline hover:text-white">Dismiss</button>
        </div>
      )}

      {/* College Info Card */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="text-[10px] uppercase font-mono px-2 py-0.5 rounded bg-emerald-950 text-emerald-400 border border-emerald-800 font-semibold">
            Institutional Lead & Verification Portal
          </span>
          <h2 className="text-xl font-extrabold text-white mt-1">{myCollege?.name || 'Kanpur Institute of Pharmaceutical Sciences'}</h2>
          <p className="text-xs text-slate-400 mt-0.5">
            {myCollege?.city}, {myCollege?.district} District • Affiliated: {myCollege?.affiliationBody} • Status: <span className="text-emerald-400 font-semibold">{myCollege?.approvalStatus.toUpperCase()}</span>
          </p>
        </div>

        <div className="flex items-center gap-4 text-xs">
          <div className="bg-slate-950 px-4 py-2 rounded-lg border border-slate-800 text-center">
            <span className="text-slate-400 block text-[10px] uppercase font-mono">Applications</span>
            <span className="text-lg font-bold text-white font-mono">{applications.length}</span>
          </div>
          <div className="bg-slate-950 px-4 py-2 rounded-lg border border-slate-800 text-center">
            <span className="text-slate-400 block text-[10px] uppercase font-mono">Pending Claims</span>
            <span className="text-lg font-bold text-amber-400 font-mono">{benefitClaims.filter(c => c.status === 'under_institute_verification').length}</span>
          </div>
        </div>
      </div>

      {/* Portal Tabs */}
      <div className="border-b border-slate-800 flex space-x-8">
        <button
          onClick={() => setActiveTab('applications')}
          className={`pb-3 text-sm font-semibold flex items-center gap-2 border-b-2 transition-all ${
            activeTab === 'applications' ? 'border-emerald-500 text-emerald-400 font-bold' : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          <Users className="w-4 h-4" /> Admission Lead Queue ({applications.length})
        </button>

        <button
          onClick={() => setActiveTab('claims')}
          className={`pb-3 text-sm font-semibold flex items-center gap-2 border-b-2 transition-all ${
            activeTab === 'claims' ? 'border-emerald-500 text-emerald-400 font-bold' : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          <FileCheck className="w-4 h-4" /> Fee & Benefit Verification ({benefitClaims.length})
        </button>

        <button
          onClick={() => setActiveTab('agreements')}
          className={`pb-3 text-sm font-semibold flex items-center gap-2 border-b-2 transition-all ${
            activeTab === 'agreements' ? 'border-emerald-500 text-emerald-400 font-bold' : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          <FileText className="w-4 h-4" /> Commercial Service Agreements
        </button>
      </div>

      {/* TAB 1: ADMISSION LEAD QUEUE */}
      {activeTab === 'applications' && (
        <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
          <div className="p-4 border-b border-slate-800 flex items-center justify-between">
            <h3 className="text-sm font-bold text-white uppercase tracking-wider">Student Lead Management Queue</h3>
            <span className="text-xs text-slate-400">Scoped to {myCollege?.name}</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-950 text-slate-400 uppercase font-mono tracking-wider border-b border-slate-800">
                <tr>
                  <th className="py-3 px-4">Student Name</th>
                  <th className="py-3 px-4">Course</th>
                  <th className="py-3 px-4">Academic Year</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {applications.length === 0 ? (
                  <tr><td colSpan={5} className="py-8 text-center text-slate-400">No student applications received yet.</td></tr>
                ) : (
                  applications.map((app) => (
                    <tr key={app.id} className="hover:bg-slate-950/40">
                      <td className="py-3.5 px-4 font-semibold text-white">
                        {app.student?.fullName || 'Student'}
                        <span className="block text-[10px] text-slate-400 font-mono">{app.student?.phone}</span>
                      </td>
                      <td className="py-3.5 px-4 text-slate-200 font-medium">{app.course?.name}</td>
                      <td className="py-3.5 px-4 text-slate-400 font-mono">{app.academicYear}</td>
                      <td className="py-3.5 px-4 font-bold">
                        <span className={`px-2.5 py-0.5 rounded text-[10px] uppercase font-mono border ${
                          app.status === 'enrolled' ? 'bg-emerald-950 text-emerald-400 border-emerald-800' :
                          app.status === 'admitted' ? 'bg-emerald-900/40 text-emerald-300 border-emerald-700' :
                          app.status === 'rejected' ? 'bg-red-950 text-red-400 border-red-800' :
                          'bg-slate-800 text-slate-300 border-slate-700'
                        }`}>
                          {app.status}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          {app.status === 'submitted' && (
                            <button
                              onClick={() => handleUpdateAppStatus(app.id, 'admitted')}
                              className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold px-2.5 py-1 rounded text-[11px]"
                            >
                              Admit Student
                            </button>
                          )}
                          {app.status === 'admitted' && (
                            <button
                              onClick={() => handleUpdateAppStatus(app.id, 'enrolled')}
                              className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold px-2.5 py-1 rounded text-[11px]"
                            >
                              Confirm Enrollment
                            </button>
                          )}
                          {app.status !== 'rejected' && app.status !== 'enrolled' && (
                            <button
                              onClick={() => handleUpdateAppStatus(app.id, 'rejected')}
                              className="bg-slate-800 hover:bg-red-950 hover:text-red-400 text-slate-300 px-2 py-1 rounded text-[11px]"
                            >
                              Reject
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 2: FEE RECEIPT & BENEFIT VERIFICATION QUEUE */}
      {activeTab === 'claims' && (
        <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
          <div className="p-4 border-b border-slate-800 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-white uppercase tracking-wider">Fee Receipt & Enrollment Verification Queue</h3>
              <p className="text-xs text-slate-400">Verify student uploaded fee receipts before sending to CampusCash Ops for final audit & disbursement.</p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-950 text-slate-400 uppercase font-mono tracking-wider border-b border-slate-800">
                <tr>
                  <th className="py-3 px-4">Student</th>
                  <th className="py-3 px-4">Claimed Benefit</th>
                  <th className="py-3 px-4">Proof Documents</th>
                  <th className="py-3 px-4">Verification Status</th>
                  <th className="py-3 px-4 text-right">Verification Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {benefitClaims.length === 0 ? (
                  <tr><td colSpan={5} className="py-8 text-center text-slate-400">No benefit claims in queue for verification.</td></tr>
                ) : (
                  benefitClaims.map((claim) => (
                    <tr key={claim.id} className="hover:bg-slate-950/40">
                      <td className="py-3.5 px-4 font-semibold text-white">
                        {claim.student?.fullName || 'Student'}
                        <span className="block text-[10px] text-slate-400 font-mono">Claim ID: {claim.id}</span>
                      </td>

                      <td className="py-3.5 px-4 font-mono font-bold text-emerald-400">
                        ₹{claim.claimedAmount.toLocaleString('en-IN')}
                      </td>

                      <td className="py-3.5 px-4">
                        {claim.proofDocs && claim.proofDocs.length > 0 ? (
                          claim.proofDocs.map((doc, idx) => (
                            <a
                              key={idx}
                              href={doc.url}
                              target="_blank"
                              rel="noreferrer"
                              className="text-emerald-400 hover:text-emerald-300 font-mono flex items-center gap-1 underline text-[11px]"
                            >
                              <Eye className="w-3 h-3" /> View Fee Receipt Document
                            </a>
                          ))
                        ) : (
                          <span className="text-amber-400 font-mono text-[11px]">Pending student upload</span>
                        )}
                      </td>

                      <td className="py-3.5 px-4">
                        <span className={`px-2.5 py-0.5 rounded text-[10px] uppercase font-mono border ${
                          claim.status === 'disbursed' ? 'bg-emerald-950 text-emerald-400 border-emerald-800' :
                          claim.status === 'under_admin_audit' ? 'bg-amber-950 text-amber-300 border-amber-800' :
                          'bg-slate-800 text-slate-300 border-slate-700'
                        }`}>
                          {claim.status.replace(/_/g, ' ')}
                        </span>
                      </td>

                      <td className="py-3.5 px-4 text-right">
                        {claim.status === 'under_institute_verification' ? (
                          <div className="flex items-center justify-end gap-2">
                            <button
                              onClick={() => handleVerifyClaim(claim.id, 'approve')}
                              className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold px-3 py-1 rounded text-[11px]"
                            >
                              ✓ Confirm Fee Paid
                            </button>
                            <button
                              onClick={() => handleVerifyClaim(claim.id, 'reject')}
                              className="bg-red-950 hover:bg-red-900 text-red-300 border border-red-800 font-semibold px-2.5 py-1 rounded text-[11px]"
                            >
                              Dispute
                            </button>
                          </div>
                        ) : (
                          <span className="text-[11px] text-slate-500 font-mono">Action Complete</span>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: STUDENT SAVINGS & PROGRAMME STRUCTURE */}
      {activeTab === 'agreements' && (
        <div className="space-y-6">
          {myCollege?.agreement ? (
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
              <div className="flex items-center justify-between border-b border-slate-800 pb-4 mb-4">
                <div>
                  <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-emerald-950 text-emerald-400 border border-emerald-800 font-semibold">
                    Institutional Partnership: ACTIVE
                  </span>
                  <h3 className="text-lg font-bold text-white mt-1">Student Savings & Fee Waiver Allocation</h3>
                  <p className="text-xs text-slate-400">Partner Code: {myCollege.agreement.id} • Campus Benefit Programme</p>
                </div>
                <span className="text-emerald-400 font-extrabold text-xl font-mono">
                  Total Incentive: ₹{myCollege.agreement.incentiveAmount.toLocaleString('en-IN')}/admission
                </span>
              </div>

              {/* Split Breakdown */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                <div className="bg-slate-950 p-4 rounded-lg border border-slate-800">
                  <span className="text-xs text-slate-400 block font-medium">Student Benefit Earmark</span>
                  <span className="text-2xl font-bold text-emerald-400 font-mono">₹{myCollege.agreement.studentBenefitAmount.toLocaleString('en-IN')}</span>
                  <p className="text-[10px] text-slate-500 mt-1">Pass-through directly to verified student wallet</p>
                </div>

                <div className="bg-slate-950 p-4 rounded-lg border border-slate-800">
                  <span className="text-xs text-slate-400 block font-medium">CampusCash Platform Service Fee</span>
                  <span className="text-2xl font-bold text-white font-mono">₹{myCollege.agreement.platformFeeAmount.toLocaleString('en-IN')}</span>
                  <p className="text-[10px] text-slate-500 mt-1">Marketing & platform operations revenue</p>
                </div>

                <div className="bg-slate-950 p-4 rounded-lg border border-slate-800">
                  <span className="text-xs text-slate-400 block font-medium">Opportunity Fund</span>
                  <span className="text-2xl font-bold text-slate-300 font-mono">₹{myCollege.agreement.opportunityFundAmount.toLocaleString('en-IN')}</span>
                  <p className="text-[10px] text-slate-500 mt-1">Institutional welfare / campus pool</p>
                </div>
              </div>
            </div>
          ) : (
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-8 text-center text-slate-400 text-sm">
              No active agreement loaded for this college.
            </div>
          )}
        </div>
      )}
    </div>
  );
};
