import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { apiFetch } from '../../services/api';
import { Button } from '../../components/ui/Button';
import { Alert } from '../../components/ui/Alert';
import { LoadingSpinner } from '../../components/ui/LoadingSpinner';
import { ProjectStatusBadge } from '../../components/ui/ProjectStatusBadge';
import { RatingStars } from '../../components/ui/RatingStars';
import { NextActionBanner } from '../../components/ui/NextActionBanner';
import { Avatar } from '../../components/ui/Avatar';
import { MilestoneCard } from '../../components/workspace/MilestoneCard';
import { MilestoneModal } from '../../components/workspace/MilestoneModal';
import { TaskModal } from '../../components/workspace/TaskModal';
import { SubmitDeliverableModal } from '../../components/workspace/SubmitDeliverableModal';
import { ReviewDeliverableModal } from '../../components/workspace/ReviewDeliverableModal';
import { SubmitReviewModal } from '../../components/review/SubmitReviewModal';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { ProjectChat } from '../../components/workspace/ProjectChat';
import {
  ArrowLeft, CheckCircle2, Star, Plus, DollarSign, Calendar, CheckSquare,
  MessageSquare, FileCheck, LayoutDashboard,
} from 'lucide-react';

const TAB_CONFIG = [
  { id: 'OVERVIEW', label: 'Overview', Icon: LayoutDashboard },
  { id: 'MESSAGES', label: 'Messages', Icon: MessageSquare },
  { id: 'MILESTONES', label: 'Milestones', Icon: CheckSquare },
  { id: 'DELIVERABLES', label: 'Deliverables', Icon: FileCheck },
  { id: 'REVIEWS', label: 'Reviews', Icon: Star },
];

