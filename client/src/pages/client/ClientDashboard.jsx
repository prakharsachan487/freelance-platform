import { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { apiFetch } from '../../services/api';
import { Button } from '../../components/ui/Button';
import { Alert } from '../../components/ui/Alert';
import { LoadingSpinner } from '../../components/ui/LoadingSpinner';
import { ProjectStatusBadge } from '../../components/ui/ProjectStatusBadge';
import { NextActionBanner } from '../../components/ui/NextActionBanner';
import { CreateProjectModal } from '../../components/client/CreateProjectModal';
import { EditProjectModal } from '../../components/client/EditProjectModal';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { Plus, DollarSign, Calendar, FileText, User as UserIcon, ArrowRight, Folder } from 'lucide-react';

const tabs = ['All', 'Open', 'In Progress', 'Completed', 'Cancelled'];
const tabValues = ['ALL', 'OPEN', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED'];

export const ClientDashboard = () => {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState('ALL');

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editingProject, setEditingProject] = useState(null);
  const [cancellingProject, setCancellingProject] = useState(null);
  const [cancellingLoading, setCancellingLoading] = useState(false);

  useEffect(() => {
    if (searchParams.get('action') === 'new') {
      setIsCreateOpen(true);
      setSearchParams({});
    }
  }, [searchParams, setSearchParams]);

  const fetchMyProjects = async () => {
    setLoading(true);
    setError('');
    const res = await apiFetch('/projects/my');
    setLoading(false);
    if (!res.ok) { setError(res.error); return; }
    setProjects(res.data.projects || []);
  };

  useEffect(() => { fetchMyProjects(); }, []);

  const metrics = {
    total: projects.length,
    open: projects.filter((p) => p.status === 'OPEN').length,
    inProgress: projects.filter((p) => p.status === 'IN_PROGRESS').length,
    completed: projects.filter((p) => p.status === 'COMPLETED').length,
    proposalsToReview: projects.reduce((acc, p) => p.status === 'OPEN' ? acc + (p._count?.proposals || 0) : acc, 0),
  };

  const getTopNextAction = () => {
    const withProposals = projects.find((p) => p.status === 'OPEN' && p._count?.proposals > 0);
    if (withProposals) return {
      title: `${withProposals._count.proposals} proposal(s) awaiting your review`,
      description: `"${withProposals.title}" has new bids to evaluate.`,
      actionText: 'Review proposals',
      actionLink: `/client/projects/${withProposals.id}`,
      type: 'info',
    };

    const active = projects.find((p) => p.status === 'IN_PROGRESS');
    if (active) return {
      title: `Active: ${active.title}`,
      description: `${active.project_assignment?.freelancer?.name || 'Freelancer'} is working. Check progress or deliverables.`,
      actionText: 'Open workspace',
      actionLink: `/client/projects/${active.id}/workspace`,
      type: 'warning',
    };

    const done = projects.find((p) => p.status === 'COMPLETED');
    if (done) return {
      title: 'Project completed — leave a review',
      description: `Share feedback for "${done.title}".`,
      actionText: 'Leave review',
      actionLink: '/client/reviews',
      type: 'success',
    };

    return {
      title: 'Post your first project',
      description: 'Describe your project and start receiving proposals from freelancers.',
      actionText: 'Post a project',
      onActionClick: () => setIsCreateOpen(true),
      type: 'info',
    };
  };

  const nextAction = getTopNextAction();
  const filteredProjects = activeTab === 'ALL' ? projects : projects.filter((p) => p.status === activeTab);

  const handleProjectCreated = (p) => setProjects((prev) => [p, ...prev]);
  const handleProjectUpdated = (p) => setProjects((prev) => prev.map((x) => x.id === p.id ? { ...x, ...p } : x));
  const handleConfirmCancel = async () => {
    if (!cancellingProject) return;
    setCancellingLoading(true);
    const res = await apiFetch(`/projects/${cancellingProject.id}`, { method: 'DELETE' });
    setCancellingLoading(false);
    if (res.ok) { handleProjectUpdated(res.data.project); setCancellingProject(null); }
    else { setError(res.error); setCancellingProject(null); }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Page header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-6 border-b border-slate-200">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900 tracking-tight">My Projects</h1>
          <p className="text-sm text-slate-500 mt-0.5">Welcome back, {user?.name}</p>
        </div>
        <Button variant="primary" size="sm" onClick={() => setIsCreateOpen(true)}>
          <Plus className="w-4 h-4" />
          Post a project
        </Button>
      </div>

      <Alert type="error" message={error} />

      {/* Next Action */}
      <NextActionBanner {...nextAction} />

      {/* Stats row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { label: 'Total', value: metrics.total },
          { label: 'Open', value: metrics.open },
          { label: 'In Progress', value: metrics.inProgress },
          { label: 'Completed', value: projects.filter((p) => p.status === 'COMPLETED').length },
        ].map(({ label, value }) => (
          <div key={label} className="border border-slate-200 rounded-lg px-4 py-3">
            <p className="text-xs font-medium text-slate-400">{label}</p>
            <p className="text-2xl font-semibold text-slate-900 mt-0.5">{value}</p>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div className="space-y-4">
        <div className="flex items-center gap-1 overflow-x-auto border-b border-slate-200">
          {tabs.map((tab, i) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tabValues[i])}
              className={`pb-3 px-3 text-sm font-medium border-b-2 transition-colors whitespace-nowrap ${
                activeTab === tabValues[i]
                  ? 'border-indigo-600 text-indigo-600'
                  : 'border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        {loading ? (
          <LoadingSpinner className="py-12" />
        ) : filteredProjects.length === 0 ? (
          <div className="py-16 text-center space-y-4">
            <div className="w-12 h-12 rounded-lg border border-slate-200 flex items-center justify-center mx-auto text-slate-400">
              <Folder className="w-5 h-5" />
            </div>
            <div>
              <p className="text-sm font-medium text-slate-700">No projects yet</p>
              <p className="text-xs text-slate-400 mt-1">
                {activeTab === 'ALL' ? 'Post your first project to get started.' : `No ${activeTab.replace('_', ' ').toLowerCase()} projects.`}
              </p>
            </div>
            {activeTab === 'ALL' && (
              <Button variant="primary" size="sm" onClick={() => setIsCreateOpen(true)}>
                <Plus className="w-4 h-4" />
                Post a project
              </Button>
            )}
          </div>
        ) : (
          <div className="divide-y divide-slate-200">
            {filteredProjects.map((project) => (
              <div key={project.id} className="py-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div className="space-y-2 flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <ProjectStatusBadge status={project.status} />
                    <span className="text-xs text-slate-400">
                      Posted {new Date(project.created_at).toLocaleDateString()}
                    </span>
                  </div>
                  <div>
                    <Link
                      to={`/client/projects/${project.id}`}
                      className="text-base font-semibold text-slate-900 hover:text-indigo-600 transition-colors"
                    >
                      {project.title}
                    </Link>
                    <p className="text-sm text-slate-500 mt-0.5 line-clamp-1">{project.description}</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500">
                    <span className="flex items-center gap-1">
                      <DollarSign className="w-3.5 h-3.5" />
                      ${project.budget} USD
                    </span>
                    {project.deadline && (
                      <span className="flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5" />
                        {new Date(project.deadline).toLocaleDateString()}
                      </span>
                    )}
                    {project._count?.proposals > 0 && (
                      <span className="flex items-center gap-1 font-medium text-indigo-600">
                        <FileText className="w-3.5 h-3.5" />
                        {project._count.proposals} proposal{project._count.proposals !== 1 ? 's' : ''}
                      </span>
                    )}
                    {project.project_assignment?.freelancer && (
                      <span className="flex items-center gap-1">
                        <UserIcon className="w-3.5 h-3.5" />
                        {project.project_assignment.freelancer.name}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {project.status === 'IN_PROGRESS' || project.status === 'COMPLETED' ? (
                    <Link to={`/client/projects/${project.id}/workspace`}>
                      <Button variant="primary" size="sm">
                        Workspace
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Button>
                    </Link>
                  ) : (
                    <Link to={`/client/projects/${project.id}`}>
                      <Button variant="outline" size="sm">
                        View
                      </Button>
                    </Link>
                  )}
                  {project.status === 'OPEN' && (
                    <>
                      <Button variant="secondary" size="sm" onClick={() => setEditingProject(project)}>Edit</Button>
                      <Button variant="ghost" size="sm" onClick={() => setCancellingProject(project)} className="text-rose-600 hover:text-rose-700 hover:bg-rose-50">Cancel</Button>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <CreateProjectModal isOpen={isCreateOpen} onClose={() => setIsCreateOpen(false)} onSuccess={handleProjectCreated} />
      <EditProjectModal isOpen={!!editingProject} project={editingProject} onClose={() => setEditingProject(null)} onSuccess={handleProjectUpdated} />
      <ConfirmDialog
        isOpen={!!cancellingProject}
        title="Cancel project"
        message={`Are you sure you want to cancel "${cancellingProject?.title}"?`}
        confirmText="Cancel project"
        confirmVariant="danger"
        isLoading={cancellingLoading}
        onConfirm={handleConfirmCancel}
        onCancel={() => setCancellingProject(null)}
      />
    </div>
  );
};
