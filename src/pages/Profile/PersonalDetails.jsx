import { useState, useEffect, useRef } from 'react';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Field, inputCls } from '../../components/ui/Modal';
import ImageUpload from '../../components/ui/ImageUpload';
import { useAuth } from '../../context/AuthContext';
import { userApi, errMsg } from '../../services/api';
import { Save, X, CheckCircle2, ArrowRight, FileText, Upload, Trash2, Sparkles } from 'lucide-react';
import { useNavigate, useSearchParams } from 'react-router-dom';

export default function PersonalDetails() {
  const { user, refresh } = useAuth();
  const nav = useNavigate();
  const [searchParams] = useSearchParams();
  const isOnboarding = searchParams.get('onboarding') === '1';
  const resumeInputRef = useRef(null);

  const dashboardHome =
    user?.role === 'leader'
      ? '/dashboard/leader'
      : user?.role === 'organizer'
      ? '/dashboard/organizer'
      : user?.role === 'entity_admin'
      ? '/dashboard/entity-admin'
      : user?.role === 'admin' || user?.role === 'super_admin'
      ? '/dashboard/admin'
      : '/dashboard/member';

  const category = user?.entityCategory || 'institute';

  const [form, setForm] = useState({
    name: '',
    profilePicture: '',
    avatar: '',
    bio: '',
    about: '',
    college: '',
    course: '',
    branch: '',
    year: '',
    phone: '',
    location: '',
    github: '',
    linkedin: '',
    portfolio: '',
    website: '',
    resumeUrl: '',
    resumeOriginalName: '',
    skills: '',
    interests: '',
    // Category-specific entityProfile fields
    department: '',
    academicYear: '2025-26',
    studyYear: '3rd Year',
    division: '',
    studentId: '',
    designation: '',
    workExperience: '',
    functionalArea: '',
  });

  const [busy, setBusy] = useState(false);
  const [resumeBusy, setResumeBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  useEffect(() => {
    const u = user || {};
    const ep = u.entityProfile || {};
    setForm({
      name: u.name || '',
      profilePicture: u.profilePicture || u.avatar || '',
      avatar: u.avatar || u.profilePicture || '',
      bio: u.bio || '',
      about: u.about || '',
      college: u.college || u.entityName || '',
      course: ep.course || u.course || '',
      branch: ep.department || u.branch || '',
      year: ep.studyYear || u.year || '',
      phone: u.phone || u.mobile || '',
      location: u.location || '',
      github: u.github || '',
      linkedin: u.linkedin || '',
      portfolio: u.portfolio || '',
      website: u.website || '',
      resumeUrl: u.resumeUrl || '',
      resumeOriginalName: u.resumeOriginalName || '',
      skills: Array.isArray(u.skills) ? u.skills.map((s) => s.name).join(', ') : '',
      interests: Array.isArray(u.interests) ? u.interests.join(', ') : '',
      department: ep.department || u.branch || '',
      academicYear: ep.academicYear || '2025-26',
      studyYear: ep.studyYear || u.year || '3rd Year',
      division: ep.division || '',
      studentId: ep.studentId || '',
      designation: ep.designation || '',
      workExperience: ep.workExperience || '',
      functionalArea: ep.functionalArea || ep.department || '',
    });
  }, [user]);

  const handleResumeUpload = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setErr('');
    setResumeBusy(true);
    try {
      const fd = new FormData();
      fd.append('resume', file);
      const res = await userApi.uploadResume(fd);
      setForm((prev) => ({
        ...prev,
        resumeUrl: res.resumeUrl || res.url || prev.resumeUrl,
        resumeOriginalName: res.originalName || file.name,
      }));
      await refresh();
      setMsg('Resume PDF uploaded successfully!');
      setTimeout(() => setMsg(''), 3000);
    } catch (ex) {
      setErr(errMsg(ex));
    } finally {
      setResumeBusy(false);
    }
  };

  const handleRemoveResume = async () => {
    setResumeBusy(true);
    setErr('');
    try {
      await userApi.deleteResume();
      setForm((prev) => ({ ...prev, resumeUrl: '', resumeOriginalName: '' }));
      await refresh();
      setMsg('Resume removed.');
      setTimeout(() => setMsg(''), 2500);
    } catch (ex) {
      setErr(errMsg(ex));
    } finally {
      setResumeBusy(false);
    }
  };

  const save = async (e) => {
    e.preventDefault();
    setBusy(true);
    setErr('');
    setMsg('');
    try {
      const existingSkills = Array.isArray(user?.skills) ? user.skills : [];
      const skillsArr = form.skills
        ? String(form.skills)
            .split(',')
            .map((s) => s.trim().toLowerCase())
            .filter(Boolean)
            .map((name) => {
              const existing = existingSkills.find((s) => s.name.toLowerCase() === name);
              return existing || { name, level: 5, badge: 'Bronze' };
            })
        : [];
      const interestsArr = form.interests
        ? String(form.interests)
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean)
        : [];

      const dept = form.department || form.functionalArea || form.branch;

      const payload = {
        name: form.name,
        profilePicture: form.profilePicture,
        avatar: form.avatar || form.profilePicture,
        bio: form.bio,
        about: form.about,
        college: form.college,
        course: form.course,
        branch: dept,
        year: form.studyYear || form.year,
        phone: form.phone,
        mobile: form.phone,
        location: form.location,
        github: form.github,
        linkedin: form.linkedin,
        portfolio: form.portfolio,
        website: form.website,
        skills: skillsArr,
        interests: interestsArr,
        entityProfile: {
          department: dept,
          course: form.course,
          academicYear: form.academicYear,
          studyYear: form.studyYear,
          division: form.division,
          studentId: form.studentId,
          designation: form.designation,
          workExperience: form.workExperience,
          functionalArea: form.functionalArea || dept,
        },
      };
      await userApi.updateProfile(payload);
      await refresh();

      if (isOnboarding) {
        nav(dashboardHome, { replace: true });
        return;
      }
      setMsg('Personal information saved successfully.');
      setTimeout(() => setMsg(''), 2500);
    } catch (ex) {
      setErr(errMsg(ex));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {isOnboarding && (
        <div className="p-5 rounded-[22px] bg-gradient-to-r from-[#6C63FF]/12 via-blue-500/10 to-emerald-500/10 border border-[#6C63FF]/25 flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#6C63FF]">
              <Sparkles className="w-3.5 h-3.5" /> Step 2 of 2 • Account Created
              {user?.entityName ? ` • ${user.entityName}` : ''}
            </div>
            <h2 className="text-[18px] sm:text-[20px] font-extrabold">
              Complete Your Personal Information
            </h2>
            <p className="text-[12.5px] text-[var(--text-secondary)]">
              Add your photo, {category} profile details, skills, and links so TeamMatch AI can match you with the best teammates.
            </p>
          </div>
          <Button type="button" variant="ghost" onClick={() => nav(dashboardHome, { replace: true })}>
            Skip for Now <ArrowRight className="w-4 h-4" />
          </Button>
        </div>
      )}

      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[24px] font-extrabold">Personal Information</h1>
          <p className="text-[13px] text-[var(--text-secondary)]">
            Manage your profile photo, personal contact info, {category} details, and skills.
          </p>
        </div>
        {!isOnboarding && (
          <div className="flex gap-2">
            <Button variant="ghost" onClick={() => nav(-1)}>
              <X className="w-4 h-4" /> Cancel
            </Button>
          </div>
        )}
      </div>

      {msg && (
        <div className="p-3 rounded-xl bg-emerald-100 border border-emerald-200 text-[12px] text-emerald-800 dark:bg-emerald-500/10 dark:border-emerald-500/30 dark:text-emerald-300 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
          <span>{msg}</span>
        </div>
      )}
      {err && <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-[12px] text-red-600 dark:text-red-400">{err}</div>}

      <Card className="p-6">
        <form onSubmit={save} className="space-y-6">
          {/* Optional Profile Photo Upload */}
          <div className="p-5 rounded-2xl border border-[var(--border)] bg-[var(--surface)]/50 space-y-3">
            <ImageUpload
              label="Profile Photo (Optional)"
              hint="Upload JPG, PNG, or WEBP up to 5 MB. Leave empty if you prefer no photo."
              aspectRatio="avatar"
              value={form.profilePicture || form.avatar}
              onChange={(url) => {
                setForm((prev) => ({
                  ...prev,
                  profilePicture: url,
                  avatar: url,
                }));
              }}
              onUpload={async (file, onProgress) => {
                const fd = new FormData();
                fd.append('photo', file);
                const res = await userApi.uploadProfilePhoto(fd, onProgress);
                await refresh();
                return res.photoUrl;
              }}
              onRemove={async () => {
                await userApi.deleteProfilePhoto();
                await refresh();
                setForm((prev) => ({
                  ...prev,
                  profilePicture: '',
                  avatar: '',
                }));
              }}
            />
          </div>

          {/* Core Personal Details */}
          <div className="grid sm:grid-cols-2 gap-3">
            <Field label="Full Name *">
              <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className={inputCls} required />
            </Field>
            <Field label="Personal Email">
              <input value={user?.email || ''} disabled className={inputCls + ' opacity-70'} />
            </Field>
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            <Field label="Mobile Number">
              <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className={inputCls} placeholder="+91 9876543210" />
            </Field>
            <Field label="Location">
              <input value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} className={inputCls} placeholder="City, State" />
            </Field>
          </div>

          {/* Category-Specific Workspace Information */}
          {category === 'institute' && (
            <div className="p-4 sm:p-5 rounded-2xl border border-[var(--border)] bg-[var(--surface)]/40 space-y-3.5">
              <div className="text-[11px] font-bold uppercase tracking-widest text-blue-600">
                Institute Academic Information
              </div>
              <div className="grid sm:grid-cols-3 gap-3">
                <Field label="College / Institute">
                  <input value={form.college} onChange={(e) => setForm({ ...form, college: e.target.value })} className={inputCls} />
                </Field>
                <Field label="Department / Branch">
                  <input value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value, branch: e.target.value })} className={inputCls} placeholder="e.g. Computer Engineering" />
                </Field>
                <Field label="Course / Degree">
                  <input value={form.course} onChange={(e) => setForm({ ...form, course: e.target.value })} className={inputCls} placeholder="e.g. B.Tech / MCA" />
                </Field>
              </div>
              <div className="grid sm:grid-cols-4 gap-3">
                <Field label="Academic Year">
                  <input value={form.academicYear} onChange={(e) => setForm({ ...form, academicYear: e.target.value })} className={inputCls} placeholder="2025-26" />
                </Field>
                <Field label="Study Year">
                  <select value={form.studyYear} onChange={(e) => setForm({ ...form, studyYear: e.target.value, year: e.target.value })} className={inputCls}>
                    <option value="1st Year">1st Year</option>
                    <option value="2nd Year">2nd Year</option>
                    <option value="3rd Year">3rd Year</option>
                    <option value="Final Year">Final Year</option>
                    <option value="Postgraduate">Postgraduate</option>
                  </select>
                </Field>
                <Field label="Division">
                  <input value={form.division} onChange={(e) => setForm({ ...form, division: e.target.value })} className={inputCls} placeholder="e.g. A / B" />
                </Field>
                <Field label="Student ID / PRN">
                  <input value={form.studentId} onChange={(e) => setForm({ ...form, studentId: e.target.value })} className={inputCls} placeholder="e.g. PRN-20230104" />
                </Field>
              </div>
            </div>
          )}

          {category === 'company' && (
            <div className="p-4 sm:p-5 rounded-2xl border border-[var(--border)] bg-[var(--surface)]/40 space-y-3.5">
              <div className="text-[11px] font-bold uppercase tracking-widest text-emerald-600">
                Corporate Role &amp; Experience
              </div>
              <div className="grid sm:grid-cols-3 gap-3">
                <Field label="Department">
                  <input value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value, branch: e.target.value })} className={inputCls} placeholder="e.g. Platform Engineering" />
                </Field>
                <Field label="Designation">
                  <input value={form.designation} onChange={(e) => setForm({ ...form, designation: e.target.value })} className={inputCls} placeholder="e.g. Software Engineer II" />
                </Field>
                <Field label="Work Experience">
                  <input value={form.workExperience} onChange={(e) => setForm({ ...form, workExperience: e.target.value })} className={inputCls} placeholder="e.g. 3 Years" />
                </Field>
              </div>
            </div>
          )}

          {category === 'organization' && (
            <div className="p-4 sm:p-5 rounded-2xl border border-[var(--border)] bg-[var(--surface)]/40 space-y-3.5">
              <div className="text-[11px] font-bold uppercase tracking-widest text-violet-600">
                Organization Profile
              </div>
              <div className="grid sm:grid-cols-2 gap-3">
                <Field label="Department / Functional Area">
                  <input value={form.functionalArea || form.department} onChange={(e) => setForm({ ...form, functionalArea: e.target.value, department: e.target.value, branch: e.target.value })} className={inputCls} placeholder="e.g. Open Source / Events" />
                </Field>
                <Field label="Role / Designation">
                  <input value={form.designation} onChange={(e) => setForm({ ...form, designation: e.target.value })} className={inputCls} placeholder="e.g. Core Contributor / Volunteer" />
                </Field>
              </div>
            </div>
          )}

          {/* Skills, Interests & Bio */}
          <div className="grid sm:grid-cols-2 gap-3">
            <Field label="Skills" hint="Comma separated, e.g. react, node, python">
              <input value={form.skills} onChange={(e) => setForm({ ...form, skills: e.target.value })} className={inputCls} placeholder="React, Node, Python, UI/UX" />
            </Field>
            <Field label="Interests" hint="Comma separated domains or tracks">
              <input value={form.interests} onChange={(e) => setForm({ ...form, interests: e.target.value })} className={inputCls} placeholder="AI Agents, FinTech, Climate Tech" />
            </Field>
          </div>

          <Field label="Short Bio">
            <textarea value={form.bio} onChange={(e) => setForm({ ...form, bio: e.target.value })} rows={2} className={inputCls} placeholder="Tell teams about yourself..." />
          </Field>

          <Field label="About">
            <textarea value={form.about} onChange={(e) => setForm({ ...form, about: e.target.value })} rows={3} className={inputCls} placeholder="Projects, hackathons, or strengths you bring to a team..." />
          </Field>

          {/* Links */}
          <div className="grid sm:grid-cols-2 gap-3">
            <Field label="GitHub URL">
              <input value={form.github} onChange={(e) => setForm({ ...form, github: e.target.value })} className={inputCls} placeholder="https://github.com/..." />
            </Field>
            <Field label="LinkedIn URL">
              <input value={form.linkedin} onChange={(e) => setForm({ ...form, linkedin: e.target.value })} className={inputCls} placeholder="https://linkedin.com/in/..." />
            </Field>
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            <Field label="Portfolio URL">
              <input value={form.portfolio} onChange={(e) => setForm({ ...form, portfolio: e.target.value })} className={inputCls} placeholder="https://..." />
            </Field>
            <Field label="Website URL">
              <input value={form.website} onChange={(e) => setForm({ ...form, website: e.target.value })} className={inputCls} placeholder="https://..." />
            </Field>
          </div>

          {/* Resume PDF Upload */}
          <div className="p-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)]/40 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#6C63FF]/10 text-[#6C63FF] flex items-center justify-center shrink-0">
                <FileText className="w-5 h-5" />
              </div>
              <div>
                <div className="text-[13px] font-bold">Resume PDF (Optional)</div>
                <div className="text-[11.5px] text-[var(--text-secondary)]">
                  {form.resumeUrl ? `Uploaded: ${form.resumeOriginalName || 'Resume.pdf'}` : 'Upload your PDF resume directly from your device (max 5 MB).'}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <input ref={resumeInputRef} type="file" accept=".pdf,application/pdf" className="hidden" onChange={handleResumeUpload} />
              <Button type="button" variant="ghost" disabled={resumeBusy} onClick={() => resumeInputRef.current?.click()}>
                <Upload className="w-4 h-4" /> {resumeBusy ? 'Uploading...' : form.resumeUrl ? 'Replace PDF' : 'Upload PDF'}
              </Button>
              {form.resumeUrl && (
                <Button type="button" variant="ghost" disabled={resumeBusy} onClick={handleRemoveResume} className="text-red-500">
                  <Trash2 className="w-4 h-4" />
                </Button>
              )}
            </div>
          </div>

          <div className="flex flex-wrap justify-end gap-2 pt-2">
            {isOnboarding ? (
              <>
                <Button type="button" variant="ghost" onClick={() => nav(dashboardHome, { replace: true })}>
                  Skip for Now
                </Button>
                <Button type="submit" variant="gradient" disabled={busy}>
                  <Save className="w-4 h-4" />
                  {busy ? 'Saving...' : 'Save & Go to Dashboard'}
                </Button>
              </>
            ) : (
              <>
                <Button type="button" variant="ghost" onClick={() => nav(-1)}>
                  Cancel
                </Button>
                <Button type="submit" variant="gradient" disabled={busy}>
                  <Save className="w-4 h-4" />
                  {busy ? 'Saving...' : 'Save All Changes'}
                </Button>
              </>
            )}
          </div>
        </form>
      </Card>
    </div>
  );
}
