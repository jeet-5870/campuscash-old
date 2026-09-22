import { useState, useEffect } from 'react';
import { User, Campaign, CampaignApplication, CreatorDeliverable } from '../types';
import { api } from '../api';
import { Megaphone, Users, ShieldCheck, Plus, CheckCircle2, AlertTriangle, ExternalLink, RefreshCw, AlertCircle } from 'lucide-react';

interface BrandPortalProps {
  currentUser: User;
}

export const BrandPortal: React.FC<BrandPortalProps> = ({ currentUser }) => {
  const [activeTab, setActiveTab] = useState<'moderation' | 'applications' | 'create' | 'campaigns'>('moderation');

  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [campaignApplications, setCampaignApplications] = useState<CampaignApplication[]>([]);
  const [deliverables, setDeliverables] = useState<CreatorDeliverable[]>([]);

  // Form state for creation
  const [title, setTitle] = useState<string>('');
  const [brief, setBrief] = useState<string>('');
  const [contentGuidelines, setContentGuidelines] = useState<string>('');
  const [deliverableType, setDeliverableType] = useState<'instagram_reel' | 'youtube_short' | 'ugc_video'>('instagram_reel');
  const [perCreatorPayout, setPerCreatorPayout] = useState<string>('1500');
  const [maxCreators, setMaxCreators] = useState<string>('10');
  const [selectedDistricts, setSelectedDistricts] = useState<string[]>(['Kanpur', 'Etawah', 'Lucknow']);

  const [loading, setLoading] = useState<boolean>(false);
  const [msg, setMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const brandId = currentUser.brandManager?.brandId || 'brd_chaipoint_01';

  useEffect(() => {
    loadData();
  }, [currentUser.id]);

  const loadData = async () => {
    setLoading(true);
    try {
      const [cmps, apps, delivs] = await Promise.all([
        api.getCampaigns({ brandId }),
        api.getCampaignApplications(),
        api.getDeliverables(),
      ]);

      setCampaigns(cmps);
      setCampaignApplications(apps);
      setDeliverables(delivs);
    } catch (err: any) {
      setMsg({ type: 'error', text: err.message });
    } finally {
      setLoading(false);
    }
  };

  const handleCreateCampaign = async (e: React.FormEvent) => {
    e.preventDefault();
    const payout = parseFloat(perCreatorPayout);
    const count = parseInt(maxCreators, 10);
    const totalBudget = payout * count;

    try {
      setLoading(true);
      await api.createCampaign({
        brandId,
        title,
        brief,
        contentGuidelines,
        deliverableType,
        perCreatorPayout: payout,
        maxCreators: count,
        budgetTotal: totalBudget,
        targetDistricts: selectedDistricts,
      });

      setMsg({ type: 'success', text: `Campaign "${title}" created successfully!` });
      setActiveTab('campaigns');
      loadData();
    } catch (err: any) {
      setMsg({ type: 'error', text: err.message });
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateAppStatus = async (appId: string, status: 'shortlisted' | 'selected' | 'rejected') => {
    try {
      setLoading(true);
      await api.updateCampaignAppStatus(appId, status, currentUser.id);
      setMsg({ type: 'success', text: `Creator status updated to ${status}.` });
      loadData();
    } catch (err: any) {
      setMsg({ type: 'error', text: err.message });
    } finally {
      setLoading(false);
    }
  };

  const handleReviewDeliverable = async (delivId: string, action: 'approve' | 'request_revision' | 'reject', overrideTag?: boolean) => {
    try {
      setLoading(true);
      const res = await api.reviewDeliverable(
        delivId,
        action,
        currentUser.id,
        action === 'request_revision' ? 'ASCI Compliance Check: Please include upfront #Ad or #Sponsored in caption.' : undefined,
        overrideTag
      );

      if (action === 'approve') {
        setMsg({ type: 'success', text: `Deliverable APPROVED! Creator payout credited to student wallet.` });
      } else if (action === 'request_revision') {
        setMsg({ type: 'error', text: `Revision requested from creator.` });
      } else {
        setMsg({ type: 'error', text: `Deliverable rejected.` });
      }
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

      {/* Header Banner */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="text-[10px] uppercase font-mono px-2 py-0.5 rounded bg-emerald-950 text-emerald-400 border border-emerald-800 font-semibold">
            Regional UGC Brand Manager Console
          </span>
          <h2 className="text-xl font-extrabold text-white mt-1">Chai Point UP Regional Ventures</h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Active Campaigns: {campaigns.length} • Content Moderation Queue: <span className="text-amber-400 font-bold">{deliverables.filter(d => d.status === 'submitted').length} Pending</span>
          </p>
        </div>

        <button
          onClick={() => setActiveTab('create')}
          className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold px-4 py-2 rounded-lg text-xs flex items-center gap-1.5 transition-all shadow-md shadow-emerald-500/20"
        >
          <Plus className="w-4 h-4" /> Create Campaign Brief
        </button>
      </div>

      {/* Portal Tabs */}
      <div className="border-b border-slate-800 flex space-x-8">
        <button
          onClick={() => setActiveTab('moderation')}
          className={`pb-3 text-sm font-semibold flex items-center gap-2 border-b-2 transition-all ${
            activeTab === 'moderation' ? 'border-emerald-500 text-emerald-400 font-bold' : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          <ShieldCheck className="w-4 h-4" /> UGC Content Moderation ({deliverables.length})
        </button>

        <button
          onClick={() => setActiveTab('applications')}
          className={`pb-3 text-sm font-semibold flex items-center gap-2 border-b-2 transition-all ${
            activeTab === 'applications' ? 'border-emerald-500 text-emerald-400 font-bold' : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          <Users className="w-4 h-4" /> Creator Applicants ({campaignApplications.length})
        </button>

        <button
          onClick={() => setActiveTab('campaigns')}
          className={`pb-3 text-sm font-semibold flex items-center gap-2 border-b-2 transition-all ${
            activeTab === 'campaigns' ? 'border-emerald-500 text-emerald-400 font-bold' : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          <Megaphone className="w-4 h-4" /> Active Briefs ({campaigns.length})
        </button>
      </div>

      {/* TAB 1: UGC MODERATION QUEUE (ASCI HARD GATE) */}
      {activeTab === 'moderation' && (
        <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
          <div className="p-4 border-b border-slate-800 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-white uppercase tracking-wider">Content Moderation & Creator Review</h3>
              <p className="text-xs text-slate-400">Review student creator posts and approve wallet payout rewards.</p>
            </div>
            <span className="text-xs bg-emerald-950 text-emerald-400 border border-emerald-800 px-3 py-1 rounded font-semibold font-mono">
              Revision Cap: 2 Cycles
            </span>
          </div>

          <div className="divide-y divide-slate-800">
            {deliverables.length === 0 ? (
              <div className="p-8 text-center text-slate-400 text-sm">No deliverables submitted for review yet.</div>
            ) : (
              deliverables.map((deliv) => (
                <div key={deliv.id} className="p-5">
                  <div className="flex flex-wrap items-start justify-between gap-4 mb-3">
                    <div>
                      <span className="text-xs font-mono text-slate-400">Deliverable ID: {deliv.id} • Platform: {deliv.platform.toUpperCase()}</span>
                      <h4 className="text-base font-bold text-white mt-0.5">{deliv.campaign?.title}</h4>
                      <p className="text-xs text-slate-300">Submitted by: <strong className="text-emerald-400">{deliv.student?.fullName}</strong> ({deliv.student?.phone})</p>
                    </div>

                    <div className="flex items-center gap-2">
                      {/* Creator Tag Indicator */}
                      <span className={`px-2.5 py-1 rounded text-xs font-semibold border flex items-center gap-1 ${
                        deliv.disclosureTagPresent
                          ? 'bg-emerald-950 text-emerald-400 border-emerald-800'
                          : 'bg-amber-950 text-amber-400 border-amber-800'
                      }`}>
                        {deliv.disclosureTagPresent ? '✓ Brand Mention Included' : '⚠️ Brand Tag Pending'}
                      </span>

                      <span className={`px-2.5 py-1 rounded text-xs font-semibold border uppercase font-mono ${
                        deliv.status === 'approved' ? 'bg-emerald-950 text-emerald-400 border-emerald-800' :
                        deliv.status === 'revision_requested' ? 'bg-amber-950 text-amber-300 border-amber-800' :
                        deliv.status === 'rejected' ? 'bg-red-950 text-red-400 border-red-800' :
                        'bg-slate-800 text-slate-300 border-slate-700'
                      }`}>
                        {deliv.status.replace('_', ' ')}
                      </span>
                    </div>
                  </div>

                  {/* Submission link & caption details */}
                  <div className="bg-slate-950 border border-slate-800 rounded-lg p-3 mb-4 text-xs space-y-2">
                    <div>
                      <strong className="text-slate-400">Content Link: </strong>
                      <a href={deliv.submissionUrl} target="_blank" rel="noreferrer" className="text-emerald-400 underline font-mono">
                        {deliv.submissionUrl} <ExternalLink className="w-3 h-3 inline" />
                      </a>
                    </div>
                    <div>
                      <strong className="text-slate-400">Caption Text: </strong>
                      <span className="text-slate-200 font-sans italic">"{deliv.captionText || 'No caption'}"</span>
                    </div>
                    <div className="text-[11px] text-slate-500 font-mono">
                      Revision Count: {deliv.revisionCount} / 2 cycles max
                    </div>
                  </div>

                  {/* Action buttons with ASCI enforcement notice */}
                  {deliv.status === 'submitted' && (
                    <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                      <div className="text-xs text-slate-400">
                        {!deliv.disclosureTagPresent && (
                          <span className="text-red-400 flex items-center gap-1 font-semibold">
                            <AlertCircle className="w-3.5 h-3.5" /> Approval blocked: Caption lacks #Ad / #Sponsored tag. Request revision below.
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => handleReviewDeliverable(deliv.id, 'request_revision')}
                          className="bg-amber-950 hover:bg-amber-900 text-amber-300 border border-amber-800 font-semibold px-3 py-1.5 rounded text-xs"
                        >
                          Request Revision
                        </button>

                        <button
                          onClick={() => handleReviewDeliverable(deliv.id, 'approve')}
                          className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold px-4 py-1.5 rounded text-xs transition-all"
                        >
                          ✓ Approve & Release Payout (₹{deliv.campaign?.perCreatorPayout || 1500})
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* TAB 2: CREATOR APPLICANTS */}
      {activeTab === 'applications' && (
        <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
          <div className="p-4 border-b border-slate-800 flex items-center justify-between">
            <h3 className="text-sm font-bold text-white uppercase tracking-wider">Student Creator Applicants Queue</h3>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-950 text-slate-400 uppercase font-mono tracking-wider border-b border-slate-800">
                <tr>
                  <th className="py-3 px-4">Student Creator</th>
                  <th className="py-3 px-4">Campaign</th>
                  <th className="py-3 px-4">Pitch Note</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Selection Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {campaignApplications.length === 0 ? (
                  <tr><td colSpan={5} className="py-8 text-center text-slate-400">No applicants for campaign briefs yet.</td></tr>
                ) : (
                  campaignApplications.map((app) => (
                    <tr key={app.id} className="hover:bg-slate-950/40">
                      <td className="py-3.5 px-4 font-semibold text-white">
                        {app.student?.fullName}
                        <span className="block text-[10px] text-emerald-400 font-mono">{app.studentProfile?.instagramHandle || '@creator'}</span>
                      </td>

                      <td className="py-3.5 px-4 text-slate-200">{app.campaign?.title}</td>

                      <td className="py-3.5 px-4 text-slate-300 max-w-xs">{app.pitchNote || 'Standard applicant'}</td>

                      <td className="py-3.5 px-4">
                        <span className={`px-2.5 py-0.5 rounded text-[10px] uppercase font-mono border ${
                          app.status === 'selected' ? 'bg-emerald-950 text-emerald-400 border-emerald-800' :
                          app.status === 'rejected' ? 'bg-red-950 text-red-400 border-red-800' :
                          'bg-slate-800 text-slate-300 border-slate-700'
                        }`}>
                          {app.status}
                        </span>
                      </td>

                      <td className="py-3.5 px-4 text-right">
                        {app.status === 'applied' ? (
                          <div className="flex items-center justify-end gap-2">
                            <button
                              onClick={() => handleUpdateAppStatus(app.id, 'selected')}
                              className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold px-3 py-1 rounded text-[11px]"
                            >
                              Select Creator
                            </button>
                            <button
                              onClick={() => handleUpdateAppStatus(app.id, 'rejected')}
                              className="bg-slate-800 hover:bg-red-950 hover:text-red-400 text-slate-300 px-2 py-1 rounded text-[11px]"
                            >
                              Reject
                            </button>
                          </div>
                        ) : (
                          <span className="text-[11px] text-slate-500 font-mono">Selected</span>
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

      {/* TAB 3: CREATE CAMPAIGN BRIEF FORM */}
      {activeTab === 'create' && (
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 max-w-2xl mx-auto">
          <h3 className="text-base font-bold text-white mb-1">Create New UGC Campaign Brief</h3>
          <p className="text-xs text-slate-400 mb-6">Specify creator deliverables, guidelines, and per-creator payout rewards.</p>

          <form onSubmit={handleCreateCampaign} className="space-y-4 text-xs">
            <div>
              <label className="font-semibold text-slate-300 block mb-1">Campaign Title</label>
              <input
                type="text"
                placeholder="e.g. Chai Point Kanpur Campus Monsoon Reel"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 text-white rounded-lg p-2.5 outline-none focus:border-emerald-500"
                required
              />
            </div>

            <div>
              <label className="font-semibold text-slate-300 block mb-1">Campaign Brief Text</label>
              <textarea
                rows={4}
                placeholder="Describe the UGC video concept, vibe, and deliverables..."
                value={brief}
                onChange={(e) => setBrief(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 text-white rounded-lg p-2.5 outline-none focus:border-emerald-500"
                required
              />
            </div>

            <div>
              <label className="font-semibold text-slate-300 block mb-1">Content Guidelines</label>
              <input
                type="text"
                placeholder="e.g. Show student combo, upbeat music, clear logo display"
                value={contentGuidelines}
                onChange={(e) => setContentGuidelines(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 text-white rounded-lg p-2.5 outline-none focus:border-emerald-500"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="font-semibold text-slate-300 block mb-1">Per Creator Payout (₹)</label>
                <input
                  type="number"
                  value={perCreatorPayout}
                  onChange={(e) => setPerCreatorPayout(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 text-white font-mono rounded-lg p-2.5 outline-none focus:border-emerald-500"
                  required
                />
              </div>

              <div>
                <label className="font-semibold text-slate-300 block mb-1">Max Creators</label>
                <input
                  type="number"
                  value={maxCreators}
                  onChange={(e) => setMaxCreators(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 text-white font-mono rounded-lg p-2.5 outline-none focus:border-emerald-500"
                  required
                />
              </div>
            </div>

            {/* Calculated Total Budget */}
            <div className="bg-slate-950 border border-emerald-900/60 p-3 rounded-lg flex items-center justify-between text-xs">
              <span className="text-slate-400">Calculated Campaign Budget Total:</span>
              <span className="text-emerald-400 font-extrabold font-mono text-sm">
                ₹{(parseFloat(perCreatorPayout || '0') * parseInt(maxCreators || '0', 10)).toLocaleString('en-IN')}
              </span>
            </div>

            <div className="flex items-center justify-end gap-3 pt-3">
              <button type="button" onClick={() => setActiveTab('campaigns')} className="text-slate-400 hover:text-white px-3 py-2">
                Cancel
              </button>
              <button type="submit" disabled={loading} className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold px-4 py-2 rounded">
                Publish Campaign Brief
              </button>
            </div>
          </form>
        </div>
      )}

      {/* TAB 4: ACTIVE CAMPAIGNS LIST */}
      {activeTab === 'campaigns' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {campaigns.map((cmp) => (
            <div key={cmp.id} className="bg-slate-900 border border-slate-800 rounded-xl p-5">
              <div className="flex items-start justify-between mb-3">
                <div>
                  <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-emerald-950 text-emerald-400 border border-emerald-800 font-semibold">
                    {cmp.status.toUpperCase()}
                  </span>
                  <h4 className="text-base font-bold text-white mt-1">{cmp.title}</h4>
                </div>
                <span className="text-emerald-400 font-mono font-bold text-sm">₹{cmp.perCreatorPayout}/creator</span>
              </div>

              <p className="text-xs text-slate-300 mb-3 whitespace-pre-line bg-slate-950 p-3 rounded border border-slate-800">{cmp.brief}</p>

              <div className="flex items-center justify-between text-xs text-slate-400 font-mono pt-2 border-t border-slate-800">
                <span>Budget: ₹{cmp.budgetTotal.toLocaleString('en-IN')}</span>
                <span>Max Creators: {cmp.maxCreators}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
