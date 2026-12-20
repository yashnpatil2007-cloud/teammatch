const bcrypt = require('bcryptjs');
const { db, save, uid, now } = require('../data/store');
const { generateToken, asyncHandler } = require('../utils/generateToken');
const { createNotification } = require('../utils/notify');
const { recordAudit } = require('../utils/audit');
const { storageService } = require('../services/storageService');
const { findEntity, isSuperAdmin, isEmailDomainAllowed } = require('../middleware/tenant');
const {
  sendOfficialEmailOtp,
  verifyOfficialEmailOtp,
  validateVerificationToken,
} = require('../services/otpService');

const VALID_ROLES = ['organizer', 'leader', 'member', 'admin', 'super_admin', 'entity_admin'];

const sanitize = (u) => {
  if (!u) return u;
  const { password: _password, ...rest } = u;
  const entity = rest.entityId ? findEntity(rest.entityId) : null;
  return {
    ...rest,
    entityName: entity?.name || '',
    entitySlug: entity?.slug || '',
    entityCategory: rest.entityCategory || entity?.category || '',
    entityLogoUrl: entity?.logoUrl || '',
    entityVerified: !!(entity?.isVerified && entity?.approvalStatus === 'approved'),
  };
};

const authPayload = (user) => {
  const safe = sanitize(user);
  return {
    _id: safe._id,
    name: safe.name,
    email: safe.email,
    role: safe.role,
    entityId: safe.entityId || null,
    entityName: safe.entityName,
    entitySlug: safe.entitySlug,
    entityCategory: safe.entityCategory,
    entityLogoUrl: safe.entityLogoUrl,
    entityVerified: safe.entityVerified,
    officialEmail: safe.officialEmail || '',
    officialEmailVerified: !!safe.officialEmailVerified,
    registrationApprovalStatus: safe.registrationApprovalStatus || 'approved',
    entityProfile: safe.entityProfile || {},
    avatar: safe.avatar,
    reliabilityScore: safe.reliabilityScore,
    averageRating: safe.averageRating,
    skills: safe.skills,
    github: safe.github,
    personality: safe.personality || null,
    aptitudeScore: safe.aptitudeScore || 0,
    aptitudeBadge: safe.aptitudeBadge || '',
    token: generateToken(safe._id, safe.role),
  };
};

/**
 * POST /api/auth/send-official-otp
 * Validates domain against entity's approvedDomains and sends 6-digit OTP
 */
const sendOfficialOtp = asyncHandler(async (req, res) => {
  const { email, entityId } = req.body;
  if (!email || !entityId) {
    return res.status(400).json({ message: 'Official email and entityId are required.' });
  }
  const entity = findEntity(entityId);
  if (!entity || entity.status !== 'active' || entity.approvalStatus !== 'approved') {
    return res.status(404).json({ message: 'Selected entity is not active or approved.' });
  }
  const result = await sendOfficialEmailOtp({ email, entity });
  res.json(result);
});

/**
 * POST /api/auth/verify-official-otp
 * Verifies 6-digit OTP and returns signed verificationToken
 */
const verifyOfficialOtp = asyncHandler(async (req, res) => {
  const { email, entityId, otp } = req.body;
  const result = verifyOfficialEmailOtp({ email, entityId, otp });
  res.json(result);
});

/**
 * POST /api/auth/upload-photo
 * Optional profile photo upload during account registration (5 MB max, JPG/PNG/WEBP)
 */
const uploadRegisterPhoto = asyncHandler(async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ message: 'Please select an image file to upload.' });
  }
  try {
    storageService.validateImageFile(req.file);
  } catch (err) {
    return res.status(400).json({ message: err.message });
  }
  const saved = await storageService.processUpload(req.file, 'avatars');
  res.status(200).json({
    avatar: saved.url,
    url: saved.url,
    provider: saved.provider,
  });
});

