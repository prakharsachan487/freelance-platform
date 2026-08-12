import { useState, useEffect } from 'react';
import { apiFetch } from '../../services/api';
import { RatingStars } from '../../components/ui/RatingStars';
import { Alert } from '../../components/ui/Alert';
import { LoadingSpinner } from '../../components/ui/LoadingSpinner';
import { Avatar } from '../../components/ui/Avatar';
import { Star } from 'lucide-react';

export const MyReviews = () => {
  const [given, setGiven] = useState([]);
  const [received, setReceived] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState('RECEIVED');

  const fetchMyReviews = async () => {
    setLoading(true);
    setError('');
    const res = await apiFetch('/reviews/my');
    setLoading(false);
    if (!res.ok) { setError(res.error); return; }
    setGiven(res.data.given || []);
    setReceived(res.data.received || []);
  };

  useEffect(() => { fetchMyReviews(); }, []);

  const currentReviews = activeTab === 'RECEIVED' ? received : given;

  // Average rating for received
  const avgRating = received.length > 0
    ? (received.reduce((sum, r) => sum + r.rating, 0) / received.length).toFixed(1)
    : null;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Header */}
      <div className="pb-6 border-b border-slate-200 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900 tracking-tight">Reviews</h1>
          <p className="text-sm text-slate-500 mt-0.5">Feedback from your project collaborators</p>
        </div>
        {avgRating && (
          <div className="flex items-center gap-3">
            <RatingStars rating={parseFloat(avgRating)} size="md" />
            <div className="text-right">
              <p className="text-2xl font-semibold text-slate-900">{avgRating}</p>
              <p className="text-xs text-slate-400">{received.length} review{received.length !== 1 ? 's' : ''}</p>
            </div>
          </div>
        )}
      </div>

      <Alert type="error" message={error} />

      {/* Tabs */}
      <div className="flex items-center gap-1 border-b border-slate-200">
        <button
          onClick={() => setActiveTab('RECEIVED')}
          className={`pb-3 px-3 text-sm font-medium border-b-2 transition-colors ${
            activeTab === 'RECEIVED'
              ? 'border-indigo-600 text-indigo-600'
              : 'border-transparent text-slate-500 hover:text-slate-700'
          }`}
        >
          Received ({received.length})
        </button>
        <button
          onClick={() => setActiveTab('GIVEN')}
          className={`pb-3 px-3 text-sm font-medium border-b-2 transition-colors ${
            activeTab === 'GIVEN'
              ? 'border-indigo-600 text-indigo-600'
              : 'border-transparent text-slate-500 hover:text-slate-700'
          }`}
        >
          Given ({given.length})
        </button>
      </div>

      {loading ? (
        <LoadingSpinner className="py-12" />
      ) : currentReviews.length === 0 ? (
        <div className="py-16 text-center space-y-3">
          <div className="w-12 h-12 border border-slate-200 rounded-lg flex items-center justify-center mx-auto text-slate-400">
            <Star className="w-5 h-5" />
          </div>
          <p className="text-sm font-medium text-slate-700">No reviews yet</p>
          <p className="text-xs text-slate-400 max-w-xs mx-auto">
            {activeTab === 'RECEIVED'
              ? 'Complete projects to receive ratings and feedback from collaborators.'
              : 'You have not submitted any reviews yet.'}
          </p>
        </div>
      ) : (
        <div className="divide-y divide-slate-200">
          {currentReviews.map((rev) => {
            const participant = activeTab === 'RECEIVED' ? rev.reviewer : rev.reviewee;
            return (
              <div key={rev.id} className="py-5 space-y-3">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <Avatar name={participant?.name} size="sm" />
                    <div>
                      <p className="text-sm font-medium text-slate-900">
                        {activeTab === 'RECEIVED' ? 'From' : 'To'}: {participant?.name || 'User'}
                      </p>
                      <p className="text-xs text-slate-400">{participant?.role}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <RatingStars rating={rev.rating} size="sm" />
                    <span className="text-sm font-semibold text-slate-900">{rev.rating}/5</span>
                  </div>
                </div>

                {rev.project && (
                  <p className="text-xs text-slate-400">
                    Project: <span className="font-medium text-slate-600">{rev.project.title}</span>
                  </p>
                )}

                {rev.comment ? (
                  <blockquote className="text-sm text-slate-600 leading-relaxed border-l-2 border-slate-200 pl-3">
                    &ldquo;{rev.comment}&rdquo;
                  </blockquote>
                ) : (
                  <p className="text-xs text-slate-400 italic">No written comment.</p>
                )}

                <p className="text-xs text-slate-400">{new Date(rev.created_at).toLocaleDateString()}</p>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
