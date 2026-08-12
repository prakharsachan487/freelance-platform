import { useState, useEffect } from 'react';
import { apiFetch } from '../../services/api';
import { Input } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';
import { Alert } from '../../components/ui/Alert';
import { LoadingSpinner } from '../../components/ui/LoadingSpinner';
import { RatingStars } from '../../components/ui/RatingStars';
import { Avatar } from '../../components/ui/Avatar';
import { Search, MapPin, ExternalLink, CheckCircle2, Users } from 'lucide-react';

export const BrowseFreelancers = () => {
  const [freelancers, setFreelancers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [maxRate, setMaxRate] = useState('');

  const fetchFreelancers = async () => {
    setLoading(true);
    setError('');
    let endpoint = '/users/freelancers?';
    if (query.trim()) endpoint += `query=${encodeURIComponent(query.trim())}&`;
    if (maxRate) endpoint += `maxRate=${maxRate}&`;
    const res = await apiFetch(endpoint);
    setLoading(false);
    if (!res.ok) { setError(res.error); return; }
    setFreelancers(res.data.freelancers || []);
  };

  useEffect(() => { fetchFreelancers(); }, [fetchFreelancers]);

  const handleSearchSubmit = (e) => { e.preventDefault(); fetchFreelancers(); };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="pb-6 border-b border-slate-200">
        <h1 className="text-2xl font-semibold text-slate-900 tracking-tight">Find Freelancers</h1>
        <p className="text-sm text-slate-500 mt-0.5">Browse verified talent, hourly rates, portfolios, and reviews</p>
      </div>

      <Alert type="error" message={error} />

      {/* Search bar */}
      <form onSubmit={handleSearchSubmit} className="flex gap-3">
        <div className="flex-1">
          <Input
            placeholder="Search by name, headline, or skill..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            leftElement={<Search className="w-4 h-4" />}
          />
        </div>
        <Input
          type="number"
          placeholder="Max $/hr"
          value={maxRate}
          onChange={(e) => setMaxRate(e.target.value)}
          className="w-32"
        />
        <Button type="submit" variant="primary" size="md">
          <Search className="w-4 h-4" />
          Search
        </Button>
      </form>

      {/* Result count */}
      {!loading && (
        <p className="text-sm text-slate-500">
          {freelancers.length} freelancer{freelancers.length !== 1 ? 's' : ''} found
        </p>
      )}

      {/* Results */}
      {loading ? (
        <LoadingSpinner className="py-12" />
      ) : freelancers.length === 0 ? (
        <div className="py-16 text-center space-y-3">
          <div className="w-12 h-12 border border-slate-200 rounded-lg flex items-center justify-center mx-auto text-slate-400">
            <Users className="w-5 h-5" />
          </div>
          <p className="text-sm font-medium text-slate-700">No freelancers found</p>
          <p className="text-xs text-slate-400">Try broadening your search or removing the rate filter.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {freelancers.map((freelancer) => (
            <div key={freelancer.id} className="border border-slate-200 rounded-lg p-5 hover:border-slate-300 transition-colors space-y-4">
              <div className="flex items-start gap-3">
                <Avatar name={freelancer.name} size="md" />
                <div className="flex-1 min-w-0 space-y-0.5">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold text-slate-900 truncate">{freelancer.name}</h3>
                    {freelancer.profile?.hourly_rate && (
                      <span className="text-xs font-semibold text-indigo-700 bg-indigo-50 border border-indigo-200 px-2 py-0.5 rounded shrink-0">
                        ${freelancer.profile.hourly_rate}/hr
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-500 truncate">
                    {freelancer.profile?.headline || 'Professional freelancer'}
                  </p>
                  <div className="flex items-center gap-3 text-xs text-slate-500 pt-1">
                    <div className="flex items-center gap-1">
                      <RatingStars rating={Math.round(freelancer.ratingSummary?.average || 0)} size="sm" />
                      <span className="font-medium text-slate-700">
                        {freelancer.ratingSummary?.average > 0 ? freelancer.ratingSummary.average : 'New'}
                      </span>
                      <span className="text-slate-400">({freelancer.ratingSummary?.count || 0})</span>
                    </div>
                    {freelancer.profile?.location && (
                      <span className="flex items-center gap-1">
                        <MapPin className="w-3 h-3" />
                        {freelancer.profile.location}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {freelancer.profile?.bio && (
                <p className="text-xs text-slate-500 leading-relaxed line-clamp-2">
                  {freelancer.profile.bio}
                </p>
              )}

              <div className="flex items-center justify-between pt-3 border-t border-slate-200 text-xs">
                <span className="flex items-center gap-1 text-slate-500">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                  {freelancer.completedProjectsCount || 0} projects completed
                </span>
                {freelancer.profile?.portfolio_url && (
                  <a
                    href={freelancer.profile.portfolio_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-1 text-indigo-600 hover:text-indigo-700 font-medium"
                  >
                    Portfolio
                    <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