const register = asyncHandler(async (req, res) => {
  const {
    name,
    email,
    mobile = '',
    password,
    confirmPassword,
    role = 'member',
    entityId,
    officialEmail = '',
    officialEmailVerificationToken = '',
    github = '',
    avatar = '',
    profilePicture = '',
    skills,
    interests,
    // Category-specific profile fields
    department = '',
    course = '',
    academicYear = '',
    studyYear = '',
    division = '',
    studentId = '',
    designation = '',
    workExperience = '',
    functionalArea = '',
    entityProfile: rawEntityProfile,
  } = req.body;

  if (!name || !email || !password || !role) {
    return res.status(400).json({ message: 'Missing required fields: name, email, password, role' });
  }
  const cleanName = String(name).trim();
  if (cleanName.length < 2) {
    return res.status(400).json({ message: 'Name must be at least 2 characters long' });
  }
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const cleanEmail = String(email).trim().toLowerCase();
  if (!emailRegex.test(cleanEmail)) {
    return res.status(400).json({ message: 'Please provide a valid personal email address' });
  }
  if (confirmPassword !== undefined && String(password) !== String(confirmPassword)) {
    return res.status(400).json({ message: 'Password and Confirm Password do not match' });
  }
  if (!VALID_ROLES.includes(role)) {
    return res.status(400).json({ message: 'Invalid role' });
  }
  if (role === 'admin' || role === 'super_admin' || role === 'entity_admin') {
    return res.status(403).json({ message: 'Administrator accounts cannot be self-registered' });
  }

  const settings = (db.settings || [])[0] || {};
  if (role === 'organizer' && !settings.allowOrganizerRegistration) {
    return res.status(403).json({
      message: 'Organizer accounts must be created or assigned by an Administrator',
    });
  }
  if (role === 'leader' && settings.allowLeaderRegistration === false) {
    return res.status(403).json({ message: 'Team Leader registration is currently disabled' });
  }
  if (role === 'member' && settings.allowMemberRegistration === false) {
    return res.status(403).json({ message: 'Team Member registration is currently disabled' });
  }
  if (String(password).length < 6) {
    return res.status(400).json({ message: 'Password must be at least 6 characters' });
  }
  if (db.users.find((u) => u.email === cleanEmail)) {
    return res.status(400).json({ message: 'An account with this personal email already exists' });
  }

  // Resolve target entity (multi-tenant isolation)
  const targetEntity = entityId
    ? findEntity(entityId)
    : (db.entities || []).find((e) => e._id === 'ent-mitaoe' && e.status === 'active') ||
      (db.entities || []).find((e) => e.status === 'active' && e.approvalStatus === 'approved' && e.registrationPolicy === 'open') ||
      null;

  if (entityId && !targetEntity) {
    return res.status(404).json({ message: 'Selected entity not found.' });
  }
  if (targetEntity && (targetEntity.status !== 'active' || targetEntity.approvalStatus !== 'approved')) {
    return res.status(403).json({
      message: `${targetEntity.name} is currently ${targetEntity.status} or awaiting Super Admin approval.`,
    });
  }

  const profileData = {
    department: String(rawEntityProfile?.department || department || '').trim(),
    course: String(rawEntityProfile?.course || course || '').trim(),
    academicYear: String(rawEntityProfile?.academicYear || academicYear || '').trim(),
    studyYear: String(rawEntityProfile?.studyYear || studyYear || '').trim(),
    division: String(rawEntityProfile?.division || division || '').trim(),
    studentId: String(rawEntityProfile?.studentId || studentId || '').trim(),
    designation: String(rawEntityProfile?.designation || designation || '').trim(),
    workExperience: String(rawEntityProfile?.workExperience || workExperience || '').trim(),
    functionalArea: String(rawEntityProfile?.functionalArea || functionalArea || '').trim(),
  };

  if (targetEntity?.category === 'institute' && targetEntity.studentIdRequired && !profileData.studentId) {
    return res.status(400).json({ message: 'Student ID / PRN is required by this institute.' });
  }

  // Optional Official Email + Domain + OTP Verification
  const cleanOfficialEmail = String(officialEmail || '').trim().toLowerCase();
  let officialEmailVerified = false;
  let officialEmailVerifiedAt = null;

  if (targetEntity?.registrationPolicy === 'official_email_required' && !cleanOfficialEmail) {
    return res.status(400).json({
      message: `${targetEntity.name} requires a verified official email address to register.`,
    });
  }

  if (cleanOfficialEmail) {
    if (!emailRegex.test(cleanOfficialEmail)) {
      return res.status(400).json({ message: 'Please provide a valid official email address.' });
    }
    if (targetEntity?.approvedDomains?.length > 0 && !isEmailDomainAllowed(cleanOfficialEmail, targetEntity.approvedDomains)) {
      return res.status(400).json({
        message: `Official email domain must match ${targetEntity.name}'s approved domains (${targetEntity.approvedDomains.join(', ')}).`,
      });
    }
    const tokenOk = validateVerificationToken(officialEmailVerificationToken, cleanOfficialEmail, targetEntity?._id);
    if (!tokenOk) {
      return res.status(400).json({
        message: 'Official email must be verified with OTP before completing registration.',
      });
    }
    officialEmailVerified = true;
    officialEmailVerifiedAt = now();
  }

  const requiresAdminApproval = targetEntity?.registrationPolicy === 'admin_approval_required';
  const regApprovalStatus = requiresAdminApproval ? 'pending' : 'approved';

  const normalizedSkills = Array.isArray(skills)
    ? skills
        .map((s) =>
          typeof s === 'string'
            ? { name: s.trim().toLowerCase(), level: 5, verifiedScore: 0, badge: 'Bronze' }
            : { name: String(s.name || '').trim().toLowerCase(), level: Number(s.level || 5), verifiedScore: Number(s.verifiedScore || 0), badge: s.badge || 'Bronze' }
        )
        .filter((s) => s.name)
    : [];

  const normalizedInterests = Array.isArray(interests)
    ? interests.map((i) => String(i).trim()).filter(Boolean)
    : typeof interests === 'string'
    ? interests.split(',').map((i) => i.trim()).filter(Boolean)
    : [];

  const hashedPassword = await bcrypt.hash(String(password), 10);
  const user = {
    _id: 'u-' + uid().slice(0, 10),
    name: cleanName,
    email: cleanEmail,
    mobile: String(mobile || '').trim(),
    password: hashedPassword,
    role,
    entityId: targetEntity ? targetEntity._id : null,
    entityCategory: targetEntity ? targetEntity.category : '',
    college: targetEntity?.category === 'institute' ? targetEntity.name : '',
    course: profileData.course,
    year: profileData.studyYear,
    branch: profileData.department,
    officialEmail: cleanOfficialEmail,
    officialEmailVerified,
    officialEmailVerifiedAt,
    registrationApprovalStatus: regApprovalStatus,
    entityProfile: profileData,
    avatar: String(avatar || profilePicture || '').trim(),
    profilePicture: String(profilePicture || avatar || '').trim(),
    bio: '',
    github: String(github || '').trim(),
    linkedin: '',
    skills: normalizedSkills,
    interests: normalizedInterests,
    certificates: [],
    quizScores: [],
    reliabilityScore: 75,
    totalReviews: 0,
    averageRating: 0,
    isVerified: officialEmailVerified,
    accountStatus: 'active',
    createdAt: now(),
  };

  db.users.push(user);
  save();

  if (requiresAdminApproval && targetEntity) {
    // Notify Entity Admins for this entity
    const entityAdmins = (db.users || []).filter(
      (u) => u.role === 'entity_admin' && String(u.entityId) === String(targetEntity._id)
    );
    entityAdmins.forEach((ea) => {
      createNotification({
        recipient: ea._id,
        sender: user._id,
        type: 'general',
        title: 'New Registration Pending Approval',
        message: `${user.name} (${user.email}) registered for ${targetEntity.name} and awaits your approval.`,
        link: '/dashboard/entity-admin/approvals',
        entityId: targetEntity._id,
      });
    });

    recordAudit({
      actor: user,
      action: 'user_registration_pending_approval',
      targetType: 'user',
      targetId: user._id,
      entityId: targetEntity._id,
      details: `New ${user.role} registered under ${targetEntity.name} pending entity admin approval.`,
    });

    return res.status(201).json({
      pendingApproval: true,
      message: `Your account has been created for ${targetEntity.name} and is awaiting Entity Administrator approval before login.`,
      user: sanitize(user),
    });
  }

  recordAudit({
    actor: user,
    action: 'user_registered',
    targetType: 'user',
    targetId: user._id,
    entityId: targetEntity?._id || '',
    details: `Registered as ${user.role}${targetEntity ? ` under ${targetEntity.name}` : ''}`,
  });

  res.status(201).json(authPayload(user));
});

