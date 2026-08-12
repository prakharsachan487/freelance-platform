import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { apiFetch } from '../../services/api';
import { Button } from '../../components/ui/Button';
import { Alert } from '../../components/ui/Alert';
import { LoadingSpinner } from '../../components/ui/LoadingSpinner';
import { ProjectStatusBadge } from '../../components/ui/ProjectStatusBadge';
import { Avatar } from '../../components/ui/Avatar';
import { SubmitProposalModal } from '../../components/freelancer/SubmitProposalModal';
import { ArrowLeft, ArrowRight, DollarSign, Calendar, User, Send } from 'lucide-react';

export const FreelancerProjectDetails = () => {
  const { id } = useParams();

  const [project, setProject] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [isSubmitOpen, setIsSubmitOpen] = useState(false);

  const fetchProjectDetails = async () => {
    setLoading(true);
    setError('');
    const res = await apiFetch(`/projects/${id}`);
    setLoading(false);
    if (!res.ok) { setError(res.error); return; }
    setProject(res.data.project);
  };

  useEffect(() => { fetchProjectDetails(); }, [id]);

  const handleProposalSuccess = () => {
    setSuccessMessage('Proposal submitted successfully.');
    setTimeout(() => setSuccessMessage(''), 5000);
  };

  if (loading) return (
    <div className="min-h-[60vh] flex items-center justify-center">
      <LoadingSpinner size="lg" />
    </div>
  );

  if (error || !project) return (
    <div className="max-w-4xl mx-auto px-4 py-12 space-y-4">
      <Alert type="error" message={error || 'Project not found'} />
      <Link to="/freelancer/projects">
        <Button variant="outline" size="sm"><ArrowLeft className="w-4 h-4" />Back to listings</Button>
      </Link>
    </div>
  );

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Back + actions */}
      <div className="flex items-center justify-between gap-4">
        <Link to="/freelancer/projects" className="flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-900 transition-colors">
          <ArrowLeft className="w-4 h-4" />
          Find work
        </Link>
        <div className="flex items-center gap-2">
          {(project.status === 'IN_PROGRESS' || project.status === 'COMPLETED') && (
            <Link to={`/freelancer/projects/${project.id}/workspace`}>
              <Button variant="primary" size="sm">
                Workspace
                <ArrowRight className="w-4 h-4" />
              </Button>
            </Link>
          )}
          {project.status === 'OPEN' && (
            <Button variant="primary" size="sm" onClick={() => setIsSubmitOpen(true)}>
              <Send className="w-4 h-4" />
              Submit proposal
            </Button>
          )}
        </div>
      </div>

      <Alert type="success" message={successMessage} />
      <Alert type="error" message={error} />

      {/* Header */}
      <div className="pb-6 border-b border-slate-200 space-y-3">
        <div className="flex items-center gap-2">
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
          {project.deadline && (
            <span className="flex items-center gap-1.5">
              <Calendar className="w-4 h-4 text-slate-400" />
              Deadline {new Date(project.deadline).toLocaleDateString()}
            </span>
          )}
          <span className="flex items-center gap-1.5">
            <User className="w-4 h-4 text-slate-400" />
            {project.client?.name || 'Verified client'}
          </span>
        </div>
      </div>

      {/* Two-column layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-5">
          <div>
            <h2 className="text-sm font-semibold text-slate-900 mb-3">Project description</h2>
            <p className="text-sm text-slate-600 leading-relaxed whitespace-pre-line">{project.description}</p>
          </div>

          {project.status === 'OPEN' && (
            <div className="pt-2">
              <Button variant="primary" size="md" onClick={() => setIsSubmitOpen(true)}>
                <Send className="w-4 h-4" />
                Submit your proposal
              </Button>
            </div>
          )}
        </div>

        {/* Sidebar */}
        <div className="space-y-4">
          {project.client && (
            <div className="border border-slate-200 rounded-lg p-4 space-y-3">
              <h3 className="text-xs font-medium text-slate-500 uppercase tracking-wide">Client</h3>
              <div className="flex items-center gap-3">
                <Avatar name={project.client.name} size="sm" />
                <div>
                  <p className="text-sm font-medium text-slate-900">{project.client.name}</p>
                  <p className="text-xs text-slate-400">Verified client</p>
                </div>
              </div>
            </div>
          )}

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
                <dt className="text-slate-400">Posted</dt>
                <dd className="text-slate-500">{new Date(project.created_at).toLocaleDateString()}</dd>
              </div>
            </dl>
          </div>
        </div>
      </div>

      <SubmitProposalModal
        isOpen={isSubmitOpen}
        project={project}
        onClose={() => setIsSubmitOpen(false)}
        onSuccess={handleProposalSuccess}
      />
    </div>
  );
};
