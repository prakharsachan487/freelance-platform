import { useState, useEffect } from 'react';
import { apiFetch } from '../../services/api';
import { Button } from '../ui/Button';
import { ExternalLink, AlertCircle } from 'lucide-react';

const taskStatusStyles = {
  TODO: 'bg-amber-50 text-amber-700 border-amber-200',
  IN_PROGRESS: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  DONE: 'bg-emerald-50 text-emerald-700 border-emerald-200',
};

const deliverableStatusStyles = {
  SUBMITTED: 'bg-sky-50 text-sky-700 border-sky-200',
  APPROVED: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  REJECTED: 'bg-rose-50 text-rose-700 border-rose-200',
};

export const TaskCard = ({
  task, userRole, isOwner,
  onEditTask, onSubmitDeliverable, onReviewDeliverable, onTaskUpdated,
  isLast = false,
}) => {
  const [deliverables, setDeliverables] = useState([]);
  const [updatingStatus, setUpdatingStatus] = useState(false);

  const fetchTaskDeliverables = async () => {
    const res = await apiFetch(`/tasks/${task.id}/deliverables`);
    if (res.ok) setDeliverables(res.data.deliverables || []);
  };

  useEffect(() => { fetchTaskDeliverables(); }, [task.id]);

  const handleStatusChange = async (newStatus) => {
    if (newStatus === task.status || updatingStatus) return;
    setUpdatingStatus(true);
    const res = await apiFetch(`/tasks/${task.id}`, { method: 'PATCH', body: { status: newStatus } });
    setUpdatingStatus(false);
    if (res.ok && onTaskUpdated) onTaskUpdated(res.data.task);
  };

  const hasRevisionRequested = deliverables.some((d) => d.status === 'REJECTED');
  const rejectedDeliverable = deliverables.find((d) => d.status === 'REJECTED');

  return (
    <div className={`px-4 py-4 space-y-3 ${!isLast ? 'border-b border-slate-200' : ''}`}>
      {/* Task header row */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium border shrink-0 ${taskStatusStyles[task.status] ?? 'bg-slate-100 text-slate-600 border-slate-200'}`}>
            {task.status.replace('_', ' ')}
          </span>
          <p className="text-sm font-medium text-slate-900 truncate">{task.title}</p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {/* Status selector */}
          <select
            value={task.status}
            onChange={(e) => handleStatusChange(e.target.value)}
            disabled={updatingStatus}
            className="text-xs bg-white border border-slate-300 rounded px-2 py-1 text-slate-700 focus:outline-none focus:ring-1 focus:ring-indigo-500 cursor-pointer"
          >
            <option value="TODO">To Do</option>
            <option value="IN_PROGRESS">In Progress</option>
            <option value="DONE">Done</option>
          </select>

          <Button variant="ghost" size="xs" onClick={() => onEditTask(task)}>Edit</Button>

          {userRole === 'FREELANCER' && (
            <Button
              variant={hasRevisionRequested ? 'danger' : 'primary'}
              size="xs"
              onClick={() => onSubmitDeliverable(task)}
            >
              {hasRevisionRequested ? 'Resubmit' : 'Submit work'}
            </Button>
          )}
        </div>
      </div>

      {/* Description */}
      {task.description && (
        <p className="text-xs text-slate-500 leading-relaxed">{task.description}</p>
      )}

      {/* Revision alert */}
      {hasRevisionRequested && rejectedDeliverable?.description && (
        <div className="flex items-start gap-2 p-2.5 bg-rose-50 border border-rose-200 rounded-lg text-xs">
          <AlertCircle className="w-3.5 h-3.5 text-rose-600 mt-0.5 shrink-0" />
          <div>
            <p className="font-semibold text-rose-800">Revision requested</p>
            <p className="text-rose-700 mt-0.5">Feedback: &ldquo;{rejectedDeliverable.description}&rdquo;</p>
          </div>
        </div>
      )}

      {/* Deliverables */}
      {deliverables.length > 0 && (
        <div className="space-y-2">
          <p className="text-xs font-medium text-slate-500">Deliverables ({deliverables.length})</p>
          <div className="space-y-2">
            {deliverables.map((deliv) => (
              <div key={deliv.id} className="border border-slate-200 rounded-lg px-3 py-2.5 text-xs space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-medium text-slate-900">{deliv.title}</span>
                  <span className={`inline-flex items-center px-2 py-0.5 rounded border font-medium ${deliverableStatusStyles[deliv.status] ?? 'bg-slate-100 text-slate-600 border-slate-200'}`}>
                    {deliv.status === 'REJECTED' ? 'Revision needed' : deliv.status}
                  </span>
                </div>
                {deliv.description && (
                  <p className="text-slate-500">{deliv.description}</p>
                )}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-100">
                  <a
                    href={deliv.file_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-1 text-indigo-600 hover:text-indigo-700 font-mono text-xs truncate max-w-xs"
                  >
                    <ExternalLink className="w-3 h-3 shrink-0" />
                    {deliv.file_url}
                  </a>
                  {isOwner && deliv.status === 'SUBMITTED' && (
                    <Button variant="primary" size="xs" onClick={() => onReviewDeliverable(deliv)}>
                      Review
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
