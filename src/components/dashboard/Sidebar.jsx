import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  FileText,
  UsersRound,
  Brain,
  Trophy,
  Star,
  Shield,
  GraduationCap,
  Award,
  Search,
  PlusCircle,
  X,
  UserCheck,
  Settings,
  FileCheck,
  Scale,
  Send,
  Inbox,
  Briefcase,
  CheckSquare,
  Building2,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import BrandLogo from '../ui/BrandLogo';

const adminNav = [
  { label: 'Dashboard', icon: LayoutDashboard, to: '/dashboard/admin' },
  { label: 'Entities & Tenants', icon: Building2, to: '/dashboard/admin/entities' },
  { label: 'User Management', icon: Shield, to: '/dashboard/admin/users' },
  { label: 'Organizers', icon: UserCheck, to: '/dashboard/admin/organizers' },
  { label: 'Team Monitoring', icon: UsersRound, to: '/dashboard/admin/teams' },
  { label: 'Competitions', icon: Trophy, to: '/dashboard/admin/competitions' },
  { label: 'Problem Statements', icon: FileText, to: '/dashboard/admin/problems' },
  { label: 'Project Submissions', icon: FileCheck, to: '/dashboard/admin/submissions' },
  { label: 'Certificates', icon: Award, to: '/dashboard/admin/certificates' },
  { label: 'Assessments', icon: Brain, to: '/dashboard/admin/quizzes' },
  { label: 'Platform Settings', icon: Settings, to: '/dashboard/admin/settings' },
  { label: 'Leaderboard', icon: Trophy, to: '/dashboard/leaderboard' },
];

const roleNav = {
  organizer: [
    { label: 'Dashboard', icon: LayoutDashboard, to: '/dashboard/organizer' },
    { label: 'Competitions', icon: Trophy, to: '/dashboard/organizer/competitions' },
    { label: 'Create Competition', icon: PlusCircle, to: '/dashboard/organizer/create-competition' },
    { label: 'Problem Statements', icon: FileText, to: '/dashboard/organizer/problems' },
    { label: 'AI Analyzer', icon: Brain, to: '/dashboard/organizer/analyzer' },
    { label: 'Participating Teams', icon: UsersRound, to: '/dashboard/organizer/teams' },
    { label: 'Submissions', icon: FileCheck, to: '/dashboard/organizer/submissions' },
    { label: 'Judging', icon: Scale, to: '/dashboard/organizer/judging' },
    { label: 'Results', icon: Award, to: '/dashboard/organizer/results' },
    { label: 'Leaderboard', icon: Trophy, to: '/dashboard/leaderboard' },
  ],
  leader: [
    { label: 'Dashboard', icon: LayoutDashboard, to: '/dashboard/leader' },
    { label: 'Create Team', icon: PlusCircle, to: '/dashboard/leader/create' },
    { label: 'My Teams', icon: UsersRound, to: '/dashboard/leader/teams' },
    { label: 'Find Members', icon: Search, to: '/dashboard/matching' },
    { label: 'Team Strength', icon: Star, to: '/dashboard/strength' },
    { label: 'Invitations', icon: Send, to: '/dashboard/leader/invitations' },
    { label: 'Join Requests', icon: Inbox, to: '/dashboard/leader/requests' },
    { label: 'Workspace', icon: Briefcase, to: '/dashboard/leader/workspace' },
    { label: 'Tasks', icon: CheckSquare, to: '/dashboard/leader/tasks' },
    { label: 'Submissions', icon: FileCheck, to: '/dashboard/leader/submissions' },
    { label: 'Assessments', icon: Brain, to: '/dashboard/member/quizzes' },
    { label: 'Reviews', icon: Star, to: '/dashboard/reviews' },
    { label: 'Leaderboard', icon: Trophy, to: '/dashboard/leaderboard' },
  ],
  member: [
    { label: 'Dashboard', icon: LayoutDashboard, to: '/dashboard/member' },
    { label: 'Find Teams', icon: Search, to: '/dashboard/teams' },
    { label: 'My Teams', icon: UsersRound, to: '/dashboard/member/my-teams' },
    { label: 'Invitations', icon: Inbox, to: '/dashboard/member/invitations' },
    { label: 'Join Requests', icon: Send, to: '/dashboard/member/requests' },
    { label: 'Workspace', icon: Briefcase, to: '/dashboard/member/workspace' },
    { label: 'My Tasks', icon: CheckSquare, to: '/dashboard/member/tasks' },
    { label: 'Assessments', icon: Brain, to: '/dashboard/member/quizzes' },
    { label: 'Profile', icon: GraduationCap, to: '/dashboard/member/profile' },
    { label: 'Reviews', icon: Star, to: '/dashboard/reviews' },
    { label: 'Leaderboard', icon: Trophy, to: '/dashboard/leaderboard' },
  ],
  entity_admin: [
    { label: 'Entity Dashboard', icon: LayoutDashboard, to: '/dashboard/entity-admin' },
    { label: 'Pending Approvals', icon: UserCheck, to: '/dashboard/entity-admin/approvals' },
    { label: 'Entity Users', icon: UsersRound, to: '/dashboard/entity-admin/users' },
    { label: 'Entity Settings', icon: Settings, to: '/dashboard/entity-admin/settings' },
    { label: 'Team Strength', icon: Star, to: '/dashboard/strength' },
    { label: 'Leaderboard', icon: Trophy, to: '/dashboard/leaderboard' },
  ],
  admin: adminNav,
  super_admin: adminNav,
};

