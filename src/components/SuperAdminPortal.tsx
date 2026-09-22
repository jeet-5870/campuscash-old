import React, { useState, useEffect } from 'react';
import { User, College, AdmissionBenefitClaim, PayoutRequest, AuditLog } from '../types';
import { api } from '../api';
import { ShieldCheck, Building2, DollarSign, FileCheck, CheckCircle2, AlertTriangle, Lock, Eye, History, ArrowDownRight } from 'lucide-react';

interface SuperAdminPortalProps {
  currentUser: User;
}

export const SuperAdminPortal: React.FC<SuperAdminPortalProps> = ({ currentUser }) => {
  const [activeTab, setActiveTab] = useState<'audit_claims' | 'payouts' | 'colleges' | 'logs'>('audit_claims');

  const [colleges, setColleges] = useState<College[]>([]);
  const [claims, setClaims] = useState<AdmissionBenefitClaim[]>([]);
  const [payouts, setPayouts] = useState<PayoutRequest[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);

  const [loading, setLoading] = useState<boolean>(false);
  const [msg, setMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    loadData();
  }, [currentUser.id]);

  const loadData = async () => {
    setLoading(true);
    try {
      const [cols, clms, pyts, logs] = await Promise.all([
        api.getColleges(),
        api.getBenefitClaims(),
        api.getPayoutRequests(),
        api.getAuditLogs(),
      ]);

      setColleges(cols);
      setClaims(clms);
      setPayouts(pyts);
      setAuditLogs(logs);
    } catch (err: any) {
      setMsg({ type: 'error', text: err.message });
    } finally {
      setLoading(false);
    }
  };

  const handleAdminAuditClaim = async (claimId: string, action: 'approve' | 'reject') => {
    try {
      setLoading(true);
      const res = await api.adminAuditClaim(
        claimId,
        action,
        currentUser.id,
        action === 'approve' ? 'Audited against institutional agreement split terms. Disbursement approved.' : 'Rejected during ops audit.'
      );

      if (action === 'approve') {
        setMsg({ type: 'success', text: `Benefit claim AUDITED & DISBURSED! ₹${res.disbursedAmount} credited to student double-entry wallet.` });
      } else {
        setMsg({ type: 'error', text: 'Benefit claim rejected.' });
      }
      loadData();
    } catch (err: any) {
      setMsg({ type: 'error', text: err.message });
    } finally {
      setLoading(false);
    }
  };

  const handleProcessPayout = async (payoutId: string, status: 'completed' | 'failed') => {
    try {
      setLoading(true);
      await api.processPayout(payoutId, status, currentUser.id);
      setMsg({ type: 'success', text: `Payout request marked as ${status}.` });
      loadData();
    } catch (err: any) {
      setMsg({ type: 'error', text: err.message });
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateCollegeApproval = async (collegeId: string, approvalStatus: 'verified' | 'suspended' | 'rejected') => {
    try {
      setLoading(true);
      await api.updateCollegeApproval(collegeId, approvalStatus, currentUser.id);
      setMsg({ type: 'success', text: `College approval status set to ${approvalStatus}.` });
      loadData();
    } catch (err: any) {
      setMsg({ type: 'error', text: err.message });
    } bash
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

      {/* Header Banner */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="text-[10px] uppercase font-mono px-2 py-0.5 rounded bg-emerald-950 text-emerald-400 border border-emerald-800 font-semibold">
            CampusCash Super Admin Operations Console
          </span>
          <h2 className="text-xl font-extrabold text-white mt-1">Platform Operations & Student Rewards Hub</h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Audit benefit claims, execute student wallet payouts, verify partner institutions & inspect system audit logs.
          </p>
        </div>

        <div className="flex items-center gap-3 text-xs">
          <div className="bg-slate-950 px-3.5 py-2 rounded-lg border border-slate-800 text-center">
            <span className="text-slate-400 block text-[10px] uppercase font-mono">Pending Audits</span>
            <span className="text-base font-bold text-amber-400 font-mono">{claims.filter(c => c.status === 'under_admin_audit').length}</span>
          </div>
          <div className="bg-slate-950 px-3.5 py-2 rounded-lg border border-slate-800 text-center">
            <span className="text-slate-400 block text-[10px] uppercase font-mono">Payout Queue</span>
            <span className="text-base font-bold text-emerald-400 font-mono">{payouts.filter(p => p.status === 'processing').length}</span>
          </div>
        </div>
      </div>

      {/* Portal Tabs */}
      <div className="border-b border-slate-800 flex space-x-8">
        <button
          onClick={() => setActiveTab('audit_claims')}
          className={`pb-3 text-sm font-semibold flex items-center gap-2 border-b-2 transition-all ${
            activeTab === 'audit_claims' ? 'border-emerald-500 text-emerald-400 font-bold' : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          <FileCheck className="w-4 h-4" /> Benefit Claim Audit Queue ({claims.filter(c => c.status === 'under_admin_audit').length})
        </button>

        <button
          onClick={() => setActiveTab('payouts')}
          className={`pb-3 text-sm font-semibold flex items-center gap-2 border-b-2 transition-all ${
            activeTab === 'payouts' ? 'border-emerald-500 text-emerald-400 font-bold' : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          <DollarSign className="w-4 h-4" /> Bank Payouts Queue ({payouts.length})
        </button>

        <button
          onClick={() => setActiveTab('colleges')}
          className={`pb-3 text-sm font-semibold flex items-center gap-2 border-b-2 transition-all ${
            activeTab === 'colleges' ? 'border-emerald-500 text-emerald-400 font-bold' : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          <Building2 className="w-4 h-4" /> Institute Approvals ({colleges.length})
        </button>

        <button
          onClick={() => setActiveTab('logs')}
          className={`pb-3 text-sm font-semibold flex items-center gap-2 border-b-2 transition-all ${
            activeTab === 'logs' ? 'border-emerald-500 text-emerald-400 font-bold' : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          <History className="w-4 h-4" /> System Audit Logs
        </button>
      </div>

      {/* TAB 1: BENEFIT CLAIM AUDIT QUEUE */}
      {activeTab === 'audit_claims' && (
        <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
          <div className="p-4 border-b border-slate-800 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-white uppercase tracking-wider">Independent Administrative Audit Queue</h3>
              <p className="text-xs text-slate-400 font-sans">Verifies proof of admission and student savings pass before executing ledger credit.</p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-950 text-slate-400 uppercase font-mono tracking-wider border-b border-slate-800">
                <tr>
                  <th className="py-3 px-4">Claim ID & Student</th>
                  <th className="py-3 px-4">College & Course</th>
                  <th className="py-3 px-4">Claimed Split</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Audit Sign-Off Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {claims.length === 0 ? (
                  <tr><td colSpan={5} className="py-8 text-center text-slate-400">No benefit claims pending administrative audit.</td></tr>
                ) : (
                  claims.map((claim) => (
                    <tr key={claim.id} className="hover:bg-slate-950/40">
                      <td className="py-3.5 px-4 font-semibold text-white">
                        {claim.student?.fullName}
                        <span className="block text-[10px] text-slate-400 font-mono">Claim ID: {claim.id}</span>
                      </td>

                      <td className="py-3.5 px-4 text-slate-300">
                        {claim.college?.name}
                        <span className="block text-[10px] text-slate-500">{claim.application?.course?.name}</span>
                      </td>

                      <td className="py-3.5 px-4 font-mono">
                        <span className="text-emerald-400 font-bold text-sm">₹{claim.claimedAmount.toLocaleString('en-IN')}</span>
                        <span className="block text-[10px] text-slate-500">Student Benefit Earmark</span>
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
                        {claim.status === 'under_admin_audit' ? (
                          <div className="flex items-center justify-end gap-2">
                            <button
                              onClick={() => handleAdminAuditClaim(claim.id, 'approve')}
                              className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold px-3 py-1 rounded text-[11px]"
                            >
                              ✓ Sign Off & Disburse ₹{claim.claimedAmount}
                            </button>
                            <button
                              onClick={() => handleAdminAuditClaim(claim.id, 'reject')}
                              className="bg-red-950 text-red-300 border border-red-800 px-2.5 py-1 rounded text-[11px]"
                            >
                              Reject
                            </button>
                          </div>
                        ) : (
                          <span className="text-[11px] text-slate-500 font-mono">Disbursed to Wallet</span>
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

      {/* TAB 2: BANK PAYOUTS & TDS QUEUE */}
      {activeTab === 'payouts' && (
        <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
          <div className="p-4 border-b border-slate-800 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-white uppercase tracking-wider">Bank & UPI Transfer Processing Queue</h3>
              <p className="text-xs text-slate-400">Processes student wallet withdrawal requests after validating account details.</p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-950 text-slate-400 uppercase font-mono tracking-wider border-b border-slate-800">
                <tr>
                  <th className="py-3 px-4">Payout ID / Date</th>
                  <th className="py-3 px-4">Student & Account</th>
                  <th className="py-3 px-4">Requested Gross</th>
                  <th className="py-3 px-4">Fee Breakdown</th>
                  <th className="py-3 px-4">Net Transfer Amount</th>
                  <th className="py-3 px-4">Bank / UPI Account</th>
                  <th className="py-3 px-4 text-right">Status Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {payouts.length === 0 ? (
                  <tr><td colSpan={7} className="py-8 text-center text-slate-400">No payout requests in queue.</td></tr>
                ) : (
                  payouts.map((p) => (
                    <tr key={p.id} className="hover:bg-slate-950/40">
                      <td className="py-3.5 px-4 font-mono">
                        <span className="text-slate-200 font-semibold">{p.id}</span>
                        <span className="block text-[10px] text-slate-500">{new Date(p.createdAt).toLocaleDateString()}</span>
                      </td>

                      <td className="py-3.5 px-4">
                        <span className="font-semibold text-white block">{p.student?.fullName}</span>
                        <span className="text-[10px] text-emerald-400 font-mono">Account: Verified ({p.student?.panMasked})</span>
                      </td>

                      <td className="py-3.5 px-4 font-mono font-bold text-slate-300">₹{p.requestedAmount.toLocaleString('en-IN')}</td>

                      <td className="py-3.5 px-4 font-mono text-amber-400 font-semibold">₹{p.tdsAmount.toLocaleString('en-IN')}</td>

                      <td className="py-3.5 px-4 font-mono font-extrabold text-emerald-400 text-sm">
                        ₹{p.netAmount.toLocaleString('en-IN')}
                      </td>

                      <td className="py-3.5 px-4 text-slate-300 font-mono text-[11px]">
                        {p.bankAccount ? `${p.bankAccount.accountHolderName} (${p.bankAccount.accountNumberMasked})` : 'Bank Info'}
                      </td>

                      <td className="py-3.5 px-4 text-right">
                        {p.status === 'processing' || p.status === 'requested' ? (
                          <button
                            onClick={() => handleProcessPayout(p.id, 'completed')}
                            className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold px-3 py-1 rounded text-[11px]"
                          >
                            Mark Bank Transfer Completed
                          </button>
                        ) : (
                          <span className={`px-2 py-0.5 rounded text-[10px] uppercase font-mono border ${
                            p.status === 'completed' ? 'bg-emerald-950 text-emerald-400 border-emerald-800' : 'bg-slate-800 text-slate-300'
                          }`}>
                            {p.status}
                          </span>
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

      {/* TAB 3: INSTITUTE APPROVALS */}
      {activeTab === 'colleges' && (
        <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
          <div className="p-4 border-b border-slate-800 flex items-center justify-between">
            <h3 className="text-sm font-bold text-white uppercase tracking-wider">Partner Educational Institutions Allowlist</h3>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-950 text-slate-400 uppercase font-mono tracking-wider border-b border-slate-800">
                <tr>
                  <th className="py-3 px-4">Institute Name</th>
                  <th className="py-3 px-4">District & City</th>
                  <th className="py-3 px-4">Affiliation Body</th>
                  <th className="py-3 px-4">Approval Status</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {colleges.map((col) => (
                  <tr key={col.id} className="hover:bg-slate-950/40">
                    <td className="py-3.5 px-4 font-semibold text-white">{col.name}</td>
                    <td className="py-3.5 px-4 text-slate-300">{col.city}, {col.district}</td>
                    <td className="py-3.5 px-4 text-slate-400">{col.affiliationBody}</td>
                    <td className="py-3.5 px-4 font-bold">
                      <span className={`px-2.5 py-0.5 rounded text-[10px] uppercase font-mono border ${
                        col.approvalStatus === 'verified' ? 'bg-emerald-950 text-emerald-400 border-emerald-800' :
                        'bg-amber-950 text-amber-300 border-amber-800'
                      }`}>
                        {col.approvalStatus}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      {col.approvalStatus === 'pending' ? (
                        <button
                          onClick={() => handleUpdateCollegeApproval(col.id, 'verified')}
                          className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold px-3 py-1 rounded text-[11px]"
                        >
                          Verify & Approve Allowlist
                        </button>
                      ) : (
                        <span className="text-[11px] text-slate-500 font-mono">Allowlisted</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 4: SYSTEM AUDIT LOGS */}
      {activeTab === 'logs' && (
        <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
          <div className="p-4 border-b border-slate-800 flex items-center justify-between">
            <h3 className="text-sm font-bold text-white uppercase tracking-wider">Immutable Security Audit Logs</h3>
          </div>

          <div className="divide-y divide-slate-800 font-mono text-xs max-h-96 overflow-y-auto">
            {auditLogs.map((log) => (
              <div key={log.id} className="p-3 hover:bg-slate-950/40 flex items-center justify-between">
                <div>
                  <span className="text-emerald-400 font-bold">[{log.action}]</span>
                  <span className="text-slate-300 ml-2">Entity: {log.entityType} ({log.entityId})</span>
                </div>
                <span className="text-[10px] text-slate-500">{new Date(log.createdAt).toLocaleString()}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
