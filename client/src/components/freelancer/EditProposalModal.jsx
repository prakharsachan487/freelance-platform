import { useState, useEffect } from 'react';
import { apiFetch } from '../../services/api';
import { Input } from '../ui/Input';
import { Button } from '../ui/Button';
import { Alert } from '../ui/Alert';

export const EditProposalModal = ({ isOpen, proposal, onClose, onSuccess }) => {
  const [coverLetter, setCoverLetter] = useState('');
  const [bidAmount, setBidAmount] = useState('');
  const [estimatedDays, setEstimatedDays] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (proposal) {
      setCoverLetter(proposal.cover_letter || '');
      setBidAmount(proposal.bid_amount || '');
      setEstimatedDays(proposal.estimated_days || '');
    }
  }, [proposal]);

  if (!isOpen || !proposal) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!coverLetter.trim()) {
      setError('Cover letter is required');
      return;
    }

    const numBid = parseFloat(bidAmount);
    if (isNaN(numBid) || numBid <= 0) {
      setError('Bid amount must be a positive number');
      return;
    }

    const numDays = parseInt(estimatedDays, 10);
    if (isNaN(numDays) || numDays <= 0) {
      setError('Estimated days must be a positive integer');
      return;
    }

    setLoading(true);

    const res = await apiFetch(`/proposals/${proposal.id}`, {
      method: 'PATCH',
      body: {
        cover_letter: coverLetter.trim(),
        bid_amount: numBid,
        estimated_days: numDays,
      },
    });

    setLoading(false);

    if (!res.ok) {
      setError(res.error);
      return;
    }

    onSuccess(res.data.proposal);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-xl shadow-xl max-w-lg w-full border border-slate-200 overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-900">Edit Proposal</h2>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 font-bold text-lg leading-none"
          >
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <Alert type="error" message={error} />

          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
              Cover Letter / Proposal Pitch
            </label>
            <textarea
              rows={4}
              className="w-full rounded-lg border border-slate-300 bg-white text-slate-900 text-sm p-3 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
              value={coverLetter}
              onChange={(e) => setCoverLetter(e.target.value)}
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Your Bid Amount ($ USD)"
              type="number"
              step="0.01"
              value={bidAmount}
              onChange={(e) => setBidAmount(e.target.value)}
              required
            />

            <Input
              label="Estimated Days"
              type="number"
              value={estimatedDays}
              onChange={(e) => setEstimatedDays(e.target.value)}
              required
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
            <Button variant="outline" size="sm" onClick={onClose} disabled={loading}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" size="sm" isLoading={loading}>
              Save Changes
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};
