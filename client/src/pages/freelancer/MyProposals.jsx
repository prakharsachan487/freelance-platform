import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { apiFetch } from '../../services/api';
import { Button } from '../../components/ui/Button';
import { Alert } from '../../components/ui/Alert';
import { LoadingSpinner } from '../../components/ui/LoadingSpinner';
import { ProposalStatusBadge } from '../../components/ui/ProposalStatusBadge';
import { EditProposalModal } from '../../components/freelancer/EditProposalModal';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { FileText, DollarSign, Clock, Search, ArrowRight } from 'lucide-react';

const tabs = ['All', 'Pending', 'Accepted', 'Rejected', 'Withdrawn'];
const tabValues = ['ALL', 'PENDING', 'ACCEPTED', 'REJECTED', 'WITHDRAWN'];

export const MyProposals = () => {
  const [proposals, setProposals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState('ALL');

  const [editingProposal, setEditingProposal] = useState(null);
  const [withdrawingProposal, setWithdrawingProposal] = useState(null);
  const [withdrawLoading, setWithdrawLoading] = useState(false);

  const fetchMyProposals = async () => {
    setLoading(true);
    setError('');
    const res = await apiFetch('/proposals/my');
    setLoading(false);
    if (!res.ok) { setError(res.error); return; }
    setProposals(res.data.proposals || []);
  };

  useEffect(() => { fetchMyProposals(); }, []);

  const counts = {
    ALL: proposals.length,
    PENDING: proposals.filter((p) => p.status === 'PENDING').length,
    ACCEPTED: proposals.filter((p) => p.status === 'ACCEPTED').length,
    REJECTED: proposals.filter((p) => p.status === 'REJECTED').length,
    WITHDRAWN: proposals.filter((p) => p.status === 'WITHDRAWN').length,
  };

  const filtered = activeTab === 'ALL' ? proposals : proposals.filter((p) => p.status === activeTab);

  const handleProposalUpdated = (updated) =>
    setProposals((prev) => prev.map((p) => (p.id === updated.id ? { ...p, ...updated } : p)));

  const handleConfirmWithdraw = async () => {
    if (!withdrawingProposal) return;
    setWithdrawLoading(true);
    const res = await apiFetch(`/proposals/${withdrawingProposal.id}`, { method: 'DELETE' });
    setWithdrawLoading(false);
    if (res.ok) { handleProposalUpdated(res.data.proposal); setWithdrawingProposal(null); }
    else { setError(res.error); setWithdrawingProposal(null); }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-6 border-b border-slate-200">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900 tracking-tight">My Proposals</h1>
          <p className="text-sm text-slate-500 mt-0.5">Track your submitted bids and their status</p>
        </div>
        <Link to="/freelancer/projects">
          <Button variant="outline" size="sm">
            <Search className="w-4 h-4" />
            Find more projects
          </Button>
        </Link>
      </div>

      <Alert type="error" message={error} />

      {/* Tabs */}
      <div className="flex items-center gap-1 overflow-x-auto border-b border-slate-200">
        {tabs.map((tab, i) => {
          const val = tabValues[i];
          return (
            <button
              key={val}
              onClick={() => setActiveTab(val)}
              className={`pb-3 px-3 text-sm font-medium border-b-2 transition-colors whitespace-nowrap ${
                activeTab === val
                  ? 'border-indigo-600 text-indigo-600'
                  : 'border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300'
              }`}
            >
              {tab} {counts[val] > 0 && <span className="ml-1 text-xs opacity-70">({counts[val]})</span>}
            </button>
          );
        })}
      </div>

      {loading ? (
        <LoadingSpinner className="py-12" />
      ) : filtered.length === 0 ? (
        <div className="py-16 text-center space-y-3">
          <div className="w-12 h-12 border border-slate-200 rounded-lg flex items-center justify-center mx-auto text-slate-400">
            <FileText className="w-5 h-5" />
          </div>
          <p className="text-sm font-medium text-slate-700">No proposals found</p>
          <p className="text-xs text-slate-400">
            {activeTab === 'ALL' ? 'Submit your first bid to get started.' : `No ${activeTab.toLowerCase()} proposals.`}
          </p>
        </div>
      ) : (
        <div className="divide-y divide-slate-200">
          {filtered.map((proposal) => (
            <div key={proposal.id} className="py-5 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <ProposalStatusBadge status={proposal.status} />
                    <span className="text-xs text-slate-400">
                      Submitted {new Date(proposal.created_at).toLocaleDateString()}
                    </span>
                  </div>
                  <p className="text-base font-semibold text-slate-900">
                    {proposal.project ? (
                      <Link
                        to={`/freelancer/projects/${proposal.project.id}`}
                        className="hover:text-indigo-600 transition-colors"
                      >
                        {proposal.project.title}
                      </Link>
                    ) : (
                      `Project #${proposal.project_id}`
                    )}
                  </p>
                  <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500">
                    <span className="flex items-center gap-1 font-medium text-slate-700">
                      <DollarSign className="w-3.5 h-3.5 text-slate-400" />
                      Bid: ${proposal.bid_amount}
                    </span>
                    <span className="flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" />
                      Est. {proposal.estimated_days} days
                    </span>
                    {proposal.project?.budget && (
                      <span className="text-slate-400">Client budget: ${proposal.project.budget}</span>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {proposal.status === 'ACCEPTED' ? (
                    <Link to={`/freelancer/projects/${proposal.project_id}/workspace`}>
                      <Button variant="primary" size="sm">
                        Open workspace
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Button>
                    </Link>
                  ) : proposal.status === 'PENDING' ? (
                    <>
                      <Button variant="secondary" size="sm" onClick={() => setEditingProposal(proposal)}>Edit</Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-rose-600 hover:text-rose-700 hover:bg-rose-50"
                        onClick={() => setWithdrawingProposal(proposal)}
                      >
                        Withdraw
                      </Button>
                    </>
                  ) : null}
                </div>
              </div>

              {/* Cover letter preview */}
              <blockquote className="text-sm text-slate-600 bg-slate-50 border border-slate-200 rounded-lg px-4 py-3 leading-relaxed line-clamp-2">
                {proposal.cover_letter}
              </blockquote>
            </div>
          ))}
        </div>
      )}

      <EditProposalModal
        isOpen={!!editingProposal}
        proposal={editingProposal}
        onClose={() => setEditingProposal(null)}
        onSuccess={handleProposalUpdated}
      />
      <ConfirmDialog
        isOpen={!!withdrawingProposal}
        title="Withdraw proposal"
        message="Are you sure you want to withdraw this proposal? You can re-submit if the project is still open."
        confirmText="Withdraw"
        confirmVariant="danger"
        isLoading={withdrawLoading}
        onConfirm={handleConfirmWithdraw}
        onCancel={() => setWithdrawingProposal(null)}
      />
    </div>
  );
};
