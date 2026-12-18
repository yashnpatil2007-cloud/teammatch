import { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useEntity } from '../../context/EntityContext';
import { authApi, errMsg, healthApi, resolveFileUrl } from '../../services/api';
import BrandLogo from '../../components/ui/BrandLogo';
import ImageUpload from '../../components/ui/ImageUpload';
import {
  UsersRound,
  Sparkles,
  ArrowRight,
  ArrowLeft,
  Loader2,
  BadgeCheck,
  Mail,
  CheckCircle2,
  ShieldCheck,
  Clock,
  KeyRound,
  Building2,
  GraduationCap,
  Globe,
} from 'lucide-react';

export default function Register() {
  const [searchParams] = useSearchParams();
  const entityParam = searchParams.get('entity');
  const { selectedEntity, loadEntity } = useEntity();
  const { register, loading } = useAuth();
  const nav = useNavigate();

  const [entityLoading, setEntityLoading] = useState(false);

  const [form, setForm] = useState({
    name: '',
    email: '',
    mobile: '',
    password: '',
    confirmPassword: '',
    role: 'member',
    avatar: '',
    github: '',
    // Official email (optional unless policy === 'official_email_required')
    officialEmail: '',
    // Institute fields
    department: '',
    course: '',
    academicYear: '2025-26',
    studyYear: '3rd Year',
    division: '',
    studentId: '',
    // Company fields
    designation: '',
    workExperience: '',
    skillsText: '',
    // Organization fields
    functionalArea: '',
    interestsText: '',
  });

  // OTP State
  const [otpInput, setOtpInput] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [otpBusy, setOtpBusy] = useState(false);
  const [otpVerified, setOtpVerified] = useState(false);
  const [otpToken, setOtpToken] = useState('');
  const [devOtpHint, setDevOtpHint] = useState('');
  const [otpMsg, setOtpMsg] = useState('');
  const [otpErr, setOtpErr] = useState('');

  const [err, setErr] = useState('');
  const [pendingApprovalState, setPendingApprovalState] = useState(null);

  useEffect(() => {
    healthApi.check().catch(() => {});
  }, []);

  useEffect(() => {
    if (entityParam && (!selectedEntity || selectedEntity.slug !== entityParam)) {
      setEntityLoading(true);
      loadEntity(entityParam)
        .catch(() => {})
        .finally(() => setEntityLoading(false));
    }
  }, [entityParam, selectedEntity, loadEntity]);

  const setField = (key) => (e) => {
    const val = e.target.value;
    setForm((prev) => ({ ...prev, [key]: val }));
    if (key === 'officialEmail') {
      setOtpVerified(false);
      setOtpToken('');
      setOtpSent(false);
      setOtpInput('');
      setDevOtpHint('');
      setOtpMsg('');
      setOtpErr('');
    }
  };

  // If no entity selected, prompt user to pick Category -> Entity first
  if (!entityLoading && !selectedEntity) {
    return (
      <div className="min-h-screen bg-[var(--background)] flex items-center justify-center p-6">
        <div className="max-w-lg w-full rounded-[28px] bg-[var(--card)] border border-[var(--border)] p-8 text-center space-y-5 shadow-lg">
          <div className="w-14 h-14 rounded-2xl bg-[#6C63FF]/10 text-[#6C63FF] mx-auto flex items-center justify-center">
            <UsersRound className="w-7 h-7" />
          </div>
          <h2 className="text-[24px] font-extrabold">Select Your Organization, Institute, or Company First</h2>
          <p className="text-[13.5px] text-[var(--text-secondary)]">
            TeamMatch uses multi-tenant workspaces. Choose your category to find and verify your institution or company before creating an account.
          </p>
          <div className="grid grid-cols-3 gap-3 pt-2">
            <Link to="/explore/organization" className="p-3.5 rounded-2xl border border-[var(--border)] hover:border-[#6C63FF] bg-[var(--surface)] text-center space-y-1 transition">
              <Globe className="w-5 h-5 mx-auto text-violet-600" />
              <div className="text-[12px] font-bold">Organization</div>
            </Link>
            <Link to="/explore/institute" className="p-3.5 rounded-2xl border border-[var(--border)] hover:border-[#6C63FF] bg-[var(--surface)] text-center space-y-1 transition">
              <GraduationCap className="w-5 h-5 mx-auto text-blue-600" />
              <div className="text-[12px] font-bold">Institute</div>
            </Link>
            <Link to="/explore/company" className="p-3.5 rounded-2xl border border-[var(--border)] hover:border-[#6C63FF] bg-[var(--surface)] text-center space-y-1 transition">
              <Building2 className="w-5 h-5 mx-auto text-emerald-600" />
              <div className="text-[12px] font-bold">Company</div>
            </Link>
          </div>
          <div className="text-[12px] text-[var(--text-secondary)] pt-2">
            Already have an account?{' '}
            <Link to="/login" className="font-bold text-[#6C63FF] underline">
              Sign In
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const entity = selectedEntity || {};
  const category = entity.category || 'institute';
  const officialEmailRequired = entity.registrationPolicy === 'official_email_required';

  const handleSendOtp = async () => {
    setOtpErr('');
    setOtpMsg('');
    setDevOtpHint('');
    const targetEmail = form.officialEmail.trim();
    if (!targetEmail) {
      setOtpErr('Please enter your official email address first.');
      return;
    }
    setOtpBusy(true);
    try {
      const res = await authApi.sendOfficialOtp(targetEmail, entity._id);
      setOtpSent(true);
      setOtpMsg(res.message || 'OTP sent.');
      if (res.devOtp) setDevOtpHint(res.devOtp);
    } catch (e) {
      setOtpErr(errMsg(e));
    } finally {
      setOtpBusy(false);
    }
  };

  const handleVerifyOtp = async () => {
    setOtpErr('');
    setOtpMsg('');
    if (!otpInput.trim()) {
      setOtpErr('Please enter the 6-digit verification code.');
      return;
    }
    setOtpBusy(true);
    try {
      const res = await authApi.verifyOfficialOtp(form.officialEmail.trim(), entity._id, otpInput.trim());
      if (res.verified && res.verificationToken) {
        setOtpVerified(true);
        setOtpToken(res.verificationToken);
        setOtpMsg('Official email verified successfully!');
      }
    } catch (e) {
      setOtpErr(errMsg(e));
    } finally {
      setOtpBusy(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErr('');

    if (!form.name.trim() || !form.email.trim() || !form.password) {
      return setErr('Full name, personal email, and password are required.');
    }
    if (form.password.length < 6) {
      return setErr('Password must be at least 6 characters long.');
    }
    if (form.password !== form.confirmPassword) {
      return setErr('Password and Confirm Password do not match.');
    }
    if (officialEmailRequired && !form.officialEmail.trim()) {
      return setErr(`${entity.name} requires an official email address to register.`);
    }
    if (form.officialEmail.trim() && !otpVerified) {
      return setErr('Please verify your official email via OTP before submitting (or clear the optional field).');
    }
    if (category === 'institute' && entity.studentIdRequired && !form.studentId.trim()) {
      return setErr('Student ID / PRN is required by this institute.');
    }

    const parsedSkills = form.skillsText
      ? form.skillsText.split(',').map((s) => s.trim()).filter(Boolean)
      : [];
    const parsedInterests = form.interestsText
      ? form.interestsText.split(',').map((s) => s.trim()).filter(Boolean)
      : [];

    try {
      const res = await register({
        name: form.name.trim(),
        email: form.email.trim(),
        mobile: form.mobile.trim(),
        password: form.password,
        confirmPassword: form.confirmPassword,
        role: form.role,
        entityId: entity._id,
        avatar: form.avatar || '',
        officialEmail: form.officialEmail.trim() || '',
        officialEmailVerificationToken: otpToken || '',
        github: form.github.trim(),
        skills: parsedSkills,
        interests: parsedInterests,
        entityProfile: {
          department: form.department.trim(),
          course: form.course.trim(),
          academicYear: form.academicYear.trim(),
          studyYear: form.studyYear.trim(),
          division: form.division.trim(),
          studentId: form.studentId.trim(),
          designation: form.designation.trim(),
          workExperience: form.workExperience.trim(),
          functionalArea: form.functionalArea.trim(),
        },
      });

      if (res?.pendingApproval) {
        setPendingApprovalState(res);
        return;
      }

      const dest = res.role === 'leader' ? '/dashboard/leader' : '/dashboard/member';
      nav(dest);
    } catch (e) {
      setErr(errMsg(e));
    }
  };

  if (pendingApprovalState) {
    return (
      <div className="min-h-screen bg-[var(--background)] flex items-center justify-center p-6">
        <div className="max-w-lg w-full rounded-[28px] bg-[var(--card)] border border-[var(--border)] p-8 sm:p-10 text-center space-y-5 shadow-xl">
          <div className="w-16 h-16 rounded-full bg-amber-500/10 text-amber-600 mx-auto flex items-center justify-center">
            <Clock className="w-8 h-8" />
          </div>
          <h2 className="text-[24px] font-extrabold">Account Created — Pending Admin Approval</h2>
          <p className="text-[13.5px] text-[var(--text-secondary)] leading-relaxed">
            {pendingApprovalState.message}
          </p>
          <div className="p-4 rounded-2xl bg-[var(--surface)] border border-[var(--border)] text-[12px] text-[var(--text-secondary)]">
            Entity: <strong className="text-[var(--text-primary)]">{entity.name}</strong> • Registered as{' '}
            <strong className="text-[var(--text-primary)] capitalize">{form.role}</strong>
          </div>
          <div className="pt-2 flex justify-center gap-3">
            <Link
              to={`/entity/${entity.slug}`}
              className="px-6 py-3 rounded-full bg-[var(--text-primary)] text-[var(--background)] font-bold text-[13px]"
            >
              Return to Welcome Page
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen grid lg:grid-cols-[0.85fr_1.15fr] bg-[var(--background)]">
      {/* Left Brand / Entity Summary Panel */}
      <div className="hidden lg:flex flex-col justify-between p-10 bg-[#0F172A] text-white relative overflow-hidden">
        <div>
          <Link to="/" className="flex items-center gap-2.5">
            <BrandLogo size="md" wordmarkClassName="text-[18px] text-white" />
          </Link>
        </div>

        <div className="space-y-6 relative z-10">
          <div className="p-6 rounded-3xl bg-white/5 border border-white/10 space-y-4">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-2xl bg-white flex items-center justify-center overflow-hidden shrink-0">
                {entity.logoUrl ? (
                  <img src={resolveFileUrl(entity.logoUrl)} alt={entity.name} className="w-full h-full object-cover" />
                ) : (
                  <span className="text-[20px] font-black text-[#6C63FF]">
                    {entity.name?.slice(0, 2).toUpperCase()}
                  </span>
                )}
              </div>
              <div>
                {entity.isVerified && (
                  <span className="inline-flex items-center gap-1 text-[10.5px] font-bold text-emerald-400">
                    <BadgeCheck className="w-3.5 h-3.5" /> Verified {category}
                  </span>
                )}
                <h2 className="text-[20px] font-extrabold">{entity.name}</h2>
              </div>
            </div>
            <p className="text-[13px] text-white/75">
              Creating a {category}-scoped account. Your teams, problem statements, and matching pool are isolated inside{' '}
              <strong>{entity.name}</strong>.
            </p>
          </div>

          <ul className="space-y-3 text-[13px] text-white/80">
            <li className="flex items-center gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              Personal email login works across devices
            </li>
            <li className="flex items-center gap-2.5">
              <ShieldCheck className="w-4 h-4 text-[#6C63FF] shrink-0" />
              Optional official domain OTP verification for Verified badge
            </li>
            <li className="flex items-center gap-2.5">
              <Sparkles className="w-4 h-4 text-amber-400 shrink-0" />
              AI skill matching &amp; built-in agile project workspace
            </li>
          </ul>
        </div>

        <div className="text-[12px] text-white/50">Powered by TeamMatch Multi-Tenant Architecture</div>
      </div>

      {/* Right Category-Specific Registration Form */}
      <div className="flex items-center justify-center p-5 sm:p-8 lg:p-12 overflow-y-auto">
        <form onSubmit={handleSubmit} className="w-full max-w-[600px] space-y-5">
          <div className="flex items-center justify-between">
            <Link
              to={`/entity/${entity.slug}`}
              className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Back to {entity.name}
            </Link>
            <span className="text-[11px] font-bold uppercase px-2.5 py-0.5 rounded-full bg-[#6C63FF]/10 text-[#6C63FF]">
              {category} Sign Up
            </span>
          </div>

          <div>
            <h1 className="text-[26px] sm:text-[30px] font-extrabold tracking-tight">
              Create Your Account
            </h1>
            <p className="text-[13px] text-[var(--text-secondary)]">
              Register for <strong>{entity.name}</strong> workspace
            </p>
          </div>

          {/* Role Toggle */}
          <div className="grid grid-cols-2 gap-3">
            {[
              { id: 'member', label: category === 'company' ? 'Team Member / Employee' : 'Team Member', desc: 'Join teams & collaborate' },
              { id: 'leader', label: 'Team Leader', desc: 'Create teams & recruit' },
            ].map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => setForm({ ...form, role: r.id })}
                className={`p-3.5 rounded-2xl border text-left transition cursor-pointer ${
                  form.role === r.id
                    ? 'bg-[var(--text-primary)] text-[var(--background)] border-[var(--text-primary)]'
                    : 'bg-[var(--card)] text-[var(--text-primary)] border-[var(--border)] hover:bg-[var(--surface)]'
                }`}
              >
                <div className="text-[13px] font-bold">{r.label}</div>
                <div className={`text-[11px] ${form.role === r.id ? 'opacity-75' : 'text-[var(--text-secondary)]'}`}>
                  {r.desc}
                </div>
              </button>
            ))}
          </div>

          {/* Common Fields */}
          <div className="p-4 sm:p-5 rounded-2xl bg-[var(--card)] border border-[var(--border)] space-y-3.5">
            <div className="text-[11px] font-bold uppercase tracking-widest text-[var(--text-secondary)]">
              Personal Details
            </div>
            <ImageUpload
              aspectRatio="avatar"
              label="Profile Photo (Optional)"
              hint="Upload JPG, PNG, or WEBP up to 5 MB. Leave empty if you prefer no photo."
              value={form.avatar}
              onChange={(url) => setForm((prev) => ({ ...prev, avatar: url }))}
              onUpload={async (file, onProgress) => {
                const res = await authApi.uploadRegisterPhoto(file, onProgress);
                return res.avatar || res.url;
              }}
              onRemove={() => setForm((prev) => ({ ...prev, avatar: '' }))}
            />
            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="text-[11.5px] font-semibold">Full Name *</label>
                <input
                  required
                  placeholder="e.g. Aarav Sharma"
                  value={form.name}
                  onChange={setField('name')}
                  className="mt-1 w-full px-3.5 py-2.5 rounded-xl border border-[var(--border)] bg-[var(--background)] text-[13px] outline-none focus:border-[#6C63FF]"
                />
              </div>
              <div>
                <label className="text-[11.5px] font-semibold">Personal Email *</label>
                <input
                  required
                  type="email"
                  placeholder="you@gmail.com"
                  value={form.email}
                  onChange={setField('email')}
                  className="mt-1 w-full px-3.5 py-2.5 rounded-xl border border-[var(--border)] bg-[var(--background)] text-[13px] outline-none focus:border-[#6C63FF]"
                />
              </div>
            </div>

            <div className="grid sm:grid-cols-3 gap-3">
              <div>
                <label className="text-[11.5px] font-semibold">Mobile Number</label>
                <input
                  type="tel"
                  placeholder="+91 9876543210"
                  value={form.mobile}
                  onChange={setField('mobile')}
                  className="mt-1 w-full px-3.5 py-2.5 rounded-xl border border-[var(--border)] bg-[var(--background)] text-[13px] outline-none focus:border-[#6C63FF]"
                />
              </div>
              <div>
                <label className="text-[11.5px] font-semibold">Password *</label>
                <input
                  required
                  type="password"
                  placeholder="Min 6 chars"
                  value={form.password}
                  onChange={setField('password')}
                  className="mt-1 w-full px-3.5 py-2.5 rounded-xl border border-[var(--border)] bg-[var(--background)] text-[13px] outline-none focus:border-[#6C63FF]"
                />
              </div>
              <div>
                <label className="text-[11.5px] font-semibold">Confirm Password *</label>
                <input
                  required
                  type="password"
                  placeholder="Re-enter password"
                  value={form.confirmPassword}
                  onChange={setField('confirmPassword')}
                  className="mt-1 w-full px-3.5 py-2.5 rounded-xl border border-[var(--border)] bg-[var(--background)] text-[13px] outline-none focus:border-[#6C63FF]"
                />
              </div>
            </div>
          </div>

          {/* Category-Specific Fields */}
          {category === 'institute' && (
            <div className="p-4 sm:p-5 rounded-2xl bg-[var(--card)] border border-[var(--border)] space-y-3.5">
              <div className="text-[11px] font-bold uppercase tracking-widest text-blue-600">
                Institute Academic Details
              </div>
              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-[11.5px] font-semibold">Department / Branch</label>
                  <input
                    placeholder="e.g. Computer Engineering"
                    value={form.department}
                    onChange={setField('department')}
                    className="mt-1 w-full px-3.5 py-2.5 rounded-xl border border-[var(--border)] bg-[var(--background)] text-[13px] outline-none focus:border-[#6C63FF]"
                  />
                </div>
                <div>
                  <label className="text-[11.5px] font-semibold">Course / Degree</label>
                  <input
                    placeholder="e.g. B.Tech / MCA"
                    value={form.course}
                    onChange={setField('course')}
                    className="mt-1 w-full px-3.5 py-2.5 rounded-xl border border-[var(--border)] bg-[var(--background)] text-[13px] outline-none focus:border-[#6C63FF]"
                  />
                </div>
              </div>
              <div className="grid sm:grid-cols-3 gap-3">
                <div>
                  <label className="text-[11.5px] font-semibold">Academic Year</label>
                  <input
                    placeholder="2025-26"
                    value={form.academicYear}
                    onChange={setField('academicYear')}
                    className="mt-1 w-full px-3.5 py-2.5 rounded-xl border border-[var(--border)] bg-[var(--background)] text-[13px] outline-none focus:border-[#6C63FF]"
                  />
                </div>
                <div>
                  <label className="text-[11.5px] font-semibold">Current Study Year</label>
                  <select
                    value={form.studyYear}
                    onChange={setField('studyYear')}
                    className="mt-1 w-full px-3.5 py-2.5 rounded-xl border border-[var(--border)] bg-[var(--background)] text-[13px] outline-none focus:border-[#6C63FF]"
                  >
                    <option value="1st Year">1st Year</option>
                    <option value="2nd Year">2nd Year</option>
                    <option value="3rd Year">3rd Year</option>
                    <option value="Final Year">Final Year</option>
                    <option value="Postgraduate">Postgraduate</option>
                  </select>
                </div>
                <div>
                  <label className="text-[11.5px] font-semibold">Division</label>
                  <input
                    placeholder="e.g. A / B"
                    value={form.division}
                    onChange={setField('division')}
                    className="mt-1 w-full px-3.5 py-2.5 rounded-xl border border-[var(--border)] bg-[var(--background)] text-[13px] outline-none focus:border-[#6C63FF]"
                  />
                </div>
              </div>
              <div>
                <label className="text-[11.5px] font-semibold">
                  Student ID / PRN {entity.studentIdRequired ? '*' : '(Optional)'}
                </label>
                <input
                  required={!!entity.studentIdRequired}
                  placeholder="e.g. PRN-20230104"
                  value={form.studentId}
                  onChange={setField('studentId')}
                  className="mt-1 w-full px-3.5 py-2.5 rounded-xl border border-[var(--border)] bg-[var(--background)] text-[13px] outline-none focus:border-[#6C63FF]"
                />
              </div>
            </div>
          )}

          {category === 'company' && (
            <div className="p-4 sm:p-5 rounded-2xl bg-[var(--card)] border border-[var(--border)] space-y-3.5">
              <div className="text-[11px] font-bold uppercase tracking-widest text-emerald-600">
                Corporate Role &amp; Expertise
              </div>
              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-[11.5px] font-semibold">Department</label>
                  <input
                    placeholder="e.g. Platform Engineering / R&D"
                    value={form.department}
                    onChange={setField('department')}
                    className="mt-1 w-full px-3.5 py-2.5 rounded-xl border border-[var(--border)] bg-[var(--background)] text-[13px] outline-none focus:border-[#6C63FF]"
                  />
                </div>
                <div>
                  <label className="text-[11.5px] font-semibold">Designation</label>
                  <input
                    placeholder="e.g. Software Engineer II"
                    value={form.designation}
                    onChange={setField('designation')}
                    className="mt-1 w-full px-3.5 py-2.5 rounded-xl border border-[var(--border)] bg-[var(--background)] text-[13px] outline-none focus:border-[#6C63FF]"
                  />
                </div>
              </div>
              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-[11.5px] font-semibold">Work Experience</label>
                  <input
                    placeholder="e.g. 3 Years"
                    value={form.workExperience}
                    onChange={setField('workExperience')}
                    className="mt-1 w-full px-3.5 py-2.5 rounded-xl border border-[var(--border)] bg-[var(--background)] text-[13px] outline-none focus:border-[#6C63FF]"
                  />
                </div>
                <div>
                  <label className="text-[11.5px] font-semibold">Primary Skills (comma-separated)</label>
                  <input
                    placeholder="React, Node, AWS, Python"
                    value={form.skillsText}
                    onChange={setField('skillsText')}
                    className="mt-1 w-full px-3.5 py-2.5 rounded-xl border border-[var(--border)] bg-[var(--background)] text-[13px] outline-none focus:border-[#6C63FF]"
                  />
                </div>
              </div>
            </div>
          )}

          {category === 'organization' && (
            <div className="p-4 sm:p-5 rounded-2xl bg-[var(--card)] border border-[var(--border)] space-y-3.5">
              <div className="text-[11px] font-bold uppercase tracking-widest text-violet-600">
                Organization Profile &amp; Interests
              </div>
              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-[11.5px] font-semibold">Department / Functional Area</label>
                  <input
                    placeholder="e.g. Open Source / Events"
                    value={form.functionalArea || form.department}
                    onChange={(e) => setForm({ ...form, functionalArea: e.target.value, department: e.target.value })}
                    className="mt-1 w-full px-3.5 py-2.5 rounded-xl border border-[var(--border)] bg-[var(--background)] text-[13px] outline-none focus:border-[#6C63FF]"
                  />
                </div>
                <div>
                  <label className="text-[11.5px] font-semibold">Role / Designation</label>
                  <input
                    placeholder="e.g. Core Contributor / Volunteer"
                    value={form.designation}
                    onChange={setField('designation')}
                    className="mt-1 w-full px-3.5 py-2.5 rounded-xl border border-[var(--border)] bg-[var(--background)] text-[13px] outline-none focus:border-[#6C63FF]"
                  />
                </div>
              </div>
              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-[11.5px] font-semibold">Skills (comma-separated)</label>
                  <input
                    placeholder="UI/UX, Python, Marketing"
                    value={form.skillsText}
                    onChange={setField('skillsText')}
                    className="mt-1 w-full px-3.5 py-2.5 rounded-xl border border-[var(--border)] bg-[var(--background)] text-[13px] outline-none focus:border-[#6C63FF]"
                  />
                </div>
                <div>
                  <label className="text-[11.5px] font-semibold">Interests (comma-separated)</label>
                  <input
                    placeholder="Climate Tech, AI Safety, EdTech"
                    value={form.interestsText}
                    onChange={setField('interestsText')}
                    className="mt-1 w-full px-3.5 py-2.5 rounded-xl border border-[var(--border)] bg-[var(--background)] text-[13px] outline-none focus:border-[#6C63FF]"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Optional Official Email + OTP Verification */}
          <div className="p-4 sm:p-5 rounded-2xl bg-[#6C63FF]/5 border border-[#6C63FF]/25 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-[12px] font-extrabold flex items-center gap-1.5 text-[#6C63FF]">
                <Mail className="w-4 h-4" />
                Official {category === 'company' ? 'Company' : category === 'organization' ? 'Organization' : 'Institute'} Email
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                    officialEmailRequired
                      ? 'bg-red-500/15 text-red-600'
                      : 'bg-emerald-500/15 text-emerald-600'
                  }`}
                >
                  {officialEmailRequired ? 'Required' : 'Optional'}
                </span>
              </div>
              {entity.approvedDomains?.length > 0 && (
                <span className="text-[11px] font-semibold text-[var(--text-secondary)]">
                  Allowed domains: <strong>{entity.approvedDomains.join(', ')}</strong>
                </span>
              )}
            </div>

            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="email"
                required={officialEmailRequired}
                disabled={otpVerified}
                placeholder={
                  entity.approvedDomains?.[0]
                    ? `name@${entity.approvedDomains[0]}`
                    : 'official@entity-domain.com'
                }
                value={form.officialEmail}
                onChange={setField('officialEmail')}
                className="flex-1 px-3.5 py-2.5 rounded-xl border border-[var(--border)] bg-[var(--background)] text-[13px] outline-none focus:border-[#6C63FF] disabled:opacity-65"
              />
              {otpVerified ? (
                <span className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-500 text-white text-[12px] font-bold shrink-0">
                  <CheckCircle2 className="w-4 h-4" /> Verified
                </span>
              ) : (
                <button
                  type="button"
                  onClick={handleSendOtp}
                  disabled={otpBusy || !form.officialEmail.trim()}
                  className="px-4 py-2.5 rounded-xl bg-[#6C63FF] hover:bg-[#5b52ef] disabled:opacity-50 text-white text-[12.5px] font-bold shrink-0 transition cursor-pointer"
                >
                  {otpBusy ? 'Sending...' : otpSent ? 'Resend OTP' : 'Send OTP'}
                </button>
              )}
            </div>

            {otpSent && !otpVerified && (
              <div className="pt-1 space-y-2">
                {devOtpHint && (
                  <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/25 text-[11.5px] text-amber-800 dark:text-amber-300 flex items-center gap-2">
                    <KeyRound className="w-4 h-4 shrink-0" />
                    <span>
                      Dev Preview OTP Code: <strong className="tracking-widest font-mono text-[13px]">{devOtpHint}</strong>
                    </span>
                  </div>
                )}
                <div className="flex gap-2">
                  <input
                    type="text"
                    maxLength={6}
                    placeholder="Enter 6-digit OTP"
                    value={otpInput}
                    onChange={(e) => setOtpInput(e.target.value)}
                    className="flex-1 px-3.5 py-2.5 rounded-xl border border-[var(--border)] bg-[var(--background)] text-[13px] tracking-widest font-mono outline-none focus:border-[#6C63FF]"
                  />
                  <button
                    type="button"
                    onClick={handleVerifyOtp}
                    disabled={otpBusy}
                    className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-[12.5px] font-bold shrink-0 transition cursor-pointer"
                  >
                    Verify OTP
                  </button>
                </div>
              </div>
            )}

            {otpMsg && <div className="text-[11.5px] text-emerald-600 font-semibold">{otpMsg}</div>}
            {otpErr && <div className="text-[11.5px] text-red-600 font-semibold">{otpErr}</div>}
          </div>

          {err && (
            <div className="p-3.5 rounded-xl bg-red-500/10 border border-red-500/20 text-[13px] text-red-600">
              {err}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 rounded-full bg-gradient-to-r from-[#6C63FF] to-[#4F46E5] text-white font-bold text-[14px] flex items-center justify-center gap-2 disabled:opacity-50 hover:opacity-95 shadow-md transition cursor-pointer"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" /> Creating account...
              </>
            ) : (
              <>
                Create Account <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>

          <div className="text-center text-[13px] text-[var(--text-secondary)]">
            Already registered with {entity.name}?{' '}
            <Link to={`/login?entity=${entity.slug}`} className="font-semibold text-[var(--text-primary)] underline">
              Login
            </Link>
          </div>
        </form>
      </div>
    </div>
  );
}