export const ProjectWorkspace = () => {
  const { id } = useParams();
  const { user } = useAuth();

  const [project, setProject] = useState(null);
  const [milestones, setMilestones] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [activeTab, setActiveTab] = useState('OVERVIEW');

  const [isMilestoneModalOpen, setIsMilestoneModalOpen] = useState(false);
  const [editingMilestone, setEditingMilestone] = useState(null);
  const [deletingMilestone, setDeletingMilestone] = useState(null);
  const [deleteMilestoneLoading, setDeleteMilestoneLoading] = useState(false);
  const [taskModalMilestoneId, setTaskModalMilestoneId] = useState(null);
  const [editingTask, setEditingTask] = useState(null);
  const [submittingDeliverableTask, setSubmittingDeliverableTask] = useState(null);
  const [reviewingDeliverable, setReviewingDeliverable] = useState(null);
  const [isCompleteDialogOpen, setIsCompleteDialogOpen] = useState(false);
  const [completeLoading, setCompleteLoading] = useState(false);
  const [isReviewModalOpen, setIsReviewModalOpen] = useState(false);

  const fetchWorkspaceData = async () => {
    setLoading(true);
    setError('');
    const [projRes, milestoneRes, reviewRes] = await Promise.all([
      apiFetch(`/projects/${id}`),
      apiFetch(`/projects/${id}/milestones`),
      apiFetch(`/projects/${id}/reviews`),
    ]);
    setLoading(false);
    if (!projRes.ok) { setError(projRes.error); return; }
    setProject(projRes.data.project);
    if (milestoneRes.ok) setMilestones(milestoneRes.data.milestones || []);
    if (reviewRes.ok) setReviews(reviewRes.data.reviews || []);
  };

  useEffect(() => { fetchWorkspaceData(); }, [id]);

  const isOwner = project?.client_id === user?.id;
  const isAssignedFreelancer = project?.project_assignment?.freelancer_id === user?.id;
  const isParticipant = isOwner || isAssignedFreelancer;
  const hasSubmittedReview = reviews.some((r) => r.reviewer_id === user?.id);
  const dashboardBackPath = user?.role === 'CLIENT' ? '/client/dashboard' : '/freelancer/dashboard';

  const flash = (msg) => { setSuccessMessage(msg); setTimeout(() => setSuccessMessage(''), 5000); };

  const handleConfirmDeleteMilestone = async () => {
    if (!deletingMilestone) return;
    setDeleteMilestoneLoading(true);
    const res = await apiFetch(`/milestones/${deletingMilestone.id}`, { method: 'DELETE' });
    setDeleteMilestoneLoading(false);
    if (res.ok) { setDeletingMilestone(null); fetchWorkspaceData(); }
    else { setError(res.error); setDeletingMilestone(null); }
  };

  const handleConfirmCompleteProject = async () => {
    setCompleteLoading(true);
    const res = await apiFetch(`/projects/${id}/complete`, { method: 'PATCH' });
    setCompleteLoading(false);
    if (res.ok) { setProject(res.data.project); setIsCompleteDialogOpen(false); flash('Project marked as completed.'); fetchWorkspaceData(); }
    else { setError(res.error); setIsCompleteDialogOpen(false); }
  };

  const getNextAction = () => {
    if (project.status === 'COMPLETED') {
      if (isParticipant && !hasSubmittedReview) return { title: 'Project complete — leave a review', description: 'Share your experience with your project partner.', actionText: 'Write review', onActionClick: () => setIsReviewModalOpen(true), type: 'success' };
      return { title: 'Project completed successfully', description: 'All work has been delivered and approved.', type: 'success' };
    }
    if (isOwner) {
      if (milestones.length === 0) return { title: 'Set up your first milestone', description: 'Create milestones and assign tasks so the freelancer can begin work.', actionText: 'Create milestone', onActionClick: () => setIsMilestoneModalOpen(true), type: 'info' };
      return { title: 'Monitor progress and review deliverables', actionText: 'View milestones', onActionClick: () => setActiveTab('MILESTONES'), type: 'info' };
    }
    return { title: 'Work on your assigned tasks', description: 'Update task statuses and submit deliverables when ready.', actionText: 'View milestones', onActionClick: () => setActiveTab('MILESTONES'), type: 'info' };
  };

  if (loading) return (
    <div className="min-h-[60vh] flex items-center justify-center">
      <LoadingSpinner size="lg" />
    </div>
  );

  if (error || !project) return (
    <div className="max-w-4xl mx-auto px-4 py-12 space-y-4">
      <Alert type="error" message={error || 'Project workspace not found'} />
      <Link to={dashboardBackPath}>
        <Button variant="outline" size="sm"><ArrowLeft className="w-4 h-4" />Back to dashboard</Button>
      </Link>
    </div>
  );

  const nextAction = getNextAction();
  const completedMilestones = milestones.filter((m) => m.status === 'COMPLETED').length;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Back & status row */}
      <div className="flex items-center justify-between gap-4">
        <Link to={dashboardBackPath} className="flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-900 transition-colors font-medium">
          <ArrowLeft className="w-4 h-4" />
          <span>Back</span>
        </Link>
        <div className="flex items-center gap-2">
          <ProjectStatusBadge status={project.status} />
          {isOwner && project.status === 'IN_PROGRESS' && (
            <Button variant="primary" size="sm" onClick={() => setIsCompleteDialogOpen(true)}>
              <CheckCircle2 className="w-4 h-4" />
              Mark complete
            </Button>
          )}
          {isParticipant && project.status === 'COMPLETED' && !hasSubmittedReview && (
            <Button variant="primary" size="sm" onClick={() => setIsReviewModalOpen(true)}>
              <Star className="w-4 h-4" />
              Leave review
            </Button>
          )}
        </div>
      </div>

      {/* Project header */}
      <div className="pb-6 border-b border-slate-200 space-y-4">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900 tracking-tight">{project.title}</h1>
          <p className="text-sm text-slate-500 mt-1 leading-relaxed">{project.description}</p>
        </div>
        <div className="flex flex-wrap items-center gap-6 text-sm text-slate-600">
          <span className="flex items-center gap-1.5">
            <DollarSign className="w-4 h-4 text-slate-400" />
            <span className="font-semibold text-slate-900">${project.budget} USD</span>
          </span>
          {project.deadline && (
            <span className="flex items-center gap-1.5">
              <Calendar className="w-4 h-4 text-slate-400" />
              {new Date(project.deadline).toLocaleDateString()}
            </span>
          )}
          {project.client && (
            <span className="flex items-center gap-1.5">
              <Avatar name={project.client.name} size="xs" />
              <span>{project.client.name}</span>
              <span className="text-slate-400 text-xs">(client)</span>
            </span>
          )}
          {project.project_assignment?.freelancer && (
            <span className="flex items-center gap-1.5">
              <Avatar name={project.project_assignment.freelancer.name} size="xs" />
              <span>{project.project_assignment.freelancer.name}</span>
              <span className="text-slate-400 text-xs">(freelancer)</span>
            </span>
          )}
        </div>

        {/* Progress summary */}
        {milestones.length > 0 && (
          <div className="flex items-center gap-3">
            <div className="flex-1 bg-slate-100 rounded-full h-1.5">
              <div
                className="bg-indigo-600 h-1.5 rounded-full transition-all"
                style={{ width: `${Math.round((completedMilestones / milestones.length) * 100)}%` }}
              />
            </div>
            <span className="text-xs font-medium text-slate-500 whitespace-nowrap">
              {completedMilestones}/{milestones.length} milestones
            </span>
          </div>
        )}
      </div>

      <Alert type="error" message={error} />
      <Alert type="success" message={successMessage} />
      <NextActionBanner {...nextAction} />

      {/* Tab navigation */}
      <div className="flex items-center gap-1 overflow-x-auto border-b border-slate-200">
        {TAB_CONFIG.map(({ id: tabId, label, Icon }) => (
          <button
            key={tabId}
            onClick={() => setActiveTab(tabId)}
            className={`flex items-center gap-2 pb-3 px-3 text-sm font-medium border-b-2 transition-colors whitespace-nowrap ${
              activeTab === tabId
                ? 'border-indigo-600 text-indigo-600'
                : 'border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300'
            }`}
          >
            <Icon className="w-4 h-4" />
            {label}
            {tabId === 'MILESTONES' && milestones.length > 0 && (
              <span className="ml-0.5 text-xs opacity-70">({milestones.length})</span>
            )}
            {tabId === 'REVIEWS' && reviews.length > 0 && (
              <span className="ml-0.5 text-xs opacity-70">({reviews.length})</span>
            )}
          </button>
        ))}
      </div>

      {/* OVERVIEW */}
      {activeTab === 'OVERVIEW' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left: Details */}
          <div className="lg:col-span-2 space-y-6">
            <div>
              <h2 className="text-sm font-semibold text-slate-900 mb-3">Project description</h2>
              <p className="text-sm text-slate-600 leading-relaxed whitespace-pre-line">{project.description}</p>
            </div>

            {milestones.length > 0 && (
              <div>
                <h2 className="text-sm font-semibold text-slate-900 mb-3">Milestones</h2>
                <div className="space-y-2">
                  {milestones.map((m) => {
                    const pct = m.tasks?.length > 0
                      ? Math.round((m.tasks.filter((t) => t.status === 'DONE').length / m.tasks.length) * 100)
                      : 0;
                    return (
                      <div key={m.id} className="border border-slate-200 rounded-lg px-4 py-3 flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-slate-900 truncate">{m.title}</p>
                          <p className="text-xs text-slate-400 mt-0.5">{m.status.replace('_', ' ')}</p>
                        </div>
                        <div className="flex items-center gap-3 shrink-0">
                          <span className="text-xs font-medium text-slate-500">{pct}%</span>
                          <div className="w-20 bg-slate-100 rounded-full h-1.5">
                            <div className="bg-indigo-600 h-1.5 rounded-full" style={{ width: `${pct}%` }} />
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Right: Participants */}
          <div className="space-y-4">
            <div className="border border-slate-200 rounded-lg p-4 space-y-3">
              <h3 className="text-xs font-medium text-slate-500 uppercase tracking-wide">Participants</h3>
              {project.client && (
                <div className="flex items-center gap-3">
                  <Avatar name={project.client.name} size="sm" />
                  <div>
                    <p className="text-sm font-medium text-slate-900">{project.client.name}</p>
                    <p className="text-xs text-slate-400">Client</p>
                  </div>
                </div>
              )}
              {project.project_assignment?.freelancer ? (
                <div className="flex items-center gap-3">
                  <Avatar name={project.project_assignment.freelancer.name} size="sm" />
                  <div>
                    <p className="text-sm font-medium text-slate-900">{project.project_assignment.freelancer.name}</p>
                    <p className="text-xs text-slate-400">Freelancer</p>
                  </div>
                </div>
              ) : (
                <p className="text-xs text-slate-400 italic">No freelancer assigned</p>
              )}
            </div>

            <div className="border border-slate-200 rounded-lg p-4 space-y-3">
              <h3 className="text-xs font-medium text-slate-500 uppercase tracking-wide">Project details</h3>
              <dl className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <dt className="text-slate-400">Budget</dt>
                  <dd className="font-medium text-slate-900">${project.budget} USD</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-slate-400">Deadline</dt>
                  <dd className="font-medium text-slate-900">
                    {project.deadline ? new Date(project.deadline).toLocaleDateString() : 'Flexible'}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-slate-400">Status</dt>
                  <dd><ProjectStatusBadge status={project.status} /></dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-slate-400">Milestones</dt>
                  <dd className="font-medium text-slate-900">{milestones.length}</dd>
                </div>
              </dl>
            </div>
          </div>
        </div>
      )}

      {/* MESSAGES */}
      {activeTab === 'MESSAGES' && (
        <ProjectChat projectId={id} user={user} />
      )}

      {/* MILESTONES */}
      {activeTab === 'MILESTONES' && (
        <div className="space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">Milestones & Tasks</h2>
              <p className="text-xs text-slate-400 mt-0.5">Track work phases and individual task progress</p>
            </div>
            {isOwner && project.status === 'IN_PROGRESS' && (
              <Button variant="primary" size="sm" onClick={() => { setEditingMilestone(null); setIsMilestoneModalOpen(true); }}>
                <Plus className="w-4 h-4" />
                Add milestone
              </Button>
            )}
          </div>

          {milestones.length === 0 ? (
            <div className="py-16 text-center space-y-3">
              <div className="w-12 h-12 border border-slate-200 rounded-lg flex items-center justify-center mx-auto text-slate-400">
                <CheckSquare className="w-5 h-5" />
              </div>
              <p className="text-sm font-medium text-slate-700">No milestones yet</p>
              <p className="text-xs text-slate-400">
                {isOwner ? 'Create a milestone to define the work phases.' : 'The client has not created any milestones yet.'}
              </p>
              {isOwner && project.status === 'IN_PROGRESS' && (
                <Button variant="primary" size="sm" onClick={() => setIsMilestoneModalOpen(true)}>
                  <Plus className="w-4 h-4" />
                  Create milestone
                </Button>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              {milestones.map((milestone) => (
                <MilestoneCard
                  key={milestone.id}
                  milestone={milestone}
                  userRole={user?.role}
                  isOwner={isOwner}
                  onEditMilestone={(m) => { setEditingMilestone(m); setIsMilestoneModalOpen(true); }}
                  onDeleteMilestone={(m) => setDeletingMilestone(m)}
                  onAddTask={(mId) => { setEditingTask(null); setTaskModalMilestoneId(mId); }}
                  onEditTask={(t) => setEditingTask(t)}
                  onSubmitDeliverable={(t) => setSubmittingDeliverableTask(t)}
                  onReviewDeliverable={(d) => setReviewingDeliverable(d)}
                />
              ))}
            </div>
          )}
        </div>
      )}

      {/* DELIVERABLES */}
      {activeTab === 'DELIVERABLES' && (
        <div className="space-y-5">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">Deliverables</h2>
            <p className="text-xs text-slate-400 mt-0.5">Submitted work packages and review status by milestone</p>
          </div>

          {milestones.length === 0 ? (
            <div className="py-16 text-center">
              <p className="text-sm text-slate-400">No milestones created yet. Deliverables appear here once tasks are submitted.</p>
            </div>
          ) : (
            <div className="space-y-6">
              {milestones.map((m) => (
                <div key={m.id}>
                  <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-3">{m.title}</h3>
                  {!m.tasks || m.tasks.length === 0 ? (
                    <p className="text-xs text-slate-400 italic pl-1">No tasks in this milestone.</p>
                  ) : (
                    <div className="divide-y divide-slate-200 border border-slate-200 rounded-lg overflow-hidden">
                      {m.tasks.map((t) => (
                        <div key={t.id} className="px-4 py-3 text-sm">
                          <div className="flex items-center justify-between gap-2">
                            <div>
                              <p className="font-medium text-slate-900">{t.title}</p>
                              <p className="text-xs text-slate-400 mt-0.5">
                                Status: <span className="font-medium text-slate-600">{t.status}</span>
                              </p>
                            </div>
                            {t.deliverables?.length > 0 ? (
                              <span className="text-xs font-medium text-emerald-600 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded">
                                {t.deliverables.length} deliverable(s)
                              </span>
                            ) : (
                              <span className="text-xs text-slate-400 italic">No deliverables yet</span>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* REVIEWS */}
      {activeTab === 'REVIEWS' && (
        <div className="space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">Reviews</h2>
              <p className="text-xs text-slate-400 mt-0.5">Feedback from project participants</p>
            </div>
            {isParticipant && project.status === 'COMPLETED' && !hasSubmittedReview && (
              <Button variant="primary" size="sm" onClick={() => setIsReviewModalOpen(true)}>
                <Star className="w-4 h-4" />
                Leave review
              </Button>
            )}
          </div>

          {reviews.length === 0 ? (
            <div className="py-16 text-center space-y-3">
              <div className="w-12 h-12 border border-slate-200 rounded-lg flex items-center justify-center mx-auto text-slate-400">
                <Star className="w-5 h-5" />
              </div>
              <p className="text-sm font-medium text-slate-700">No reviews yet</p>
              <p className="text-xs text-slate-400">
                {project.status === 'COMPLETED'
                  ? 'Be the first to leave a review.'
                  : 'Reviews become available after project completion.'}
              </p>
              {isParticipant && project.status === 'COMPLETED' && !hasSubmittedReview && (
                <Button variant="primary" size="sm" onClick={() => setIsReviewModalOpen(true)}>
                  <Star className="w-4 h-4" />
                  Write review
                </Button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {reviews.map((rev) => (
                <div key={rev.id} className="border border-slate-200 rounded-lg p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Avatar name={rev.reviewer?.name} size="sm" />
                      <div>
                        <p className="text-sm font-medium text-slate-900">{rev.reviewer?.name}</p>
                        <p className="text-xs text-slate-400">{rev.reviewer?.role}</p>
                      </div>
                    </div>
                    <RatingStars rating={rev.rating} size="sm" />
                  </div>
                  {rev.comment ? (
                    <blockquote className="text-sm text-slate-600 leading-relaxed">
                      &ldquo;{rev.comment}&rdquo;
                    </blockquote>
                  ) : (
                    <p className="text-xs text-slate-400 italic">No written comment.</p>
                  )}
                  <p className="text-xs text-slate-400">{new Date(rev.created_at).toLocaleDateString()}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Modals */}
      <MilestoneModal
        isOpen={isMilestoneModalOpen}
        projectId={id}
        milestone={editingMilestone}
        onClose={() => { setIsMilestoneModalOpen(false); setEditingMilestone(null); }}
        onSuccess={() => fetchWorkspaceData()}
      />
      <TaskModal
        isOpen={!!taskModalMilestoneId || !!editingTask}
        milestoneId={taskModalMilestoneId}
        task={editingTask}
        onClose={() => { setTaskModalMilestoneId(null); setEditingTask(null); }}
        onSuccess={() => fetchWorkspaceData()}
      />
      <SubmitDeliverableModal
        isOpen={!!submittingDeliverableTask}
        taskId={submittingDeliverableTask?.id}
        taskTitle={submittingDeliverableTask?.title}
        onClose={() => setSubmittingDeliverableTask(null)}
        onSuccess={() => { flash('Deliverable submitted.'); fetchWorkspaceData(); }}
      />
      <ReviewDeliverableModal
        isOpen={!!reviewingDeliverable}
        deliverable={reviewingDeliverable}
        onClose={() => setReviewingDeliverable(null)}
        onSuccess={() => { flash('Deliverable review submitted.'); fetchWorkspaceData(); }}
      />
      <SubmitReviewModal
        isOpen={isReviewModalOpen}
        projectId={id}
        projectTitle={project.title}
        onClose={() => setIsReviewModalOpen(false)}
        onSuccess={() => { flash('Review submitted.'); fetchWorkspaceData(); }}
      />
      <ConfirmDialog
        isOpen={isCompleteDialogOpen}
        title="Mark project as complete"
        message="This will close the project and allow both parties to leave reviews. This action cannot be undone."
        confirmText="Complete project"
        confirmVariant="primary"
        isLoading={completeLoading}
        onConfirm={handleConfirmCompleteProject}
        onCancel={() => setIsCompleteDialogOpen(false)}
      />
      <ConfirmDialog
        isOpen={!!deletingMilestone}
        title="Delete milestone"
        message={`Delete "${deletingMilestone?.title}"? All associated tasks will also be removed.`}
        confirmText="Delete milestone"
        confirmVariant="danger"
        isLoading={deleteMilestoneLoading}
        onConfirm={handleConfirmDeleteMilestone}
        onCancel={() => setDeletingMilestone(null)}
      />
    </div>
  );
};
