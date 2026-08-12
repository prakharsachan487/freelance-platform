import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { apiFetch } from '../../services/api';
import { Button } from '../../components/ui/Button';
import { Alert } from '../../components/ui/Alert';
import { LoadingSpinner } from '../../components/ui/LoadingSpinner';
import { ProjectStatusBadge } from '../../components/ui/ProjectStatusBadge';
import { DollarSign, User, Briefcase, Archive } from 'lucide-react';

export const ProjectHistory = () => {
  const { user } = useAuth();
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchHistory = async () => {
    setLoading(true);
    setError('');
    const res = await apiFetch('/projects/history');
    setLoading(false);
    if (!res.ok) { setError(res.error); return; }
    setProjects(res.data.projects || []);
  };

  useEffect(() => { fetchHistory(); }, []);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="pb-6 border-b border-slate-200">
        <h1 className="text-2xl font-semibold text-slate-900 tracking-tight">Project History</h1>
        <p className="text-sm text-slate-500 mt-0.5">Archived record of completed and cancelled projects</p>
      </div>

      <Alert type="error" message={error} />

      {loading ? (
        <LoadingSpinner className="py-12" />
      ) : projects.length === 0 ? (
        <div className="py-16 text-center space-y-3">
          <div className="w-12 h-12 border border-slate-200 rounded-lg flex items-center justify-center mx-auto text-slate-400">
            <Archive className="w-5 h-5" />
          </div>
          <p className="text-sm font-medium text-slate-700">No history yet</p>
          <p className="text-xs text-slate-400">Completed and cancelled projects will appear here.</p>
        </div>
      ) : (
        <div className="divide-y divide-slate-200">
          {projects.map((project) => (
            <div key={project.id} className="py-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div className="space-y-2 flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <ProjectStatusBadge status={project.status} />
                  <span className="text-xs text-slate-400">
                    {new Date(project.updated_at).toLocaleDateString()}
                  </span>
                </div>
                <p className="text-base font-semibold text-slate-900 truncate">{project.title}</p>
                <p className="text-sm text-slate-500 line-clamp-1">{project.description}</p>
                <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500">
                  <span className="flex items-center gap-1">
                    <DollarSign className="w-3.5 h-3.5" />
                    ${project.budget} USD
                  </span>
                  {user?.role === 'CLIENT' && project.project_assignment?.freelancer && (
                    <span className="flex items-center gap-1">
                      <User className="w-3.5 h-3.5" />
                      {project.project_assignment.freelancer.name}
                    </span>
                  )}
                  {user?.role === 'FREELANCER' && project.client && (
                    <span className="flex items-center gap-1">
                      <Briefcase className="w-3.5 h-3.5" />
                      {project.client.name}
                    </span>
                  )}
                </div>
              </div>

              <div className="shrink-0">
                <Link
                  to={user?.role === 'CLIENT' ? `/client/projects/${project.id}` : `/freelancer/projects/${project.id}`}
                >
                  <Button variant="outline" size="sm">View record</Button>
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
