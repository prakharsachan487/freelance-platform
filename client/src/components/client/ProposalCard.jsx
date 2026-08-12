import { Button } from '../ui/Button';
import { ProposalStatusBadge } from '../ui/ProposalStatusBadge';
import { Avatar } from '../ui/Avatar';
import { DollarSign, Clock, Mail, CheckCircle2 } from 'lucide-react';

export const ProposalCard = ({ proposal, isProjectOpen, onAccept }) => {
  const freelancer = proposal.freelancer;

  return (
    <div className="py-5 space-y-3">
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
        <div className="flex items-start gap-3">
          <Avatar name={freelancer?.name} size="sm" className="mt-0.5 shrink-0" />
          <div className="space-y-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <ProposalStatusBadge status={proposal.status} />
              <span className="text-xs text-slate-400">
                {new Date(proposal.created_at).toLocaleDateString()}
              </span>
            </div>
            <p className="text-sm font-semibold text-slate-900">{freelancer?.name || 'Freelancer'}</p>
            {freelancer?.email && (
              <p className="text-xs text-slate-400 flex items-center gap-1">
                <Mail className="w-3.5 h-3.5" />
                {freelancer.email}
              </p>
            )}
          </div>
        </div>

        {isProjectOpen && proposal.status === 'PENDING' && (
          <Button
            variant="primary"
            size="sm"
            onClick={() => onAccept(proposal)}
            className="shrink-0"
          >
            <CheckCircle2 className="w-4 h-4" />
            Accept & assign
          </Button>
        )}
      </div>

      <blockquote className="text-sm text-slate-600 bg-slate-50 border border-slate-200 rounded-lg px-4 py-3 leading-relaxed whitespace-pre-line line-clamp-3">
        {proposal.cover_letter}
      </blockquote>

      <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600">
        <span className="flex items-center gap-1 font-semibold text-slate-900">
          <DollarSign className="w-3.5 h-3.5 text-slate-400" />
          ${proposal.bid_amount} USD
        </span>
        <span className="flex items-center gap-1">
          <Clock className="w-3.5 h-3.5 text-slate-400" />
          {proposal.estimated_days} day estimate
        </span>
      </div>
    </div>
  );
};
