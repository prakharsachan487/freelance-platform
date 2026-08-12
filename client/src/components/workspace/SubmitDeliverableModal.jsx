import { useState } from 'react';
import { apiFetch } from '../../services/api';
import { Input } from '../ui/Input';
import { Button } from '../ui/Button';
import { Alert } from '../ui/Alert';

export const SubmitDeliverableModal = ({ isOpen, taskId, taskTitle, onClose, onSuccess }) => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [fileUrl, setFileUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!title.trim()) {
      setError('Deliverable title is required');
      return;
    }
    if (!fileUrl.trim()) {
      setError('File / Repository URL is required');
      return;
    }

    setLoading(true);

    const res = await apiFetch(`/tasks/${taskId}/deliverables`, {
      method: 'POST',
      body: {
        title: title.trim(),
        description: description.trim() || null,
        file_url: fileUrl.trim(),
      },
    });

    setLoading(false);

    if (!res.ok) {
      setError(res.error);
      return;
    }

    // Reset form
    setTitle('');
    setDescription('');
    setFileUrl('');
    setError('');

    onSuccess(res.data.deliverable);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-xl shadow-xl max-w-lg w-full border border-slate-200 overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Submit Work Deliverable</h2>
            <p className="text-xs text-slate-500 truncate max-w-xs">{taskTitle}</p>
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

          <Input
            label="Deliverable Title"
            placeholder="e.g. Auth Controller Pull Request / Build Package"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
          />

          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
              Deliverable Summary / Submission Notes
            </label>
            <textarea
              rows={3}
              className="w-full rounded-lg border border-slate-300 bg-white text-slate-900 text-sm p-3 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              placeholder="Explain completed work, instructions to verify, or pull request notes..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>

          <Input
            label="File / Artifact URL (GitHub PR / Figma / Drive link)"
            type="url"
            placeholder="https://github.com/myorg/myrepo/pull/1"
            value={fileUrl}
            onChange={(e) => setFileUrl(e.target.value)}
            required
          />

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
            <Button variant="outline" size="sm" onClick={onClose} disabled={loading}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" size="sm" isLoading={loading}>
              Submit Deliverable
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};