export default function Sidebar({ mobileOpen, onCloseMobile }) {
  const { user } = useAuth();
  const role = user?.role || 'member';
  const nav = roleNav[role] || roleNav.member;
  const roleLabel =
    role === 'admin' || role === 'super_admin'
      ? 'SUPER ADMIN'
      : role === 'entity_admin'
      ? 'ENTITY ADMIN'
      : role;

  const content = (
    <div className="flex h-full w-[260px] flex-col bg-[var(--card)] border-r border-[var(--border)]">
      <div className="min-h-[68px] flex items-center justify-between gap-2 px-5 py-3 border-b border-[var(--border)]">
        <div className="flex items-center gap-2.5 min-w-0">
          <BrandLogo size="md" showWordmark={false} />
          <div className="min-w-0">
            <div className="font-extrabold text-[16px] leading-tight text-[var(--text-primary)]">TeamMatch</div>
            <div className="mt-0.5 inline-flex items-center text-[9px] font-bold px-2 py-0.5 rounded-full bg-[var(--text-primary)] text-[var(--background)] uppercase tracking-wider">
              {roleLabel}
            </div>
          </div>
        </div>
        {onCloseMobile && (
          <button
            onClick={onCloseMobile}
            className="lg:hidden ml-1 p-1 rounded-lg text-[var(--text-secondary)] hover:bg-[var(--surface)]"
            aria-label="Close menu"
          >
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      {user?.entityName && (
        <div className="mx-4 mt-3 px-3 py-2 rounded-xl bg-[#6C63FF]/10 border border-[#6C63FF]/20 flex items-center gap-2">
          <Building2 className="w-3.5 h-3.5 text-[#6C63FF] shrink-0" />
          <div className="min-w-0">
            <div className="text-[11px] font-bold text-[var(--text-primary)] truncate">{user.entityName}</div>
            <div className="text-[9.5px] uppercase tracking-wider text-[#6C63FF] font-semibold">
              {user.entityCategory || 'Tenant Workspace'}
            </div>
          </div>
        </div>
      )}

      <nav className="p-4 space-y-1 flex-1 overflow-y-auto">
        {nav.map(item => (
          <NavLink
            key={item.to}
            to={item.to}
            end={['/dashboard/organizer', '/dashboard/leader', '/dashboard/member', '/dashboard/admin', '/dashboard/entity-admin'].includes(item.to)}
            onClick={() => onCloseMobile && onCloseMobile()}
            className={({isActive})=> `flex items-center gap-3 px-3 py-2.5 rounded-xl text-[13px] font-medium ${isActive?'bg-[var(--text-primary)] text-[var(--background)]':'text-[var(--text-secondary)] hover:bg-[var(--surface)] hover:text-[var(--text-primary)]'}`}>
            <item.icon className="w-4 h-4" /> {item.label}
          </NavLink>
        ))}
      </nav>

      <div className="p-4 border-t border-[var(--border)]">
        <div className="rounded-2xl bg-gradient-to-br from-[var(--accent)] to-[#60A5FA] p-4 text-white">
          <div className="text-[13px] font-bold">Need a hand?</div>
          <div className="text-[11px] opacity-90">Explore the leaderboard or revisit the home page.</div>
          <NavLink
            to="/dashboard/leaderboard"
            onClick={() => onCloseMobile && onCloseMobile()}
            className="mt-3 w-full py-2 rounded-full bg-[var(--card)] text-[var(--text-primary)] border border-[var(--border)] text-[12px] font-semibold flex items-center justify-center hover:bg-[var(--surface)]"
          >
            Leaderboard
          </NavLink>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop permanent sidebar */}
      <aside className="hidden lg:flex w-[260px] shrink-0 min-h-screen sticky top-0">
        {content}
      </aside>

      {/* Mobile drawer with backdrop */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-xs transition-opacity"
            onClick={onCloseMobile}
          />
          <div className="relative flex-1 flex flex-col max-w-[260px] w-full bg-[var(--card)] shadow-2xl z-10">
            {content}
          </div>
        </div>
      )}
    </>
  );
}
