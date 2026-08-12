import { useState } from 'react';
import { apiFetch } from '../../services/api';
import { RatingStars } from '../ui/RatingStars';
import { Button } from '../ui/Button';
import { Alert } from '../ui/Alert';

export const SubmitReviewModal = ({
  isOpen,
  projectId,
  projectTitle,
  onClose,
  onSuccess,
}) => {
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!rating || rating < 1 || rating > 5) {
      setError('Please select a star rating from 1 to 5');
      return;
    }

    setLoading(true);

    const res = await apiFetch(`/projects/${projectId}/reviews`, {
      method: 'POST',
      body: {
        rating,
        comment: comment.trim() || null,
      },
    });

    setLoading(false);

    if (!res.ok) {
      setError(res.error);
      return;
    }

    onSuccess(res.data.review);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-xl shadow-xl max-w-lg w-full border border-slate-200 overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Leave Project Review</h2>
            <p className="text-xs text-slate-500 truncate max-w-xs">{projectTitle}</p>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 font-bold text-lg leading-none"
          >
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          <Alert type="error" message={error} />

          {/* Rating Stars Input */}
          <div className="text-center space-y-2 bg-slate-50 p-4 rounded-xl border border-slate-200/80">
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider">
              Your Rating (1 to 5 Stars)
            </label>
            <div className="flex justify-center">
              <RatingStars
                rating={rating}
                interactive={true}
                onChange={(newRating) => setRating(newRating)}
                size="lg"
              />
            </div>
            <span className="text-xs font-bold text-slate-600">
              {rating === 1 && '⭐ Poor (1 Star)'}
              {rating === 2 && '⭐⭐ Fair (2 Stars)'}
              {rating === 3 && '⭐⭐⭐ Good (3 Stars)'}
              {rating === 4 && '⭐⭐⭐⭐ Very Good (4 Stars)'}
              {rating === 5 && '⭐⭐⭐⭐⭐ Outstanding (5 Stars)'}
            </span>
          </div>

          {/* Comment Area */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
              Review Comment (Optional)
            </label>
            <textarea
              rows={4}
              className="w-full rounded-lg border border-slate-300 bg-white text-slate-900 text-sm p-3 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              placeholder="Describe your experience collaborating on this project..."
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              maxLength={2000}
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
            <Button variant="outline" size="sm" onClick={onClose} disabled={loading}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" size="sm" isLoading={loading}>
              Submit Review
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};
