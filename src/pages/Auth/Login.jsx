import { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useEntity } from '../../context/EntityContext';
import { errMsg, healthApi, resolveFileUrl } from '../../services/api';
import BrandLogo from '../../components/ui/BrandLogo';
import SocialAuthButtons from '../../components/auth/SocialAuthButtons';
import { ADMIN_PORTAL_URL, IS_ADMIN_PORTAL, isAdminRole } from '../../utils/portal';
import {
  UsersRound,
  Eye,
  EyeOff,
  ArrowRight,
  Sparkles,
  Loader2,
  BadgeCheck,
  ArrowLeft,
  ShieldCheck,
  ExternalLink,
  Lock,
} from 'lucide-react';

export default function Login() {
  const [searchParams] = useSearchParams();
  const entityParam = searchParams.get('entity');
  const modeParam = (searchParams.get('mode') || '').toLowerCase();
  const isOrganizerMode = modeParam === 'organizer';
  const isAdminMode = modeParam === 'admin' || modeParam === 'entity_admin';
  const { selectedEntity, loadEntity, clearEntity, selectEntity } = useEntity();

  const defaultEmail = isOrganizerMode
    ? 'organizer@demo.com'
    : modeParam === 'admin'
    ? 'admin@demo.com'
    : modeParam === 'entity_admin'
    ? 'entityadmin@mitaoe.ac.in'
    : 'member@demo.com';

  const [email, setEmail] = useState(defaultEmail);
  const [password, setPassword] = useState('demo123');
  const [show, setShow] = useState(false);
  const [err, setErr] = useState('');
  const [slowLoading, setSlowLoading] = useState(false);
  const { login, logout, loading } = useAuth();
  const nav = useNavigate();

  useEffect(() => {
    setEmail(defaultEmail);
    setPassword('demo123');
  }, [defaultEmail]);

  useEffect(() => {
    healthApi.check().catch(() => {});
  }, []);

  useEffect(() => {
    if (entityParam && (!selectedEntity || selectedEntity.slug !== entityParam)) {
      loadEntity(entityParam).catch(() => {});
    }
  }, [entityParam, selectedEntity, loadEntity]);

  useEffect(() => {
    let t;
    if (loading) {
      t = setTimeout(() => setSlowLoading(true), 3500);
    } else {
      setSlowLoading(false);
    }
    return () => clearTimeout(t);
  }, [loading]);

  const roleDestination = (role) => {
    if (role === 'admin' || role === 'super_admin') return '/dashboard/admin';
    if (role === 'entity_admin') return '/dashboard/entity-admin';
    if (role === 'organizer') return '/dashboard/organizer';
    if (role === 'leader') return '/dashboard/leader';
    return '/dashboard/member';
  };

  const handle = async (e) => {
    e.preventDefault();
    setErr('');
    try {
      const u = await login(email, password, isAdminMode ? undefined : selectedEntity?._id);
      if (!IS_ADMIN_PORTAL && isAdminRole(u.role)) {
        logout();
        setErr(
          `Admin accounts must sign in through the official TeamMatch Admin Console (${ADMIN_PORTAL_URL}).`
        );
        return;
      }
      if (u.entityId && u.entitySlug && (!selectedEntity || selectedEntity._id !== u.entityId)) {
        selectEntity({
          _id: u.entityId,
          name: u.entityName,
          slug: u.entitySlug,
          category: u.entityCategory,
          logoUrl: u.entityLogoUrl,
          isVerified: u.entityVerified,
        });
      }
      nav(roleDestination(u.role));
    } catch (e) {
      setErr(errMsg(e));
    }
  };

  const demoAccounts = isOrganizerMode
    ? [{ e: 'organizer@demo.com', l: 'Organizer' }]
    : isAdminMode
    ? [
        { e: 'entityadmin@mitaoe.ac.in', l: 'Entity Admin' },
        { e: 'admin@demo.com', l: 'Super Admin' },
      ]
    : [
        { e: 'member@demo.com', l: 'Member' },
        { e: 'leader@demo.com', l: 'Team Leader' },
      ];

  return (
    !IS_ADMIN_PORTAL && isAdminMode ? (
      <div className="min-h-screen bg-[var(--background)] flex items-center justify-center p-6">
        <div className="max-w-md w-full rounded-[28px] bg-[var(--card)] border border-[var(--border)] p-8 text-center space-y-5 shadow-lg">
          <div className="w-14 h-14 rounded-2xl bg-slate-900 text-white dark:bg-indigo-600 mx-auto flex items-center justify-center">
            <Lock className="w-6 h-6" />
          </div>
          <div className="space-y-2">
            <h1 className="text-[22px] font-extrabold tracking-tight">Official Admin Console Moved</h1>
            <p className="text-[13.5px] text-[var(--text-secondary)] leading-relaxed">
              For security isolation, <strong>Entity Admin</strong> and <strong>Super Admin</strong> sign-in is hosted exclusively on the dedicated TeamMatch Admin Console.
            </p>
          </div>
          <a
            href={ADMIN_PORTAL_URL}
            className="w-full py-3 px-5 rounded-full bg-slate-900 dark:bg-indigo-600 text-white font-bold text-[13.5px] inline-flex items-center justify-center gap-2 hover:opacity-95 transition"
          >
            <span>Open Admin Console</span>
            <ExternalLink className="w-4 h-4" />
          </a>
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Back to TeamMatch Public Site
          </Link>
        </div>
      </div>
    ) : (
    <div className="min-h-screen grid lg:grid-cols-2 bg-[var(--background)]">
      {/* Left Brand / Entity Panel */}
      <div className="hidden lg:flex flex-col justify-between p-10 bg-gradient-to-br from-[#6C63FF] via-[#4F46E5] to-[#2563EB] text-white relative overflow-hidden">
        <div className="flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2.5">
            <BrandLogo size="md" wordmarkClassName="text-[18px] text-white" />
          </Link>
          {!isAdminMode && selectedEntity && (
            <button
              type="button"
              onClick={clearEntity}
              className="text-[11px] font-semibold px-3 py-1 rounded-full bg-white/15 hover:bg-white/25 transition cursor-pointer"
            >
              Switch Entity
            </button>
          )}
        </div>

        <div className="space-y-5">
          {!isAdminMode && selectedEntity ? (
            <div className="p-6 rounded-3xl bg-white/10 backdrop-blur-md border border-white/20 space-y-4">
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 rounded-2xl bg-white flex items-center justify-center overflow-hidden shrink-0">
                  {selectedEntity.logoUrl ? (
                    <img src={resolveFileUrl(selectedEntity.logoUrl)} alt={selectedEntity.name} className="w-full h-full object-cover" />
                  ) : (
                    <span className="text-[22px] font-black text-[#6C63FF]">
                      {selectedEntity.name?.slice(0, 2).toUpperCase()}
                    </span>
                  )}
                </div>
                <div>
                  {selectedEntity.isVerified && (
                    <div className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-400/20 border border-emerald-300/30 mb-1">
                      <BadgeCheck className="w-3.5 h-3.5" /> Verified {selectedEntity.category}
                    </div>
                  )}
                  <h2 className="text-[24px] font-extrabold leading-tight">{selectedEntity.name}</h2>
                </div>
              </div>
              <p className="text-white/85 text-[14px]">
                {selectedEntity.tagline || 'Connect. Collaborate. Build Better Teams.'}
              </p>
            </div>
          ) : (
            <div>
              <h1 className="text-[42px] font-extrabold leading-[1.02]">
                Welcome back.
                <br />
                Build faster.
              </h1>
              <p className="mt-4 text-white/80 max-w-[420px]">
                Multi-tenant AI-powered team formation for institutes, companies, and innovation organizations.
              </p>
            </div>
          )}

          <div className="grid grid-cols-3 gap-4 text-center">
            <div className="bg-white/10 backdrop-blur rounded-2xl p-4 border border-white/20">
              <div className="text-[22px] font-bold">95%</div>
              <div className="text-[11px] opacity-80">AI Match</div>
            </div>
            <div className="bg-white/10 backdrop-blur rounded-2xl p-4 border border-white/20">
              <div className="text-[22px] font-bold">Isolated</div>
              <div className="text-[11px] opacity-80">Multi-Tenant</div>
            </div>
            <div className="bg-white/10 backdrop-blur rounded-2xl p-4 border border-white/20">
              <div className="text-[22px] font-bold">Verified</div>
              <div className="text-[11px] opacity-80">OTP &amp; Badges</div>
            </div>
          </div>
        </div>

        <div className="text-[12px] opacity-70">Powered by TeamMatch SaaS Platform</div>
        <div className="absolute -right-20 -bottom-20 w-[400px] h-[400px] bg-white/10 blur-[60px] rounded-full pointer-events-none" />
      </div>

      {/* Right Login Form */}
      <div className="flex items-center justify-center p-6 lg:p-12 bg-[var(--background)]">
        <form onSubmit={handle} className="w-full max-w-[440px] space-y-5">
          <div className="flex items-center justify-between">
            <Link
              to={!isAdminMode && selectedEntity?.slug ? `/entity/${selectedEntity.slug}` : '/'}
              className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              {!isAdminMode && selectedEntity ? `Back to ${selectedEntity.name}` : 'Back to Home'}
            </Link>
            {!isAdminMode && selectedEntity && (
              <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[#6C63FF]/10 text-[#6C63FF]">
                {selectedEntity.name}
              </span>
            )}
          </div>

          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[var(--surface)] border border-[var(--border)] text-[11px] font-semibold tracking-widest uppercase text-[var(--text-secondary)]">
              <Sparkles className="w-3 h-3 text-[#6C63FF]" />
              {isOrganizerMode
                ? 'Organizer Portal'
                : isAdminMode
                ? 'Platform Administration'
                : selectedEntity?.category === 'institute'
                ? 'Student & Campus Login'
                : selectedEntity?.category === 'company'
                ? 'Employee Workspace Login'
                : 'Member & Team Leader Login'}
            </div>
            <h2 className="mt-3 text-[28px] font-extrabold tracking-tight text-[var(--text-primary)]">
              {isOrganizerMode
                ? 'Organizer Login'
                : modeParam === 'entity_admin'
                ? 'Entity Admin Login'
                : modeParam === 'admin'
                ? 'Super Admin Login'
                : 'Login to your account'}
            </h2>
            <p className="text-[13px] text-[var(--text-secondary)]">
              Quick demo access (password: <b className="text-[var(--text-primary)]">demo123</b>)
            </p>
          </div>

          {/* Unstop-style Social Login (Member & Team Leader only) */}
          {!isAdminMode && !isOrganizerMode && (
            <SocialAuthButtons
              entityId={selectedEntity?._id}
              role={email === 'leader@demo.com' ? 'leader' : 'member'}
              onSuccess={(u) => {
                if (u?.pendingApproval) {
                  setErr(u.message || 'Your registration is pending Entity Admin approval.');
                  return;
                }
                if (u?.isNewUser) {
                  nav('/dashboard/profile?onboarding=1');
                  return;
                }
                nav(roleDestination(u.role));
              }}
            />
          )}

          {/* Demo Account Quick Switchers */}
          <div className="flex flex-wrap gap-2">
            {demoAccounts.map((b) => (
              <button
                key={b.e}
                type="button"
                onClick={() => {
                  setEmail(b.e);
                  setPassword('demo123');
                }}
                className={`px-3 py-2 rounded-full border text-[11.5px] font-semibold transition cursor-pointer flex items-center gap-1 ${
                  email === b.e
                    ? 'bg-[var(--text-primary)] text-[var(--background)] border-[var(--text-primary)]'
                    : 'bg-[var(--card)] text-[var(--text-primary)] border-[var(--border)] hover:bg-[var(--surface)]'
                }`}
              >
                {b.l === 'Super Admin' && <ShieldCheck className="w-3 h-3 text-[#6C63FF]" />}
                {b.l}
              </button>
            ))}
          </div>

          <div className="space-y-4">
            <div>
              <label className="text-[12px] font-semibold text-[var(--text-primary)]">
                Personal or Official Email
              </label>
              <input
                required
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@domain.com"
                className="mt-1 w-full px-4 py-3 rounded-xl border border-[var(--border)] bg-[var(--card)] text-[var(--text-primary)] outline-none placeholder:text-[var(--text-secondary)] focus:ring-2 focus:ring-[#6C63FF]/20"
              />
            </div>
            <div>
              <label className="text-[12px] font-semibold text-[var(--text-primary)]">Password</label>
              <div className="mt-1 relative">
                <input
                  required
                  type={show ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-4 py-3 pr-10 rounded-xl border border-[var(--border)] bg-[var(--card)] text-[var(--text-primary)] outline-none placeholder:text-[var(--text-secondary)]"
                />
                <button
                  type="button"
                  onClick={() => setShow(!show)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-secondary)] cursor-pointer"
                >
                  {show ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
          </div>

          {slowLoading && !err && (
            <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-[12.5px] text-amber-700 dark:text-amber-300 flex items-start gap-2.5">
              <Loader2 className="w-4 h-4 animate-spin shrink-0 mt-0.5" />
              <div>
                <div className="font-semibold">Waking up cloud server...</div>
                <div className="text-[11.5px] opacity-90 mt-0.5">
                  Please wait while the server establishes connection...
                </div>
              </div>
            </div>
          )}

          {err && (
            <div className="p-3.5 rounded-xl bg-red-500/10 border border-red-500/20 text-[13px] text-red-600 dark:text-red-400 space-y-2">
              <div>{err}</div>
            </div>
          )}

          <button
            disabled={loading}
            className="w-full py-3.5 rounded-full bg-[var(--text-primary)] text-[var(--background)] font-semibold flex items-center justify-center gap-2 disabled:opacity-50 hover:opacity-90 cursor-pointer"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                {slowLoading ? 'Connecting...' : 'Signing in...'}
              </>
            ) : (
              <>
                Sign in <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>

          {!isAdminMode && !isOrganizerMode && (
            <div className="text-center text-[13px] text-[var(--text-secondary)]">
              New to {selectedEntity ? selectedEntity.name : 'TeamMatch'}?{' '}
              <Link
                to={selectedEntity?.slug ? `/register?entity=${selectedEntity.slug}` : '/'}
                className="font-semibold text-[var(--text-primary)] underline"
              >
                {selectedEntity ? 'Create Account' : 'Select Your Entity to Sign Up'}
              </Link>
            </div>
          )}

          <p className="text-center text-[11px] text-[var(--text-secondary)] leading-relaxed">
            By signing in, you agree to TeamMatch&apos;s Terms of Service and Privacy Policy.
          </p>
        </form>
      </div>
    </div>
    )
  );
}
