import { useState, useEffect } from 'react';
import { apiFetch } from '../../services/api';
import { Button } from '../ui/Button';
import { LoadingSpinner } from '../ui/LoadingSpinner';
import { TaskCard } from './TaskCard';
import { Plus, Calendar, ChevronDown, ChevronUp } from 'lucide-react';

const statusStyles = {
  PENDING: 'bg-amber-50 text-amber-700 border-amber-200',
  IN_PROGRESS: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  COMPLETED: 'bg-emerald-50 text-emerald-700 border-emerald-200',
};

export const MilestoneCard = ({
  milestone, userRole, isOwner,
  onEditMilestone, onDeleteMilestone, onAddTask, onEditTask,
  onSubmitDeliverable, onReviewDeliverable,
}) => {
  const [tasks, setTasks] = useState([]);
  const [loadingTasks, setLoadingTasks] = useState(false);
  const [expanded, setExpanded] = useState(true);

  const fetchMilestoneTasks = async () => {
    setLoadingTasks(true);
    const res = await apiFetch(`/milestones/${milestone.id}/tasks`);
    setLoadingTasks(false);
    if (res.ok) setTasks(res.data.tasks || []);
  };

  useEffect(() => { fetchMilestoneTasks(); }, [milestone.id]);

  const completedCount = tasks.filter((t) => t.status === 'DONE').length;
  const progress = tasks.length > 0 ? Math.round((completedCount / tasks.length) * 100) : 0;

  return (
    <div className="border border-slate-200 rounded-lg overflow-hidden">
      {/* Milestone header */}
      <div className="px-4 py-4 flex flex-wrap items-start gap-3 bg-slate-50 border-b border-slate-200">
        <div className="flex-1 min-w-0 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium border ${statusStyles[milestone.status] ?? 'bg-slate-100 text-slate-600 border-slate-200'}`}>
              {milestone.status.replace('_', ' ')}
            </span>
            {milestone.due_date && (
              <span className="flex items-center gap-1 text-xs text-slate-400">
                <Calendar className="w-3.5 h-3.5" />
                Due {new Date(milestone.due_date).toLocaleDateString()}
              </span>
            )}
          </div>
          <h3 className="text-sm font-semibold text-slate-900">{milestone.title}</h3>
          {milestone.description && (
            <p className="text-xs text-slate-500 leading-relaxed">{milestone.description}</p>
          )}
          {/* Progress */}
          {tasks.length > 0 && (
            <div className="flex items-center gap-2">
              <div className="flex-1 bg-slate-200 rounded-full h-1.5">
                <div
                  className="bg-indigo-600 h-1.5 rounded-full transition-all duration-300"
                  style={{ width: `${progress}%` }}
                />
              </div>
              <span className="text-xs text-slate-500 whitespace-nowrap">{completedCount}/{tasks.length}</span>
            </div>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {isOwner && (
            <>
              <Button variant="ghost" size="xs" onClick={() => onEditMilestone(milestone)}>Edit</Button>
              <Button variant="ghost" size="xs" className="text-rose-600 hover:bg-rose-50" onClick={() => onDeleteMilestone(milestone)}>Delete</Button>
            </>
          )}
          <Button variant="secondary" size="xs" onClick={() => onAddTask(milestone.id)}>
            <Plus className="w-3.5 h-3.5" />
            Add task
          </Button>
          <button
            onClick={() => setExpanded(!expanded)}
            className="p-1 text-slate-400 hover:text-slate-700 transition-colors"
          >
            {expanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Task list */}
      {expanded && (
        <div>
          {loadingTasks ? (
            <div className="py-6"><LoadingSpinner /></div>
          ) : tasks.length === 0 ? (
            <div className="py-8 text-center">
              <p className="text-xs text-slate-400">No tasks yet in this milestone.</p>
              <Button
                variant="ghost"
                size="xs"
                onClick={() => onAddTask(milestone.id)}
                className="mt-2 text-indigo-600 hover:text-indigo-700"
              >
                <Plus className="w-3.5 h-3.5" />
                Add first task
              </Button>
            </div>
          ) : (
            <div>
              {tasks.map((task, idx) => (
                <TaskCard
                  key={task.id}
                  task={task}
                  userRole={userRole}
                  isOwner={isOwner}
                  onEditTask={onEditTask}
                  onSubmitDeliverable={onSubmitDeliverable}
                  onReviewDeliverable={onReviewDeliverable}
                  onTaskUpdated={fetchMilestoneTasks}
                  isLast={idx === tasks.length - 1}
                />
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
