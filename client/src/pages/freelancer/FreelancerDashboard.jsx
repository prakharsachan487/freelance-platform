import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { apiFetch } from '../../services/api';
import { Button } from '../../components/ui/Button';
import { Alert } from '../../components/ui/Alert';
import { LoadingSpinner } from '../../components/ui/LoadingSpinner';
import { ProposalStatusBadge } from '../../components/ui/ProposalStatusBadge';
import { NextActionBanner } from '../../components/ui/NextActionBanner';
import { Search, DollarSign, Clock, ArrowRight, Briefcase } from 'lucide-react';

export const FreelancerDashboard = () => {
  const { user } = useAuth();
  const [proposals, setProposals] = useState([]);
  const [openProjectsCount, setOpenProjectsCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchDashboardData = async () => {
    setLoading(true);
    setError('');
    const [proposalsRes, projectsRes] = await Promise.all([
      apiFetch('/proposals/my'),
      apiFetch('/projects?limit=1'),
    ]);
    setLoading(false);
    if (!proposalsRes.ok) { setError(proposalsRes.error); return; }
    setProposals(proposalsRes.data.proposals || []);
    if (projectsRes.ok) setOpenProjectsCount(projectsRes.data.pagination?.total || 0);
  };

  useEffect(() => { fetchDashboardData(); }, []);

  const metrics = {
    total: proposals.length,
    pending: proposals.filter((p) => p.status === 'PENDING').length,
    accepted: proposals.filter((p) => p.status === 'ACCEPTED').length,
  };

  const getTopNextAction = () => {
    const accepted = proposals.find((p) => p.status === 'ACCEPTED');
    if (accepted) return {
      title: 'Proposal accepted — project is active',
      description: `"${accepted.project?.title || 'Project'}" — open the workspace to start work.`,
      actionText: 'Open workspace',
      actionLink: `/freelancer/projects/${accepted.project_id}/workspace`,
      type: 'success',
    };

    const pending = proposals.find((p) => p.status === 'PENDING');
    if (pending) return {
      title: `${metrics.pending} proposal(s) under review`,
      description: `Your bid on "${pending.project?.title || 'Project'}" is being reviewed by the client.`,
      actionText: 'View proposals',
      actionLink: '/freelancer/proposals',
      type: 'info',
    };

    return {
      title: `${openProjectsCount} open projects available`,
      description: 'Browse listings and submit a competitive proposal.',
      actionText: 'Find work',
      actionLink: '/freelancer/projects',
      type: 'info',
    };
  };

  const nextAction = getTopNextAction();
  const recentProposals = proposals.slice(0, 6);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-6 border-b border-slate-200">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900 tracking-tight">Active Projects</h1>
          <p className="text-sm text-slate-500 mt-0.5">Welcome back, {user?.name}</p>
        </div>
        <Link to="/freelancer/projects">
          <Button variant="primary" size="sm">
            <Search className="w-4 h-4" />
            Find work ({openProjectsCount})
          </Button>
        </Link>
      </div>

      <Alert type="error" message={error} />

      {/* Next action */}
      <NextActionBanner {...nextAction} />

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4">
        {[
          { label: 'Total proposals', value: metrics.total },
          { label: 'Pending review', value: metrics.pending },
          { label: 'Accepted', value: metrics.accepted },
        ].map(({ label, value }) => (
          <div key={label} className="border border-slate-200 rounded-lg px-4 py-3">
            <p className="text-xs font-medium text-slate-400">{label}</p>
            <p className="text-2xl font-semibold text-slate-900 mt-0.5">{value}</p>
          </div>
        ))}
      </div>

      {/* Proposals list */}
      <div className="space-y-4">
        <div className="flex items-center justify-between border-b border-slate-200 pb-3">
          <h2 className="text-sm font-semibold text-slate-900">Recent proposals</h2>
          <Link to="/freelancer/proposals" className="text-xs font-medium text-indigo-600 hover:text-indigo-700 flex items-center gap-1">
            View all
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {loading ? (
          <LoadingSpinner className="py-12" />
        ) : proposals.length === 0 ? (
          <div className="py-16 text-center space-y-4">
            <div className="w-12 h-12 rounded-lg border border-slate-200 flex items-center justify-center mx-auto text-slate-400">
              <Briefcase className="w-5 h-5" />
            </div>
            <div>
              <p className="text-sm font-medium text-slate-700">No proposals submitted yet</p>
              <p className="text-xs text-slate-400 mt-1">Browse open projects and submit your first bid.</p>
            </div>
            <Link to="/freelancer/projects">
              <Button variant="primary" size="sm">
                <Search className="w-4 h-4" />
                Browse projects
              </Button>
            </Link>
          </div>
        ) : (
          <div className="divide-y divide-slate-200">
            {recentProposals.map((proposal) => (
              <div key={proposal.id} className="py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <ProposalStatusBadge status={proposal.status} />
                    <span className="text-xs text-slate-400">
                      {new Date(proposal.created_at).toLocaleDateString()}
                    </span>
                  </div>
                  <p className="text-sm font-semibold text-slate-900 truncate">
                    {proposal.project?.title || `Project #${proposal.project_id}`}
                  </p>
                  <div className="flex items-center gap-4 text-xs text-slate-500">
                    <span className="flex items-center gap-1">
                      <DollarSign className="w-3.5 h-3.5" />
                      Bid: ${proposal.bid_amount}
                    </span>
                    <span className="flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" />
                      {proposal.estimated_days} days
                    </span>
                  </div>
                </div>

                <div className="shrink-0">
                  {proposal.status === 'ACCEPTED' ? (
                    <Link to={`/freelancer/projects/${proposal.project_id}/workspace`}>
                      <Button variant="primary" size="sm">
                        Open workspace
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Button>
                    </Link>
                  ) : (
                    <Link to="/freelancer/proposals">
                      <Button variant="outline" size="sm">View details</Button>
                    </Link>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
