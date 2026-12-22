import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { errMsg, healthApi } from '../../services/api';
import BrandLogo from '../../components/ui/BrandLogo';
import { setPageSeo } from '../../utils/seo';
import { PUBLIC_SITE_URL, isAdminRole } from '../../utils/portal';
import {
  ShieldCheck,
  Building2,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  Loader2,
  Sun,
  Moon,
  CheckCircle2,
  Activity,
  ExternalLink,
  AlertTriangle,
  KeyRound,
} from 'lucide-react';

export default function AdminPortalLogin() {
  const navigate = useNavigate();
  const { isDark, toggle } = useTheme();
  const { login, logout, user, isAuthenticated, loading } = useAuth();

  const [portalRole, setPortalRole] = useState('entity_admin'); // 'entity_admin' | 'super_admin'
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [err, setErr] = useState('');
  const [slowLoading, setSlowLoading] = useState(false);

  useEffect(() => {
    setPageSeo({
      title: 'TeamMatch Admin Console — Official Management Portal',
      description:
        'Authorized Entity Admin and Super Admin console for TeamMatch multi-tenant governance, approvals, analytics, and audit logs.',
    });
    healthApi.check().catch(() => {});
  }, []);

  useEffect(() => {
    if (isAuthenticated && user && isAdminRole(user.role)) {
      navigate(user.role === 'entity_admin' ? '/dashboard/entity-admin' : '/dashboard/admin', {
        replace: true,
      });
    }
  }, [isAuthenticated, user, navigate]);

  useEffect(() => {
    let t;
    if (loading) t = setTimeout(() => setSlowLoading(true), 3500);
    else setSlowLoading(false);
    return () => clearTimeout(t);
  }, [loading]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErr('');
    try {
      const signedIn = await login(email.trim(), password, undefined);
      if (!isAdminRole(signedIn?.role)) {
        logout();
        setErr(
          'Access denied. This official console is restricted strictly to authorized Entity Admins and Super Admins. Participants and Organizers must sign in via the public TeamMatch portal.'
        );
        return;
      }
      navigate(
        signedIn.role === 'entity_admin' ? '/dashboard/entity-admin' : '/dashboard/admin',
        { replace: true }
      );
    } catch (ex) {
      setErr(errMsg(ex));
    }
  };

  return (
    <div className="min-h-screen bg-[var(--background)] text-[var(--text-primary)] grid lg:grid-cols-[1.08fr_1fr]">
      {/* Left Enterprise Security & Governance Panel */}
      <aside className="hidden lg:flex flex-col justify-between p-10 xl:p-14 bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950 text-white relative overflow-hidden">
        <div className="absolute -top-32 -right-32 w-[480px] h-[480px] rounded-full bg-indigo-600/20 blur-[90px] pointer-events-none" />
        <div className="absolute -bottom-32 -left-24 w-[420px] h-[420px] rounded-full bg-sky-500/15 blur-[90px] pointer-events-none" />

        <div className="relative z-10 flex items-center justify-between">
          <BrandLogo size="md" wordmarkClassName="text-[20px] text-white" badge="Console" />
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-400/25 text-emerald-300 text-[11px] font-bold uppercase tracking-wider">
            <Lock className="w-3 h-3" /> Restricted Portal
          </span>
        </div>

        <div className="relative z-10 space-y-6 max-w-lg">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-[11.5px] font-semibold text-indigo-200">
            <ShieldCheck className="w-3.5 h-3.5 text-indigo-300" />
            Official TeamMatch Administration
          </div>

          <h1 className="text-[38px] xl:text-[42px] font-extrabold tracking-tight leading-[1.08]">
            Centralized Governance for Multi-Tenant Workspaces.
          </h1>

          <p className="text-[14.5px] text-slate-300 leading-relaxed">
            Dedicated management console for verified{' '}
            <strong className="text-white">Entity Administrators</strong> and{' '}
            <strong className="text-white">TeamMatch Super Admins</strong>. Separated from the public student &amp; hackathon platform for stronger operational security.
          </p>

          <div className="space-y-3 pt-2">
            {[
              {
                icon: Building2,
                title: 'Multi-Tenant Entity Isolation',
                desc: 'Manage colleges, companies & organizations with strict tenant boundaries.',
              },
              {
                icon: CheckCircle2,
                title: 'Approval & Verification Workflows',
                desc: 'Review entity requests, registration policies, and approved email domains.',
              },
              {
                icon: Activity,
                title: 'Live Analytics & Audit Logs',
                desc: 'Track platform-wide participation, exports, and administrative actions.',
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="flex items-start gap-3.5 p-3.5 rounded-2xl bg-white/5 border border-white/10"
                >
                  <div className="w-9 h-9 rounded-xl bg-indigo-500/20 text-indigo-300 flex items-center justify-center shrink-0">
                    <Icon className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-[13px] font-bold text-white">{item.title}</div>
                    <div className="text-[12px] text-slate-400 leading-snug">{item.desc}</div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="relative z-10 flex items-center justify-between text-[12px] text-slate-400 pt-6 border-t border-white/10">
          <span>© 2026 TeamMatch Admin Console</span>
          <a
            href={PUBLIC_SITE_URL}
            className="inline-flex items-center gap-1 text-indigo-300 hover:text-white font-semibold transition"
          >
            Public Platform <ExternalLink className="w-3 h-3" />
          </a>
        </div>
      </aside>

      {/* Right Official Sign-In Panel */}
      <main className="flex flex-col justify-between p-6 sm:p-10 lg:p-14">
        <div className="flex items-center justify-between">
          <div className="lg:hidden">
            <BrandLogo size="sm" wordmarkClassName="text-[17px]" badge="Console" />
          </div>
          <div className="hidden lg:block text-[11.5px] font-bold uppercase tracking-widest text-[var(--text-secondary)]">
            Official Admin Gateway
          </div>
          <button
            type="button"
            onClick={toggle}
            className="w-9 h-9 rounded-full border border-[var(--border)] bg-[var(--card)] flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
            title="Toggle theme"
          >
            {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>

        <div className="w-full max-w-[420px] mx-auto py-8 space-y-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-600 dark:text-indigo-400 text-[11px] font-bold uppercase tracking-wider">
              <KeyRound className="w-3 h-3" />
              {portalRole === 'entity_admin' ? 'Entity Administration' : 'Platform Super Admin'}
            </div>
            <h2 className="text-[28px] font-extrabold tracking-tight">
              {portalRole === 'entity_admin' ? 'Entity Admin Sign In' : 'Super Admin Sign In'}
            </h2>
            <p className="text-[13px] text-[var(--text-secondary)]">
              Enter your authorized administrator credentials to access the console.
            </p>
          </div>

          {/* Role Toggle */}
          <div className="grid grid-cols-2 p-1 rounded-2xl bg-[var(--surface)] border border-[var(--border)]">
            <button
              type="button"
              onClick={() => {
                setPortalRole('entity_admin');
                setErr('');
              }}
              className={`py-2.5 px-3 rounded-xl text-[12.5px] font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${
                portalRole === 'entity_admin'
                  ? 'bg-[var(--card)] text-[var(--text-primary)] shadow-sm border border-[var(--border)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Building2 className="w-3.5 h-3.5 text-indigo-500" />
              Entity Admin
            </button>
            <button
              type="button"
              onClick={() => {
                setPortalRole('super_admin');
                setErr('');
              }}
              className={`py-2.5 px-3 rounded-xl text-[12.5px] font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${
                portalRole === 'super_admin'
                  ? 'bg-[var(--card)] text-[var(--text-primary)] shadow-sm border border-[var(--border)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
              Super Admin
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-[12px] font-bold text-[var(--text-primary)] mb-1.5">
                Administrator Email
              </label>
              <input
                required
                type="email"
                autoComplete="username"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={
                  portalRole === 'entity_admin'
                    ? 'entityadmin@yourinstitution.edu'
                    : 'aiteammatch@gmail.com'
                }
                className="w-full px-4 py-3 rounded-xl border border-[var(--border)] bg-[var(--card)] text-[13.5px] outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/15"
              />
            </div>

            <div>
              <label className="block text-[12px] font-bold text-[var(--text-primary)] mb-1.5">
                Password
              </label>
              <div className="relative">
                <input
                  required
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full px-4 py-3 pr-11 rounded-xl border border-[var(--border)] bg-[var(--card)] text-[13.5px] outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/15"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                  aria-label="Toggle password visibility"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {slowLoading && !err && (
              <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-[12px] text-amber-700 dark:text-amber-300 flex items-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                <span>Establishing secure connection to TeamMatch API...</span>
              </div>
            )}

            {err && (
              <div className="p-3.5 rounded-xl bg-red-500/10 border border-red-500/25 text-[12.5px] text-red-600 dark:text-red-400 flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{err}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 rounded-xl bg-slate-900 dark:bg-indigo-600 hover:bg-slate-800 dark:hover:bg-indigo-500 text-white font-bold text-[14px] flex items-center justify-center gap-2 transition disabled:opacity-50 cursor-pointer shadow-sm"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Verifying credentials...</span>
                </>
              ) : (
                <>
                  <Lock className="w-4 h-4" />
                  <span>Sign In to Admin Console</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          <div className="p-3.5 rounded-xl bg-[var(--surface)] border border-[var(--border)] text-[11.5px] text-[var(--text-secondary)] flex items-start gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
            <span>
              All administrative logins and configuration changes are server-verified via JWT + RBAC and recorded in platform audit logs.
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 text-[12px] text-[var(--text-secondary)] border-t border-[var(--border)] pt-4">
          <a href={PUBLIC_SITE_URL} className="font-semibold hover:text-[var(--text-primary)] inline-flex items-center gap-1">
            ← Go to Public TeamMatch Portal
          </a>
          <a href="mailto:aiteammatch@gmail.com" className="hover:text-[var(--text-primary)]">
            Support: aiteammatch@gmail.com
          </a>
        </div>
      </main>
    </div>
  );
}
