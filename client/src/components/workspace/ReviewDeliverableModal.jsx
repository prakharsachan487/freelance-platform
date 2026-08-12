import { useState } from 'react';
import { apiFetch } from '../../services/api';
import { Button } from '../ui/Button';
import { Alert } from '../ui/Alert';
import { CheckCircle2, RotateCcw, ExternalLink } from 'lucide-react';

export const ReviewDeliverableModal = ({ isOpen, deliverable, onClose, onSuccess }) => {
  const [action, setAction] = useState('APPROVE');
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  if (!isOpen || !deliverable) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (action === 'REJECT' && !description.trim()) {
      setError('Revision feedback is required so the freelancer knows what to update.');
      return;
    }

    setLoading(true);

    const res = await apiFetch(`/deliverables/${deliverable.id}/review`, {
      method: 'PATCH',
      body: {
        action,
        description: description.trim() || null,
      },
    });

    setLoading(false);

    if (!res.ok) {
      setError(res.error);
      return;
    }

    onSuccess(res.data.deliverable);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-xl shadow-xl max-w-lg w-full border border-slate-200 overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Review Deliverable</h2>
            <p className="text-xs text-slate-500 truncate max-w-xs">{deliverable.title}</p>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 font-bold text-lg leading-none"
          >
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <Alert type="error" message={error} />

          <div className="p-3.5 bg-slate-50 rounded-lg border border-slate-200 text-xs space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-slate-700">Work / File URL:</span>
              <a
                href={deliverable.file_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-indigo-600 font-semibold hover:underline"
              >
                <span>Open Work</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
            <p className="font-mono text-slate-600 truncate bg-white p-2 rounded border border-slate-200">
              {deliverable.file_url}
            </p>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-2">
              Review Action
            </label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setAction('APPROVE')}
                className={`py-3 px-4 rounded-lg border text-sm font-bold flex items-center justify-center gap-2 transition-all ${
                  action === 'APPROVE'
                    ? 'bg-emerald-50 border-emerald-300 text-emerald-800 shadow-xs'
                    : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>Approve Work</span>
              </button>
              <button
                type="button"
                onClick={() => setAction('REJECT')}
                className={`py-3 px-4 rounded-lg border text-sm font-bold flex items-center justify-center gap-2 transition-all ${
                  action === 'REJECT'
                    ? 'bg-rose-50 border-rose-300 text-rose-800 shadow-xs'
                    : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                <RotateCcw className="w-4 h-4 text-rose-600" />
                <span>Request Revision</span>
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
              Review Comments {action === 'REJECT' ? '(Required)' : '(Optional)'}
            </label>
            <textarea
              rows={3}
              className="w-full rounded-lg border border-slate-300 bg-white text-slate-900 text-sm p-3 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              placeholder={
                action === 'APPROVE'
                  ? 'Great work! Approved without issues.'
                  : 'Please update the mobile navigation and resubmit...'
              }
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
            <Button variant="outline" size="sm" onClick={onClose} disabled={loading}>
              Cancel
            </Button>
            <Button
              type="submit"
              variant={action === 'APPROVE' ? 'primary' : 'danger'}
              size="sm"
              isLoading={loading}
            >
              {action === 'APPROVE' ? 'Submit Approval' : 'Submit Revision Request'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};