const login = asyncHandler(async (req, res) => {
  const { email, password, entityId } = req.body;
  if (!email || !password) {
    return res.status(400).json({ message: 'Email and password are required' });
  }
  const cleanEmail = String(email).trim().toLowerCase();
  const user = db.users.find((u) => u.email === cleanEmail || (u.officialEmail && u.officialEmail === cleanEmail));
  if (!user) {
    return res.status(401).json({ message: 'Invalid email or password' });
  }
  const isMatch = await bcrypt.compare(String(password), user.password);
  if (!isMatch) {
    return res.status(401).json({ message: 'Invalid email or password' });
  }

  const status = user.accountStatus || 'active';
  if (status === 'suspended' || status === 'deactivated') {
    return res.status(403).json({
      message: `Your account has been ${status}${user.statusReason ? `: ${user.statusReason}` : '. Please contact an administrator.'}`,
    });
  }

  const regStatus = user.registrationApprovalStatus || 'approved';
  if (regStatus === 'pending') {
    return res.status(403).json({
      message: 'Your registration is still pending approval by your Entity Administrator.',
    });
  }
  if (regStatus === 'rejected') {
    return res.status(403).json({
      message: `Your registration was declined${user.registrationRejectionReason ? `: ${user.registrationRejectionReason}` : '.'}`,
    });
  }

  if (!isSuperAdmin(user)) {
    if (entityId && String(user.entityId || '') !== String(entityId)) {
      const targetEntity = findEntity(entityId);
      return res.status(403).json({
        message: `This account does not belong to ${targetEntity?.name || 'the selected entity'}. Please login via your registered entity portal.`,
      });
    }
    if (user.entityId) {
      const entity = findEntity(user.entityId);
      if (entity && (entity.status !== 'active' || entity.approvalStatus !== 'approved')) {
        return res.status(403).json({
          message: `${entity.name} workspace is currently ${entity.status}. Contact TeamMatch Super Admin.`,
        });
      }
    }
  }

  res.json(authPayload(user));
});

