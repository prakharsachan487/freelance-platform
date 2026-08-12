import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { apiFetch } from '../../services/api';
import { Input } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';
import { Alert } from '../../components/ui/Alert';
import { LoadingSpinner } from '../../components/ui/LoadingSpinner';
import { ProjectStatusBadge } from '../../components/ui/ProjectStatusBadge';
import { SubmitProposalModal } from '../../components/freelancer/SubmitProposalModal';
import { Search, DollarSign, Calendar, User, SlidersHorizontal } from 'lucide-react';

const sortOptions = [
  { value: 'newest', label: 'Newest first' },
  { value: 'budget-desc', label: 'Highest budget' },
  { value: 'budget-asc', label: 'Lowest budget' },
  { value: 'deadline', label: 'Earliest deadline' },
];

export const BrowseProjects = () => {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [searchQuery, setSearchQuery] = useState('');
  const [minBudget, setMinBudget] = useState('');
  const [maxBudget, setMaxBudget] = useState('');
  const [sortBy, setSortBy] = useState('newest');
  const [showFilters, setShowFilters] = useState(false);

  const [proposalProject, setProposalProject] = useState(null);
  const [successMessage, setSuccessMessage] = useState('');

  const fetchOpenProjects = async () => {
    setLoading(true);
    setError('');
    const res = await apiFetch('/projects?limit=50');
    setLoading(false);
    if (!res.ok) { setError(res.error); return; }
    setProjects(res.data.projects || []);
  };

  useEffect(() => { fetchOpenProjects(); }, []);

  const filteredProjects = projects
    .filter((p) => {
      const q = searchQuery.toLowerCase().trim();
      const matchSearch = !q || p.title.toLowerCase().includes(q) || p.description.toLowerCase().includes(q);
      const numMin = parseFloat(minBudget);
      const numMax = parseFloat(maxBudget);
      const matchMin = isNaN(numMin) || p.budget >= numMin;
      const matchMax = isNaN(numMax) || p.budget <= numMax;
      return matchSearch && matchMin && matchMax;
    })
    .sort((a, b) => {
      if (sortBy === 'newest') return new Date(b.created_at) - new Date(a.created_at);
      if (sortBy === 'budget-desc') return b.budget - a.budget;
      if (sortBy === 'budget-asc') return a.budget - b.budget;
      if (sortBy === 'deadline') {
        if (!a.deadline) return 1;
        if (!b.deadline) return -1;
        return new Date(a.deadline) - new Date(b.deadline);
      }
      return 0;
    });

  const handleProposalSuccess = () => {
    setSuccessMessage('Proposal submitted successfully.');
    setTimeout(() => setSuccessMessage(''), 5000);
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Header */}
      <div className="pb-6 border-b border-slate-200">
        <h1 className="text-2xl font-semibold text-slate-900 tracking-tight">Find Work</h1>
        <p className="text-sm text-slate-500 mt-0.5">Browse open projects and submit your proposals</p>
      </div>

      <Alert type="error" message={error} />
      <Alert type="success" message={successMessage} />

      {/* Search bar */}
      <div className="flex gap-3">
        <div className="flex-1">
          <Input
            placeholder="Search by keyword..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            leftElement={<Search className="w-4 h-4" />}
          />
        </div>
        <Button
          variant="outline"
          size="md"
          onClick={() => setShowFilters(!showFilters)}
          className={showFilters ? 'border-indigo-300 bg-indigo-50 text-indigo-700' : ''}
        >
          <SlidersHorizontal className="w-4 h-4" />
          Filters
        </Button>
        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value)}
          className="rounded-lg border border-slate-300 bg-white text-sm px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-slate-700"
        >
          {sortOptions.map((o) => (
            <option key={o.value} value={o.value}>{o.label}</option>
          ))}
        </select>
      </div>

      {/* Filters panel */}
      {showFilters && (
        <div className="border border-slate-200 rounded-lg p-4 grid grid-cols-2 gap-4">
          <Input
            label="Min budget ($)"
            type="number"
            placeholder="e.g. 500"
            value={minBudget}
            onChange={(e) => setMinBudget(e.target.value)}
          />
          <Input
            label="Max budget ($)"
            type="number"
            placeholder="e.g. 5000"
            value={maxBudget}
            onChange={(e) => setMaxBudget(e.target.value)}
          />
        </div>
      )}

      {/* Results count */}
      <div className="flex items-center justify-between">
        <p className="text-sm text-slate-500">
          {loading ? 'Loading...' : `${filteredProjects.length} project${filteredProjects.length !== 1 ? 's' : ''} found`}
        </p>
      </div>

      {/* Projects list */}
      {loading ? (
        <LoadingSpinner className="py-16" />
      ) : filteredProjects.length === 0 ? (
        <div className="py-20 text-center space-y-3">
          <div className="w-12 h-12 border border-slate-200 rounded-lg flex items-center justify-center mx-auto text-slate-400">
            <Search className="w-5 h-5" />
          </div>
          <p className="text-sm font-medium text-slate-700">No projects matched</p>
          <p className="text-xs text-slate-400">Try adjusting your search or filters</p>
        </div>
      ) : (
        <div className="divide-y divide-slate-200">
          {filteredProjects.map((project) => (
            <div key={project.id} className="py-6 flex flex-col sm:flex-row sm:items-start gap-4">
              <div className="flex-1 space-y-3 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <ProjectStatusBadge status={project.status} />
                  <span className="text-xs text-slate-400">
                    Posted {new Date(project.created_at).toLocaleDateString()}
                  </span>
                </div>

                <div>
                  <Link
                    to={`/freelancer/projects/${project.id}`}
                    className="text-base font-semibold text-slate-900 hover:text-indigo-600 transition-colors"
                  >
                    {project.title}
                  </Link>
                  <p className="text-sm text-slate-500 mt-1 line-clamp-2 leading-relaxed">
                    {project.description}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500">
                  <span className="flex items-center gap-1 font-semibold text-slate-900">
                    <DollarSign className="w-3.5 h-3.5 text-slate-400" />
                    ${project.budget} USD
                  </span>
                  <span className="flex items-center gap-1">
                    <User className="w-3.5 h-3.5" />
                    {project.client?.name || 'Verified client'}
                  </span>
                  {project.deadline && (
                    <span className="flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5" />
                      Deadline {new Date(project.deadline).toLocaleDateString()}
                    </span>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <Link to={`/freelancer/projects/${project.id}`}>
                  <Button variant="outline" size="sm">View</Button>
                </Link>
                <Button variant="primary" size="sm" onClick={() => setProposalProject(project)}>
                  Submit proposal
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      <SubmitProposalModal
        isOpen={!!proposalProject}
        project={proposalProject}
        onClose={() => setProposalProject(null)}
        onSuccess={handleProposalSuccess}
      />
    </div>
  );
};
