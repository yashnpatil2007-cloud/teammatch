import { useState, useEffect } from 'react';
import { Modal } from './Modal';
import { Avatar } from './Avatar';
import UserProfileModal from './UserProfileModal';
import { teamApi, errMsg } from '../../services/api';
import {
  CheckCircle2,
  Clock,
  Users,
  ShieldCheck,
  ExternalLink,
  Code2,
  Globe,
  FileText,
  Target,
  AlertCircle,
  Lock,
  Crown,
} from 'lucide-react';

function ProgressBar({ label, value, color = 'from-[#6C63FF] to-[#0A66C2]', subtitle }) {
  const pct = Math.min(100, Math.max(0, Number(value) || 0));
  return (
    <div className="p-3.5 rounded-xl bg-[var(--surface)] border border-[var(--border)] space-y-2">
      <div className="flex items-center justify-between text-[12px]">
        <span className="font-bold text-[var(--text-primary)]">{label}</span>
        <span className="font-extrabold text-[#6C63FF]">{pct}%</span>
      </div>
      <div className="h-2 rounded-full bg-[var(--border)]/70 overflow-hidden">
        <div
          className={`h-full rounded-full bg-gradient-to-r ${color} transition-all duration-300`}
          style={{ width: `${pct}%` }}
        />
      </div>
      {subtitle && <div className="text-[11px] text-[var(--text-secondary)]">{subtitle}</div>}
    </div>
  );
}