const me = asyncHandler(async (req, res) => {
  const user = db.users.find((u) => u._id === req.user._id);
  res.json(user ? sanitize(user) : req.user);
});

/**
 * GET /api/auth/providers
 * Public endpoint reporting which social auth providers are configured on backend
 */
const getAuthProviders = asyncHandler(async (_req, res) => {
  res.json({
    google: Boolean(process.env.GOOGLE_CLIENT_ID),
    microsoft: Boolean(process.env.MICROSOFT_CLIENT_ID),
    phone: false,
  });
});

/**
 * POST /api/auth/oauth
 * Verifies Google (idToken or accessToken) or Microsoft (accessToken) server-side,
 * logs in existing users (with tenant checks), or registers new Member/Leader users.
 */
const oauthLogin = asyncHandler(async (req, res) => {
  const { provider, idToken, accessToken, entityId, role = 'member' } = req.body || {};
  if (!['google', 'microsoft'].includes(provider)) {
    return res.status(400).json({ message: 'Unsupported OAuth provider. Use google or microsoft.' });
  }
  if (!idToken && !accessToken) {
    return res.status(400).json({ message: 'OAuth token is required.' });
  }

  let verifiedEmail = '';
  let verifiedName = '';

  if (provider === 'google') {
    if (idToken) {
      const r = await fetch(`https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(idToken)}`);
      if (!r.ok) {
        return res.status(401).json({ message: 'Invalid or expired Google ID token.' });
      }
      const info = await r.json();
      if (process.env.GOOGLE_CLIENT_ID && info.aud !== process.env.GOOGLE_CLIENT_ID) {
        return res.status(401).json({ message: 'Google token audience mismatch.' });
      }
      if (info.email_verified !== 'true' && info.email_verified !== true) {
        return res.status(401).json({ message: 'Google email is not verified.' });
      }
      verifiedEmail = String(info.email || '').trim().toLowerCase();
      verifiedName = String(info.name || verifiedEmail.split('@')[0] || 'User').trim();
    } else {
      const r = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      if (!r.ok) {
        return res.status(401).json({ message: 'Invalid or expired Google access token.' });
      }
      const info = await r.json();
      if (!info.email) {
        return res.status(401).json({ message: 'Google account did not return an email address.' });
      }
      verifiedEmail = String(info.email).trim().toLowerCase();
      verifiedName = String(info.name || verifiedEmail.split('@')[0] || 'User').trim();
    }
  } else if (provider === 'microsoft') {
    if (!accessToken) {
      return res.status(400).json({ message: 'Microsoft accessToken is required.' });
    }
    const r = await fetch('https://graph.microsoft.com/v1.0/me', {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    if (!r.ok) {
      return res.status(401).json({ message: 'Invalid or expired Microsoft access token.' });
    }
    const info = await r.json();
    verifiedEmail = String(info.mail || info.userPrincipalName || '').trim().toLowerCase();
    if (!verifiedEmail || !verifiedEmail.includes('@')) {
      return res.status(401).json({ message: 'Microsoft account did not return a valid email address.' });
    }
    verifiedName = String(info.displayName || verifiedEmail.split('@')[0] || 'User').trim();
  }

  if (!verifiedEmail) {
    return res.status(401).json({ message: 'Could not verify email from OAuth provider.' });
  }

  let user = (db.users || []).find((u) => u.email === verifiedEmail);
  let isNewUser = false;

  if (user) {
    const status = user.accountStatus || 'active';
    if (status === 'suspended' || status === 'deactivated') {
      return res.status(403).json({ message: `Your account has been ${status}. Contact an administrator.` });
    }
    const regStatus = user.registrationApprovalStatus || 'approved';
    if (regStatus === 'pending') {
      return res.status(403).json({ message: 'Your registration is pending approval by your Entity Administrator.' });
    }
    if (regStatus === 'rejected') {
      return res.status(403).json({ message: 'Your registration was declined.' });
    }
    if (!isSuperAdmin(user) && entityId && String(user.entityId || '') !== String(entityId)) {
      const targetEntity = findEntity(entityId);
      return res.status(403).json({
        message: `This account does not belong to ${targetEntity?.name || 'the selected entity'}. Please login via your registered entity portal.`,
      });
    }
  } else {
    const safeRole = role === 'leader' ? 'leader' : 'member';
    const targetEntity = entityId
      ? findEntity(entityId)
      : (db.entities || []).find((e) => e._id === 'ent-mitaoe' && e.status === 'active') ||
        (db.entities || []).find((e) => e.status === 'active' && e.approvalStatus === 'approved' && e.registrationPolicy === 'open') ||
        null;

    if (entityId && !targetEntity) {
      return res.status(404).json({ message: 'Selected entity not found.' });
    }
    if (targetEntity && (targetEntity.status !== 'active' || targetEntity.approvalStatus !== 'approved')) {
      return res.status(403).json({ message: `${targetEntity.name} is currently unavailable.` });
    }

    const requiresAdminApproval = targetEntity?.registrationPolicy === 'admin_approval_required';
    const randomPass = uid() + uid();
    const hashedPassword = await bcrypt.hash(randomPass, 10);

    user = {
      _id: 'u-' + uid().slice(0, 10),
      name: verifiedName,
      email: verifiedEmail,
      mobile: '',
      password: hashedPassword,
      role: safeRole,
      oauthProvider: provider,
      entityId: targetEntity ? targetEntity._id : null,
      entityCategory: targetEntity ? targetEntity.category : '',
      college: targetEntity?.category === 'institute' ? targetEntity.name : '',
      course: '',
      year: '',
      branch: '',
      officialEmail: '',
      officialEmailVerified: false,
      registrationApprovalStatus: requiresAdminApproval ? 'pending' : 'approved',
      entityProfile: {},
      avatar: '',
      profilePicture: '',
      bio: '',
      github: '',
      linkedin: '',
      skills: [],
      interests: [],
      certificates: [],
      quizScores: [],
      reliabilityScore: 75,
      totalReviews: 0,
      averageRating: 0,
      isVerified: true,
      accountStatus: 'active',
      createdAt: now(),
    };

    db.users.push(user);
    save();
    isNewUser = true;

    if (requiresAdminApproval && targetEntity) {
      return res.status(201).json({
        pendingApproval: true,
        message: `Account created via ${provider === 'google' ? 'Google' : 'Microsoft'}. Your registration is pending approval by the ${targetEntity.name} Entity Administrator.`,
        user: sanitize(user),
      });
    }
  }

  return res.json({ ...authPayload(user), isNewUser });
});

module.exports = { register, login, me, sendOfficialOtp, verifyOfficialOtp, uploadRegisterPhoto, getAuthProviders, oauthLogin };
