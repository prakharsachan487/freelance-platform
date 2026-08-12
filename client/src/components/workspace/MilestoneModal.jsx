import { useState, useEffect } from 'react';
import { apiFetch } from '../../services/api';
import { Input } from '../ui/Input';
import { Button } from '../ui/Button';
import { Alert } from '../ui/Alert';

export const MilestoneModal = ({ isOpen, projectId, milestone, onClose, onSuccess }) => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (milestone) {
      setTitle(milestone.title || '');
      setDescription(milestone.description || '');
      setDueDate(
        milestone.due_date ? new Date(milestone.due_date).toISOString().split('T')[0] : ''
      );
    } else {
      setTitle('');
      setDescription('');
      setDueDate('');
    }
  }, [milestone, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!title.trim()) {
      setError('Milestone title is required');
      return;
    }

    setLoading(true);

    const endpoint = milestone
      ? `/milestones/${milestone.id}`
      : `/projects/${projectId}/milestones`;
    const method = milestone ? 'PATCH' : 'POST';

    const res = await apiFetch(endpoint, {
      method,
      body: {
        title: title.trim(),
        description: description.trim() || null,
        due_date: dueDate || null,
      },
    });

    setLoading(false);

    if (!res.ok) {
      setError(res.error);
      return;
    }

    onSuccess(res.data.milestone);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-xl shadow-xl max-w-lg w-full border border-slate-200 overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-900">
            {milestone ? 'Edit Milestone' : 'Create Milestone'}
          </h2>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 font-bold text-lg leading-none"
          >
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <Alert type="error" message={error} />

          <Input
            label="Milestone Title"
            placeholder="e.g. Backend API Implementation"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
          />

          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
              Description (Optional)
            </label>
            <textarea
              rows={3}
              className="w-full rounded-lg border border-slate-300 bg-white text-slate-900 text-sm p-3 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              placeholder="Detail what needs to be delivered in this milestone..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>

          <Input
            label="Due Date (Optional)"
            type="date"
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
          />

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
            <Button variant="outline" size="sm" onClick={onClose} disabled={loading}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" size="sm" isLoading={loading}>
              {milestone ? 'Save Changes' : 'Create Milestone'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};