export default function TeamProgressModal({ open, onClose, teamId, teamName = '' }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState('');
  const [profileUserId, setProfileUserId] = useState(null);

  useEffect(() => {
    if (!open || !teamId) return;
    let active = true;
    setLoading(true);
    setErr('');
    setData(null);
    teamApi
      .progress(teamId)
      .then((res) => {
        if (active) setData(res);
      })
      .catch((e) => {
        if (active) setErr(errMsg(e));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [open, teamId]);

  const team = data?.team;
  const problem = data?.problem;
  const metrics = data?.metrics || {};
  const milestones = data?.milestones || [];
  const submission = data?.submission;

  return (
    <>
      <Modal
        open={open}
        onClose={onClose}
        wide
        title={`Team Progress — ${team?.name || teamName || 'Team'}`}
        subtitle={problem ? `Track: ${problem.title}` : 'Read-only progress summary for organizers.'}
      >
        {loading && (
          <div className="py-12 text-center text-[13px] text-[var(--text-secondary)]">
            Loading team progress...
          </div>
        )}

        {!loading && err && (
          <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-[13px] text-red-600 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{err}</span>
          </div>
        )}

        {!loading && !err && team && (
          <div className="space-y-5 max-h-[68vh] overflow-y-auto pr-1">
            {/* Privacy Notice */}
            <div className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-[#0A66C2]/8 border border-[#0A66C2]/20 text-[11.5px] text-[var(--text-secondary)]">
              <Lock className="w-3.5 h-3.5 text-[#0A66C2] shrink-0" />
              <span>
                Showing read-only progress metrics only. Private team chat messages, invites, and draft notes remain hidden to protect team privacy.
              </span>
            </div>

            {/* Header Status Strip */}
            <div className="flex flex-wrap items-center gap-2 text-[11.5px]">
              <span className="px-2.5 py-1 rounded-full bg-[#6C63FF]/10 text-[#6C63FF] font-bold uppercase">
                Status: {team.status}
              </span>
              <span className="px-2.5 py-1 rounded-full bg-[var(--surface)] border border-[var(--border)] font-semibold">
                <Users className="w-3 h-3 inline mr-1" />
                {team.members?.length || 0} / {team.maxSize || 5} Members
              </span>
              {problem?.category && (
                <span className="px-2.5 py-1 rounded-full bg-[var(--surface)] border border-[var(--border)] font-semibold">
                  {problem.category}
                </span>
              )}
              {team.inviteCode && (
                <span className="px-2.5 py-1 rounded-full bg-[var(--surface)] border border-[var(--border)] font-mono font-bold">
                  Code: {team.inviteCode}
                </span>
              )}
            </div>

            {/* Progress Bars Grid */}
            <div className="grid sm:grid-cols-2 gap-3">
              <ProgressBar
                label="Task Completion"
                value={metrics.completionRate}
                subtitle={`${metrics.completedTasks || 0} completed • ${metrics.inProgressTasks || 0} in progress • ${metrics.todoTasks || 0} to do`}
              />
              <ProgressBar
                label="Milestones Done"
                value={metrics.milestoneRate}
                color="from-emerald-500 to-teal-500"
                subtitle={`${metrics.completedMilestones || 0} of ${metrics.totalMilestones || 0} milestones completed`}
              />
              <ProgressBar
                label="AI Skill Coverage"
                value={metrics.skillCoverage}
                color="from-amber-500 to-orange-500"
                subtitle="Coverage against required track skills"
              />
              <ProgressBar
                label="Team Balance Score"
                value={metrics.balanceScore}
                color="from-sky-500 to-indigo-500"
                subtitle="Role & strength balance across members"
              />
            </div>

            {/* Submission Status */}
            <div className="p-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="font-extrabold text-[13.5px] flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-emerald-600" /> Final Submission Status
                </h4>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[10.5px] font-bold uppercase ${
                    submission
                      ? submission.status === 'approved'
                        ? 'bg-emerald-500/15 text-emerald-700'
                        : 'bg-[#0A66C2]/15 text-[#0A66C2]'
                      : 'bg-zinc-500/15 text-zinc-600'
                  }`}
                >
                  {submission ? submission.status : 'Not Submitted Yet'}
                </span>
              </div>

              {submission ? (
                <div className="space-y-2 text-[12.5px]">
                  <div className="font-bold text-[var(--text-primary)]">{submission.title}</div>
                  {submission.score !== null && submission.score !== undefined && (
                    <div className="text-[12px] text-amber-600 font-bold">Judge Score: {submission.score} / 100</div>
                  )}
                  <div className="flex flex-wrap gap-2 pt-1">
                    {submission.githubUrl && (
                      <a
                        href={submission.githubUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--card)] border border-[var(--border)] text-[11.5px] font-bold hover:border-[#6C63FF]/50"
                      >
                        <Code2 className="w-3.5 h-3.5" /> GitHub <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                    {submission.demoUrl && (
                      <a
                        href={submission.demoUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--card)] border border-[var(--border)] text-[11.5px] font-bold hover:border-[#6C63FF]/50"
                      >
                        <Globe className="w-3.5 h-3.5" /> Live Demo <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                    {submission.presentationUrl && (
                      <a
                        href={submission.presentationUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--card)] border border-[var(--border)] text-[11.5px] font-bold hover:border-[#6C63FF]/50"
                      >
                        <FileText className="w-3.5 h-3.5" /> Presentation <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                </div>
              ) : (
                <p className="text-[12px] text-[var(--text-secondary)]">
                  This team has not submitted their final project deliverables yet.
                </p>
              )}
            </div>

            {/* Milestones Checklist */}
            <div className="space-y-2.5">
              <h4 className="font-extrabold text-[13.5px] flex items-center gap-1.5">
                <Target className="w-4 h-4 text-[#6C63FF]" /> Milestones ({milestones.length})
              </h4>
              {milestones.length === 0 ? (
                <div className="p-3.5 rounded-xl border border-dashed border-[var(--border)] text-[12px] text-[var(--text-secondary)] text-center">
                  No milestones created by this team yet.
                </div>
              ) : (
                <div className="space-y-1.5">
                  {milestones.map((m, idx) => {
                    const done = String(m.status).toLowerCase() === 'completed';
                    return (
                      <div
                        key={m._id || idx}
                        className="flex items-center justify-between gap-3 p-3 rounded-xl border border-[var(--border)] bg-[var(--card)] text-[12.5px]"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          {done ? (
                            <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                          ) : (
                            <Clock className="w-4 h-4 text-amber-500 shrink-0" />
                          )}
                          <span className={`truncate font-semibold ${done ? 'line-through text-[var(--text-secondary)]' : ''}`}>
                            {m.title}
                          </span>
                        </div>
                        <span className={`text-[10.5px] font-bold uppercase px-2 py-0.5 rounded-full ${
                          done ? 'bg-emerald-500/15 text-emerald-700' : 'bg-amber-500/15 text-amber-700'
                        }`}>
                          {m.status}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Team Roster (Clickable Member Profiles) */}
            <div className="space-y-2.5">
              <h4 className="font-extrabold text-[13.5px] flex items-center gap-1.5">
                <Users className="w-4 h-4 text-[#0A66C2]" /> Team Members ({team.members?.length || 0})
              </h4>
              <div className="grid sm:grid-cols-2 gap-2.5">
                {(team.members || []).map((m) => {
                  const isLeader = String(m._id) === String(team.leader?._id);
                  return (
                    <button
                      key={m._id}
                      type="button"
                      onClick={() => setProfileUserId(m._id)}
                      className="flex items-center gap-3 p-3 rounded-xl border border-[var(--border)] bg-[var(--card)] hover:border-[#6C63FF]/50 text-left transition cursor-pointer"
                    >
                      <Avatar user={m} size="sm" />
                      <div className="min-w-0 flex-1">
                        <div className="font-bold text-[12.5px] flex items-center gap-1.5 truncate">
                          <span className="truncate">{m.name}</span>
                          {isLeader && <Crown className="w-3.5 h-3.5 text-amber-500 shrink-0" title="Team Leader" />}
                        </div>
                        <div className="text-[11px] text-[var(--text-secondary)] truncate">{m.email}</div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </Modal>

      <UserProfileModal
        open={!!profileUserId}
        userId={profileUserId}
        onClose={() => setProfileUserId(null)}
      />
    </>
  );
}
