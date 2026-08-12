import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { apiFetch } from '../../services/api';
import { Button } from '../../components/ui/Button';
import { Alert } from '../../components/ui/Alert';
import { LoadingSpinner } from '../../components/ui/LoadingSpinner';
import { ProjectStatusBadge } from '../../components/ui/ProjectStatusBadge';
import { Avatar } from '../../components/ui/Avatar';
import { EditProjectModal } from '../../components/client/EditProjectModal';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { ProposalCard } from '../../components/client/ProposalCard';
import { ArrowLeft, ArrowRight, DollarSign, Calendar, FileText, CheckCircle2 } from 'lucide-react';

export const ClientProjectDetails = () => {
  const { id } = useParams();
  const { user } = useAuth();

  const [project, setProject] = useState(null);
  const [proposals, setProposals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [proposalsLoading, setProposalsLoading] = useState(false);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [activeTab, setActiveTab] = useState('ALL');

  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isCancelOpen, setIsCancelOpen] = useState(false);
  const [cancelLoading, setCancelLoading] = useState(false);
  const [acceptingProposal, setAcceptingProposal] = useState(null);
  const [acceptLoading, setAcceptLoading] = useState(false);

  const fetchProjectDetails = async () => {
    setLoading(true);
    setError('');
    const res = await apiFetch(`/projects/${id}`);
    setLoading(false);
    if (!res.ok) { setError(res.error); return; }
    setProject(res.data.project);
    if (res.data.project?.client_id === user?.id) fetchProposals();
  };

  const fetchProposals = async () => {
    setProposalsLoading(true);
    const res = await apiFetch(`/projects/${id}/proposals`);
    setProposalsLoading(false);
    if (res.ok) setProposals(res.data.proposals || []);
  };

  useEffect(() => { fetchProjectDetails(); }, [id, user?.id]);

  const handleConfirmCancel = async () => {
    setCancelLoading(true);
    const res = await apiFetch(`/projects/${id}`, { method: 'DELETE' });
    setCancelLoading(false);
    if (res.ok) { setProject(res.data.project); setIsCancelOpen(false); }
    else { setError(res.error); setIsCancelOpen(false); }
  };

  const handleConfirmAcceptProposal = async () => {
    if (!acceptingProposal) return;
    setAcceptLoading(true);
    const res = await apiFetch(`/projects/${id}/assign`, {
      method: 'POST',
      body: { proposalId: acceptingProposal.id },
    });
    setAcceptLoading(false);
    if (res.ok) {
      setProject(res.data.project);
      setSuccessMessage(`${acceptingProposal.freelancer?.name || 'Freelancer'} assigned successfully.`);
      setAcceptingProposal(null);
      fetchProposals();
      setTimeout(() => setSuccessMessage(''), 6000);
    } else {
      setError(res.error);
      setAcceptingProposal(null);
    }
  };

  if (loading) return (
    <div className="min-h-[60vh] flex items-center justify-center">
      <LoadingSpinner size="lg" />
    </div>
  );

  if (error || !project) return (
    <div className="max-w-4xl mx-auto px-4 py-12 space-y-4">
      <Alert type="error" message={error || 'Project not found'} />
      <Link to="/client/dashboard">
        <Button variant="outline" size="sm"><ArrowLeft className="w-4 h-4" />Back</Button>
      </Link>
    </div>
  );

  const isOwner = project.client_id === user?.id;
  const filteredProposals = activeTab === 'ALL' ? proposals : proposals.filter((p) => p.status === activeTab);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Back + actions row */}
      <div className="flex items-center justify-between gap-4">
        <Link to="/client/dashboard" className="flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-900 transition-colors">
          <ArrowLeft className="w-4 h-4" />
          My projects
        </Link>
        <div className="flex items-center gap-2">
          {(project.status === 'IN_PROGRESS' || project.status === 'COMPLETED') && (
            <Link to={`/client/projects/${project.id}/workspace`}>
              <Button variant="primary" size="sm">
                Open workspace
                <ArrowRight className="w-4 h-4" />
              </Button>
            </Link>
          )}
          {isOwner && project.status === 'OPEN' && (
            <>
              <Button variant="secondary" size="sm" onClick={() => setIsEditOpen(true)}>Edit</Button>
              <Button variant="ghost" size="sm" className="text-rose-600 hover:bg-rose-50" onClick={() => setIsCancelOpen(true)}>Cancel</Button>
            </>
          )}
        </div>
      </div>

      <Alert type="success" message={successMessage} />
      <Alert type="error" message={error} />

      {/* Project header */}
      <div className="pb-6 border-b border-slate-200 space-y-3">
        <div className="flex items-center gap-2 flex-wrap">
          <ProjectStatusBadge status={project.status} />
          <span className="text-xs text-slate-400">
            Posted {new Date(project.created_at).toLocaleDateString()}
          </span>
        </div>
        <h1 className="text-2xl font-semibold text-slate-900 tracking-tight">{project.title}</h1>
        <div className="flex flex-wrap items-center gap-5 text-sm text-slate-600">
          <span className="flex items-center gap-1.5">
            <DollarSign className="w-4 h-4 text-slate-400" />
            <span className="font-semibold text-slate-900">${project.budget} USD</span>
          </span>
          <span className="flex items-center gap-1.5">
            <Calendar className="w-4 h-4 text-slate-400" />
            {project.deadline ? new Date(project.deadline).toLocaleDateString() : 'No deadline'}
          </span>
          <span className="flex items-center gap-1.5">
            <FileText className="w-4 h-4 text-slate-400" />
            {proposals.length} proposal{proposals.length !== 1 ? 's' : ''}
          </span>
        </div>
      </div>

      {/* Two-column content */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Description */}
        <div className="lg:col-span-2 space-y-6">
          <div>
            <h2 className="text-sm font-semibold text-slate-900 mb-3">Project description</h2>
            <p className="text-sm text-slate-600 leading-relaxed whitespace-pre-line">{project.description}</p>
          </div>

          {/* Assigned freelancer */}
          {project.project_assignment?.freelancer && (
            <div className="border border-emerald-200 bg-emerald-50/50 rounded-lg p-4 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <Avatar name={project.project_assignment.freelancer.name} size="sm" />
                <div>
                  <div className="flex items-center gap-1.5 mb-0.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                    <span className="text-xs font-medium text-emerald-700">Assigned freelancer</span>
                  </div>
                  <p className="text-sm font-semibold text-slate-900">{project.project_assignment.freelancer.name}</p>
                  <p className="text-xs text-slate-400">{project.project_assignment.freelancer.email}</p>
                </div>
              </div>
              <Link to={`/client/projects/${project.id}/workspace`}>
                <Button variant="primary" size="sm">Workspace</Button>
              </Link>
            </div>
          )}
        </div>

        {/* Sidebar */}
        <div className="space-y-4">
          <div className="border border-slate-200 rounded-lg p-4 space-y-3">
            <h3 className="text-xs font-medium text-slate-500 uppercase tracking-wide">Project details</h3>
            <dl className="space-y-2 text-sm">
              <div className="flex justify-between">
                <dt className="text-slate-400">Budget</dt>
                <dd className="font-semibold text-slate-900">${project.budget} USD</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-400">Deadline</dt>
                <dd className="font-medium text-slate-700">
                  {project.deadline ? new Date(project.deadline).toLocaleDateString() : 'Flexible'}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-400">Status</dt>
                <dd><ProjectStatusBadge status={project.status} /></dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-400">Proposals</dt>
                <dd className="font-medium text-slate-700">{proposals.length}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-400">Posted</dt>
                <dd className="text-slate-500">{new Date(project.created_at).toLocaleDateString()}</dd>
              </div>
            </dl>
          </div>
        </div>
      </div>

      {/* Proposals section */}
      {isOwner && (
        <div className="space-y-5 pt-4 border-t border-slate-200">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-slate-900">Proposals</h2>
              <p className="text-xs text-slate-400 mt-0.5">Compare bids and accept the best fit</p>
            </div>
            <div className="flex items-center gap-1 border-b border-transparent">
              {['ALL', 'PENDING', 'ACCEPTED', 'REJECTED'].map((tab) => (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab)}
                  className={`pb-1 px-3 text-xs font-medium border-b-2 transition-colors ${
                    activeTab === tab
                      ? 'border-indigo-600 text-indigo-600'
                      : 'border-transparent text-slate-500 hover:text-slate-700'
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>
          </div>

          {proposalsLoading ? (
            <LoadingSpinner className="py-8" />
          ) : filteredProposals.length === 0 ? (
            <div className="py-12 text-center">
              <div className="w-12 h-12 border border-slate-200 rounded-lg flex items-center justify-center mx-auto text-slate-400 mb-3">
                <FileText className="w-5 h-5" />
              </div>
              <p className="text-sm font-medium text-slate-700">No proposals yet</p>
              <p className="text-xs text-slate-400 mt-1">
                {activeTab === 'ALL'
                  ? 'No freelancers have submitted proposals yet.'
                  : `No ${activeTab.toLowerCase()} proposals.`}
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-200">
              {filteredProposals.map((proposal) => (
                <ProposalCard
                  key={proposal.id}
                  proposal={proposal}
                  isProjectOpen={project.status === 'OPEN'}
                  onAccept={(selected) => setAcceptingProposal(selected)}
                />
              ))}
            </div>
          )}
        </div>
      )}

      <EditProjectModal
        isOpen={isEditOpen}
        project={project}
        onClose={() => setIsEditOpen(false)}
        onSuccess={(updated) => setProject((prev) => ({ ...prev, ...updated }))}
      />
      <ConfirmDialog
        isOpen={isCancelOpen}
        title="Cancel project"
        message={`Are you sure you want to cancel "${project.title}"?`}
        confirmText="Cancel project"
        confirmVariant="danger"
        isLoading={cancelLoading}
        onConfirm={handleConfirmCancel}
        onCancel={() => setIsCancelOpen(false)}
      />
      <ConfirmDialog
        isOpen={!!acceptingProposal}
        title="Accept proposal"
        message={`Accept the proposal from "${acceptingProposal?.freelancer?.name}" for $${acceptingProposal?.bid_amount}? Other pending proposals will be rejected.`}
        confirmText="Accept & assign"
        confirmVariant="primary"
        isLoading={acceptLoading}
        onConfirm={handleConfirmAcceptProposal}
        onCancel={() => setAcceptingProposal(null)}
      />
    </div>
  );
};
