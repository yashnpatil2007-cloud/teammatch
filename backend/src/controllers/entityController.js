const bcrypt = require('bcryptjs');
const { db, save, uid, now } = require('../data/store');
const { asyncHandler } = require('../utils/generateToken');
const { recordAudit } = require('../utils/audit');
const { createNotification } = require('../utils/notify');
const { storageService } = require('../services/storageService');
const { isSuperAdmin, findEntity } = require('../middleware/tenant');
const { publicUser } = require('../middleware/auth');

const VALID_CATEGORIES = ['organization', 'institute', 'company'];
const VALID_POLICIES = ['open', 'official_email_required', 'admin_approval_required'];

const slugify = (text) =>
  String(text || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'entity-' + uid().slice(0, 4);

const uniqueSlug = (name, excludeId = null) => {
  const base = slugify(name);
  let candidate = base;
  let i = 2;
  while (
    (db.entities || []).some(
      (e) => e.slug === candidate && (!excludeId || String(e._id) !== String(excludeId))
    )
  ) {
    candidate = `${base}-${i++}`;
  }
  return candidate;
};

const normalizeDomains = (raw) => {
  if (!raw) return [];
  const arr = Array.isArray(raw) ? raw : String(raw).split(',');
  return Array.from(
    new Set(
      arr
        .map((d) => String(d).trim().toLowerCase().replace(/^@/, ''))
        .filter((d) => d && d.includes('.'))
    )
  );
};

const enrichEntity = (e) => {
  if (!e) return e;
  const eid = String(e._id);
  const users = (db.users || []).filter((u) => String(u.entityId || '') === eid);
  const teams = (db.teams || []).filter((t) => String(t.entityId || '') === eid);
  const competitions = (db.competitions || []).filter((c) => String(c.entityId || '') === eid);
  const problems = (db.problems || []).filter((p) => String(p.entityId || '') === eid);
  const submissions = (db.submissions || []).filter((s) => String(s.entityId || '') === eid);
  const adminUser = (db.users || []).find(
    (u) => u._id === e.adminUserId || (u.role === 'entity_admin' && String(u.entityId || '') === eid)
  );

  return {
    ...e,
    stats: {
      usersCount: users.length,
      approvedUsersCount: users.filter((u) => (u.registrationApprovalStatus || 'approved') === 'approved').length,
      pendingApprovalsCount: users.filter((u) => u.registrationApprovalStatus === 'pending').length,
      teamsCount: teams.length,
      competitionsCount: competitions.length,
      problemsCount: problems.length,
      submissionsCount: submissions.length,
    },
    adminUser: adminUser
      ? { _id: adminUser._id, name: adminUser.name, email: adminUser.email }
      : null,
  };
};

const DEFAULT_LOGO_ADJUST = { zoom: 1, x: 50, y: 50, fit: 'contain' };
const DEFAULT_BANNER_ADJUST = { zoom: 1, x: 50, y: 50, fit: 'cover' };

const sanitizeAdjust = (raw, fallback) => {
  if (!raw || typeof raw !== 'object') return { ...fallback };
  const clamp = (n, min, max, d) => {
    const num = Number(n);
    if (!Number.isFinite(num)) return d;
    return Math.min(max, Math.max(min, Number(num.toFixed(2))));
  };
  return {
    zoom: clamp(raw.zoom, 0.5, 2.5, fallback.zoom),
    x: clamp(raw.x, 0, 100, fallback.x),
    y: clamp(raw.y, 0, 100, fallback.y),
    fit: raw.fit === 'cover' || raw.fit === 'contain' ? raw.fit : fallback.fit,
  };
};

// ==========================================
// PUBLIC DISCOVERY & ENTITY REQUEST ENDPOINTS
// ==========================================

/**
 * GET /api/entities
 * Public searchable list of approved and active entities by category
 */
const listPublicEntities = asyncHandler(async (req, res) => {
  const { category, q } = req.query;
  let list = (db.entities || []).filter(
    (e) => e.approvalStatus === 'approved' && e.status === 'active'
  );

  if (category && VALID_CATEGORIES.includes(String(category).toLowerCase())) {
    list = list.filter((e) => e.category === String(category).toLowerCase());
  }

  if (q && String(q).trim()) {
    const term = String(q).trim().toLowerCase();
    list = list.filter(
      (e) =>
        (e.name || '').toLowerCase().includes(term) ||
        (e.city || '').toLowerCase().includes(term) ||
        (e.state || '').toLowerCase().includes(term) ||
        (e.description || '').toLowerCase().includes(term) ||
        (e.approvedDomains || []).some((d) => d.toLowerCase().includes(term))
    );
  }

  list.sort((a, b) => {
    if (a.isVerified !== b.isVerified) return b.isVerified ? 1 : -1;
    return String(a.name).localeCompare(String(b.name));
  });

  res.json(
    list.map((e) => ({
      _id: e._id,
      name: e.name,
      slug: e.slug,
      category: e.category,
      logoUrl: e.logoUrl || '',
      bannerUrl: e.bannerUrl || '',
      logoAdjust: sanitizeAdjust(e.logoAdjust, DEFAULT_LOGO_ADJUST),
      bannerAdjust: sanitizeAdjust(e.bannerAdjust, DEFAULT_BANNER_ADJUST),
      description: e.description || '',
      tagline: e.tagline || 'Connect. Collaborate. Build Better Teams.',
      website: e.website || '',
      city: e.city || '',
      state: e.state || '',
      country: e.country || 'India',
      approvedDomains: e.approvedDomains || [],
      registrationPolicy: e.registrationPolicy || 'open',
      studentIdRequired: !!e.studentIdRequired,
      isVerified: !!e.isVerified,
      status: e.status,
      approvalStatus: e.approvalStatus,
      memberCount: (db.users || []).filter(
        (u) => String(u.entityId || '') === String(e._id) && (u.registrationApprovalStatus || 'approved') === 'approved'
      ).length,
    }))
  );
});

/**
 * GET /api/entities/:slugOrId
 * Public entity welcome metadata
 */
const getPublicEntity = asyncHandler(async (req, res) => {
  const entity = findEntity(req.params.slugOrId);
  if (!entity) {
    return res.status(404).json({ message: 'Entity not found.' });
  }
  if (entity.approvalStatus !== 'approved' || entity.status !== 'active') {
    return res.status(403).json({
      message: 'This entity is currently inactive or awaiting Super Admin verification.',
    });
  }
  const enriched = enrichEntity(entity);
  res.json({
    _id: enriched._id,
    name: enriched.name,
    slug: enriched.slug,
    category: enriched.category,
    logoUrl: enriched.logoUrl || '',
    bannerUrl: enriched.bannerUrl || '',
    logoAdjust: sanitizeAdjust(enriched.logoAdjust, DEFAULT_LOGO_ADJUST),
    bannerAdjust: sanitizeAdjust(enriched.bannerAdjust, DEFAULT_BANNER_ADJUST),
    description: enriched.description || '',
    tagline: enriched.tagline || 'Connect. Collaborate. Build Better Teams.',
    website: enriched.website || '',
    city: enriched.city || '',
    state: enriched.state || '',
    country: enriched.country || 'India',
    approvedDomains: enriched.approvedDomains || [],
    registrationPolicy: enriched.registrationPolicy || 'open',
    studentIdRequired: !!enriched.studentIdRequired,
    isVerified: !!enriched.isVerified,
    status: enriched.status,
    approvalStatus: enriched.approvalStatus,
    stats: {
      membersCount: enriched.stats.approvedUsersCount,
      teamsCount: enriched.stats.teamsCount,
      competitionsCount: enriched.stats.competitionsCount,
    },
  });
});

/**
 * POST /api/entities/request
 * Public endpoint to request onboarding a missing Institute / Company / Organization
 */
const submitEntityRequest = asyncHandler(async (req, res) => {
  const {
    name,
    category,
    officialDomain = '',
    website = '',
    city = '',
    state = '',
    country = 'India',
    requesterName,
    requesterEmail,
    requesterPhone = '',
    requesterRole = 'Representative',
    reason = '',
  } = req.body;

  if (!name || !category || !requesterName || !requesterEmail) {
    return res.status(400).json({
      message: 'Entity name, category, requester name, and requester email are required.',
    });
  }
  if (!VALID_CATEGORIES.includes(category)) {
    return res.status(400).json({ message: 'Invalid entity category.' });
  }
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(String(requesterEmail).trim())) {
    return res.status(400).json({ message: 'Please provide a valid requester email address.' });
  }

  db.entityRequests = db.entityRequests || [];
  const existingEntity = (db.entities || []).find(
    (e) => e.name.toLowerCase() === String(name).trim().toLowerCase() && e.category === category
  );
  if (existingEntity) {
    return res.status(400).json({
      message: `${existingEntity.name} is already registered on TeamMatch. Search and select it from the list.`,
    });
  }

  const request = {
    _id: 'ereq-' + uid().slice(0, 10),
    name: String(name).trim(),
    category,
    officialDomain: String(officialDomain || '').trim().toLowerCase().replace(/^@/, ''),
    website: String(website || '').trim(),
    city: String(city || '').trim(),
    state: String(state || '').trim(),
    country: String(country || 'India').trim(),
    requesterName: String(requesterName).trim(),
    requesterEmail: String(requesterEmail).trim().toLowerCase(),
    requesterPhone: String(requesterPhone || '').trim(),
    requesterRole: String(requesterRole || 'Representative').trim(),
    reason: String(reason || '').trim(),
    status: 'pending',
    rejectionReason: '',
    reviewedBy: '',
    reviewedAt: null,
    createdEntityId: '',
    createdAt: now(),
    updatedAt: now(),
  };

  db.entityRequests.unshift(request);
  save();

  // Notify Super Admins
  (db.users || [])
    .filter((u) => isSuperAdmin(u))
    .forEach((sa) => {
      createNotification({
        recipient: sa._id,
        type: 'general',
        title: 'New Entity Onboarding Request',
        message: `${request.requesterName} requested adding ${request.name} (${request.category}).`,
        link: '/dashboard/admin/entities',
      });
    });

  res.status(201).json({
    message: 'Your entity request has been submitted for TeamMatch Super Admin approval.',
    request,
  });
});

// ==========================================
// SUPER ADMIN ENTITY MANAGEMENT ENDPOINTS
// ==========================================

/**
 * GET /api/entities/admin/all
 */
const adminListEntities = asyncHandler(async (req, res) => {
  const { category, status, q } = req.query;
  let list = [...(db.entities || [])];
  if (category && category !== 'all') list = list.filter((e) => e.category === category);
  if (status && status !== 'all') list = list.filter((e) => e.status === status);
  if (q && String(q).trim()) {
    const term = String(q).trim().toLowerCase();
    list = list.filter(
      (e) =>
        (e.name || '').toLowerCase().includes(term) ||
        (e.city || '').toLowerCase().includes(term) ||
        (e.approvedDomains || []).some((d) => d.includes(term))
    );
  }
  list.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
  res.json(list.map(enrichEntity));
});

/**
 * POST /api/entities/upload-logo
 */
const uploadEntityLogo = asyncHandler(async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ message: 'Please select an entity logo image file.' });
  }
  try {
    storageService.validateImageFile(req.file);
  } catch (err) {
    return res.status(400).json({ message: err.message });
  }

  const saved = await storageService.processUpload(req.file, 'entities');
  res.status(200).json({
    logoUrl: saved.url,
    url: saved.url,
    provider: saved.provider,
  });
});

/**
 * POST /api/entities/upload-banner (and /api/entity-admin/upload-banner)
 */
const uploadEntityBanner = asyncHandler(async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ message: 'Please select an entity banner image file.' });
  }
  try {
    storageService.validateImageFile(req.file);
  } catch (err) {
    return res.status(400).json({ message: err.message });
  }

  const saved = await storageService.processUpload(req.file, 'entities');
  res.status(200).json({
    bannerUrl: saved.url,
    url: saved.url,
    provider: saved.provider,
  });
});

/**
 * POST /api/entities
 * Super Admin creates a new entity (and optionally assigns/creates an Entity Admin)
 */
const adminCreateEntity = asyncHandler(async (req, res) => {
  const {
    name,
    category,
    logoUrl = '',
    bannerUrl = '',
    logoAdjust,
    bannerAdjust,
    description = '',
    tagline = 'Connect. Collaborate. Build Better Teams.',
    website = '',
    city = '',
    state = '',
    country = 'India',
    approvedDomains = [],
    registrationPolicy = 'open',
    studentIdRequired = false,
    isVerified = true,
    status = 'active',
    adminEmail,
    adminName,
    adminPassword,
  } = req.body;

  if (!name || !category) {
    return res.status(400).json({ message: 'Entity name and category are required.' });
  }
  if (!VALID_CATEGORIES.includes(category)) {
    return res.status(400).json({ message: 'Category must be organization, institute, or company.' });
  }
  if (!VALID_POLICIES.includes(registrationPolicy)) {
    return res.status(400).json({ message: 'Invalid registrationPolicy.' });
  }

  const cleanName = String(name).trim();
  const entityId = 'ent-' + uid().slice(0, 8);
  const entity = {
    _id: entityId,
    name: cleanName,
    slug: uniqueSlug(cleanName),
    category,
    logoUrl: String(logoUrl || '').trim(),
    bannerUrl: String(bannerUrl || '').trim(),
    logoAdjust: sanitizeAdjust(logoAdjust, DEFAULT_LOGO_ADJUST),
    bannerAdjust: sanitizeAdjust(bannerAdjust, DEFAULT_BANNER_ADJUST),
    description: String(description || '').trim(),
    tagline: String(tagline || 'Connect. Collaborate. Build Better Teams.').trim(),
    website: String(website || '').trim(),
    city: String(city || '').trim(),
    state: String(state || '').trim(),
    country: String(country || 'India').trim(),
    approvedDomains: normalizeDomains(approvedDomains),
    registrationPolicy,
    studentIdRequired: !!studentIdRequired,
    isVerified: !!isVerified,
    status: ['active', 'inactive', 'pending'].includes(status) ? status : 'active',
    approvalStatus: 'approved',
    adminUserId: '',
    settings: {
      maxTeamSize: Number(req.body.maxTeamSize || 5),
      allowTeamCreation: req.body.allowTeamCreation !== false,
      allowExternalCompetitions: !!req.body.allowExternalCompetitions,
      requireOfficialEmailOtp: registrationPolicy === 'official_email_required',
    },
    createdBy: req.user._id,
    createdAt: now(),
    updatedAt: now(),
  };

  if (adminEmail && adminPassword) {
    const cleanAdminEmail = String(adminEmail).trim().toLowerCase();
    if (db.users.find((u) => u.email === cleanAdminEmail)) {
      return res.status(400).json({ message: `An account with email ${cleanAdminEmail} already exists.` });
    }
    const adminUser = {
      _id: 'u-' + uid().slice(0, 10),
      name: String(adminName || `${cleanName} Admin`).trim(),
      email: cleanAdminEmail,
      password: await bcrypt.hash(String(adminPassword), 10),
      role: 'entity_admin',
      entityId: entity._id,
      entityCategory: entity.category,
      avatar: '',
      profilePicture: '',
      bio: `Entity Administrator for ${cleanName}`,
      skills: [],
      certificates: [],
      quizScores: [],
      reliabilityScore: 95,
      totalReviews: 0,
      averageRating: 0,
      isVerified: true,
      registrationApprovalStatus: 'approved',
      accountStatus: 'active',
      createdAt: now(),
    };
    db.users.push(adminUser);
    entity.adminUserId = adminUser._id;
  }

  db.entities.unshift(entity);
  save();

  recordAudit({
    actor: req.user,
    action: 'entity_created',
    targetType: 'entity',
    targetId: entity._id,
    entityId: entity._id,
    details: `Super Admin created entity "${entity.name}" (${entity.category})`,
  });

  res.status(201).json(enrichEntity(entity));
});

/**
 * PUT /api/entities/:id
 * Super Admin edits an entity
 */
const adminUpdateEntity = asyncHandler(async (req, res) => {
  const entity = findEntity(req.params.id);
  if (!entity) return res.status(404).json({ message: 'Entity not found.' });

  const {
    name,
    category,
    logoUrl,
    bannerUrl,
    logoAdjust,
    bannerAdjust,
    description,
    tagline,
    website,
    city,
    state,
    country,
    approvedDomains,
    registrationPolicy,
    studentIdRequired,
    isVerified,
    status,
    approvalStatus,
    settings,
  } = req.body;

  if (name !== undefined && String(name).trim()) {
    entity.name = String(name).trim();
    entity.slug = uniqueSlug(entity.name, entity._id);
  }
  if (category !== undefined && VALID_CATEGORIES.includes(category)) {
    entity.category = category;
  }
  if (logoUrl !== undefined) entity.logoUrl = String(logoUrl || '').trim();
  if (bannerUrl !== undefined) entity.bannerUrl = String(bannerUrl || '').trim();
  if (logoAdjust !== undefined) entity.logoAdjust = sanitizeAdjust(logoAdjust, DEFAULT_LOGO_ADJUST);
  if (bannerAdjust !== undefined) entity.bannerAdjust = sanitizeAdjust(bannerAdjust, DEFAULT_BANNER_ADJUST);
  if (description !== undefined) entity.description = String(description || '').trim();
  if (tagline !== undefined) entity.tagline = String(tagline || '').trim();
  if (website !== undefined) entity.website = String(website || '').trim();
  if (city !== undefined) entity.city = String(city || '').trim();
  if (state !== undefined) entity.state = String(state || '').trim();
  if (country !== undefined) entity.country = String(country || '').trim();
  if (approvedDomains !== undefined) entity.approvedDomains = normalizeDomains(approvedDomains);
  if (registrationPolicy !== undefined && VALID_POLICIES.includes(registrationPolicy)) {
    entity.registrationPolicy = registrationPolicy;
  }
  if (studentIdRequired !== undefined) entity.studentIdRequired = !!studentIdRequired;
  if (isVerified !== undefined) entity.isVerified = !!isVerified;
  if (status !== undefined && ['active', 'inactive', 'pending'].includes(status)) entity.status = status;
  if (approvalStatus !== undefined && ['approved', 'pending', 'rejected'].includes(approvalStatus)) {
    entity.approvalStatus = approvalStatus;
  }
  if (settings && typeof settings === 'object') {
    entity.settings = { ...(entity.settings || {}), ...settings };
  }

  entity.updatedAt = now();
  save();

  recordAudit({
    actor: req.user,
    action: 'entity_updated',
    targetType: 'entity',
    targetId: entity._id,
    entityId: entity._id,
    details: `Super Admin updated entity "${entity.name}"`,
  });

  res.json(enrichEntity(entity));
});

/**
 * PATCH /api/entities/:id/status
 * Super Admin toggles entity status, verification, or approvalStatus
 */
const adminPatchEntityStatus = asyncHandler(async (req, res) => {
  const entity = findEntity(req.params.id);
  if (!entity) return res.status(404).json({ message: 'Entity not found.' });

  const { status, isVerified, approvalStatus } = req.body;
  if (status && ['active', 'inactive', 'pending'].includes(status)) entity.status = status;
  if (isVerified !== undefined) entity.isVerified = !!isVerified;
  if (approvalStatus && ['approved', 'pending', 'rejected'].includes(approvalStatus)) {
    entity.approvalStatus = approvalStatus;
  }
  entity.updatedAt = now();
  save();

  recordAudit({
    actor: req.user,
    action: 'entity_status_changed',
    targetType: 'entity',
    targetId: entity._id,
    entityId: entity._id,
    details: `Status=${entity.status}, Verified=${entity.isVerified}, Approval=${entity.approvalStatus}`,
  });

  res.json(enrichEntity(entity));
});

/**
 * DELETE /api/entities/:id
 */
const adminDeleteEntity = asyncHandler(async (req, res) => {
  const idx = (db.entities || []).findIndex((e) => e._id === req.params.id);
  if (idx === -1) return res.status(404).json({ message: 'Entity not found.' });

  const entity = db.entities[idx];
  const userCount = (db.users || []).filter((u) => String(u.entityId || '') === String(entity._id)).length;
  if (userCount > 0 && req.query.force !== 'true') {
    entity.status = 'inactive';
    entity.updatedAt = now();
    save();
    return res.json({
      message: `Entity "${entity.name}" has ${userCount} registered users and was deactivated safely (pass ?force=true to hard-delete).`,
      deactivated: true,
      entity: enrichEntity(entity),
    });
  }

  db.entities.splice(idx, 1);
  save();
  recordAudit({
    actor: req.user,
    action: 'entity_deleted',
    targetType: 'entity',
    targetId: entity._id,
    details: `Deleted entity "${entity.name}"`,
  });
  res.json({ message: `Entity "${entity.name}" deleted.`, deleted: true });
});

/**
 * POST /api/entities/:id/assign-admin
 * Super Admin creates or assigns an Entity Admin for an entity
 */
const adminAssignEntityAdmin = asyncHandler(async (req, res) => {
  const entity = findEntity(req.params.id);
  if (!entity) return res.status(404).json({ message: 'Entity not found.' });

  const { userId, name, email, password } = req.body;
  let adminUser;

  if (userId) {
    adminUser = (db.users || []).find((u) => u._id === userId);
    if (!adminUser) return res.status(404).json({ message: 'User not found.' });
    if (isSuperAdmin(adminUser)) {
      return res.status(400).json({ message: 'Cannot demote a Super Admin to Entity Admin.' });
    }
    adminUser.role = 'entity_admin';
    adminUser.entityId = entity._id;
    adminUser.entityCategory = entity.category;
    adminUser.registrationApprovalStatus = 'approved';
  } else {
    if (!email || !password || !name) {
      return res.status(400).json({ message: 'name, email, and password are required to create a new Entity Admin.' });
    }
    const cleanEmail = String(email).trim().toLowerCase();
    if (db.users.find((u) => u.email === cleanEmail)) {
      return res.status(400).json({ message: 'Email already exists.' });
    }
    adminUser = {
      _id: 'u-' + uid().slice(0, 10),
      name: String(name).trim(),
      email: cleanEmail,
      password: await bcrypt.hash(String(password), 10),
      role: 'entity_admin',
      entityId: entity._id,
      entityCategory: entity.category,
      avatar: '',
      profilePicture: '',
      bio: `Entity Administrator for ${entity.name}`,
      skills: [],
      certificates: [],
      quizScores: [],
      reliabilityScore: 95,
      totalReviews: 0,
      averageRating: 0,
      isVerified: true,
      registrationApprovalStatus: 'approved',
      accountStatus: 'active',
      createdAt: now(),
    };
    db.users.push(adminUser);
  }

  entity.adminUserId = adminUser._id;
  entity.updatedAt = now();
  save();

  recordAudit({
    actor: req.user,
    action: 'entity_admin_assigned',
    targetType: 'entity',
    targetId: entity._id,
    entityId: entity._id,
    details: `Assigned ${adminUser.email} as Entity Admin for ${entity.name}`,
  });

  res.json({
    message: `${adminUser.name} assigned as Entity Admin for ${entity.name}.`,
    entity: enrichEntity(entity),
    adminUser: publicUser(adminUser),
  });
});

/**
 * GET /api/entities/admin/requests
 */
const adminListEntityRequests = asyncHandler(async (req, res) => {
  const { status } = req.query;
  let list = [...(db.entityRequests || [])];
  if (status && status !== 'all') {
    list = list.filter((r) => r.status === status);
  }
  list.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
  res.json(list);
});

/**
 * PUT /api/entities/admin/requests/:requestId
 * Super Admin approves or rejects a requested entity
 */
const adminReviewEntityRequest = asyncHandler(async (req, res) => {
  const request = (db.entityRequests || []).find((r) => r._id === req.params.requestId);
  if (!request) return res.status(404).json({ message: 'Entity request not found.' });

  const { action, rejectionReason = '', registrationPolicy = 'open', isVerified = true } = req.body;
  if (!['approve', 'reject'].includes(action)) {
    return res.status(400).json({ message: 'action must be approve or reject.' });
  }

  if (action === 'reject') {
    request.status = 'rejected';
    request.rejectionReason = String(rejectionReason || 'Did not meet verification criteria.').trim();
    request.reviewedBy = req.user._id;
    request.reviewedAt = now();
    request.updatedAt = now();
    save();
    return res.json({ message: 'Entity request rejected.', request });
  }

  // Approve and auto-create entity if not already created
  let createdEntity = (db.entities || []).find((e) => e._id === request.createdEntityId);
  if (!createdEntity) {
    createdEntity = {
      _id: 'ent-' + uid().slice(0, 8),
      name: request.name,
      slug: uniqueSlug(request.name),
      category: request.category,
      logoUrl: '',
      description: request.reason || `Verified ${request.category} workspace on TeamMatch.`,
      tagline: 'Connect. Collaborate. Build Better Teams.',
      website: request.website || '',
      city: request.city || '',
      state: request.state || '',
      country: request.country || 'India',
      approvedDomains: request.officialDomain ? normalizeDomains([request.officialDomain]) : [],
      registrationPolicy: VALID_POLICIES.includes(registrationPolicy) ? registrationPolicy : 'open',
      studentIdRequired: false,
      isVerified: !!isVerified,
      status: 'active',
      approvalStatus: 'approved',
      adminUserId: '',
      settings: {
        maxTeamSize: 5,
        allowTeamCreation: true,
        allowExternalCompetitions: false,
        requireOfficialEmailOtp: registrationPolicy === 'official_email_required',
      },
      createdBy: req.user._id,
      createdAt: now(),
      updatedAt: now(),
    };
    db.entities.unshift(createdEntity);
  } else {
    createdEntity.approvalStatus = 'approved';
    createdEntity.status = 'active';
    createdEntity.isVerified = !!isVerified;
  }

  request.status = 'approved';
  request.reviewedBy = req.user._id;
  request.reviewedAt = now();
  request.createdEntityId = createdEntity._id;
  request.updatedAt = now();
  save();

  recordAudit({
    actor: req.user,
    action: 'entity_request_approved',
    targetType: 'entity',
    targetId: createdEntity._id,
    entityId: createdEntity._id,
    details: `Approved onboarding request for "${createdEntity.name}" (${createdEntity.category})`,
  });

  res.json({
    message: `Entity "${createdEntity.name}" approved and is now live for public selection!`,
    request,
    entity: enrichEntity(createdEntity),
  });
});

/**
 * GET /api/entities/admin/analytics
 * Platform-wide multi-tenant analytics for Super Admin
 */
const adminGetPlatformAnalytics = asyncHandler(async (req, res) => {
  const entities = db.entities || [];
  const requests = db.entityRequests || [];
  const users = db.users || [];
  const teams = db.teams || [];
  const competitions = db.competitions || [];
  const problems = db.problems || [];
  const submissions = db.submissions || [];

  const byCategory = {
    organization: entities.filter((e) => e.category === 'organization').length,
    institute: entities.filter((e) => e.category === 'institute').length,
    company: entities.filter((e) => e.category === 'company').length,
  };

  const entityBreakdown = entities.map((e) => {
    const enr = enrichEntity(e);
    return {
      _id: e._id,
      name: e.name,
      category: e.category,
      status: e.status,
      isVerified: e.isVerified,
      registrationPolicy: e.registrationPolicy,
      ...enr.stats,
    };
  });

  res.json({
    totals: {
      entities: entities.length,
      activeEntities: entities.filter((e) => e.status === 'active' && e.approvalStatus === 'approved').length,
      verifiedEntities: entities.filter((e) => e.isVerified).length,
      pendingEntityRequests: requests.filter((r) => r.status === 'pending').length,
      users: users.length,
      pendingUserApprovals: users.filter((u) => u.registrationApprovalStatus === 'pending').length,
      teams: teams.length,
      competitions: competitions.length,
      problems: problems.length,
      submissions: submissions.length,
    },
    byCategory,
    entityBreakdown,
  });
});

// ==========================================
// ENTITY ADMIN SCOPED ENDPOINTS
// ==========================================

const resolveScopedEntityForAdmin = (req, res) => {
  if (isSuperAdmin(req.user)) {
    const eid = req.query.entityId || req.body?.entityId || req.params?.entityId;
    if (!eid) {
      res.status(400).json({ message: 'Super Admin must specify entityId to view entity admin panel.' });
      return null;
    }
    const entity = findEntity(eid);
    if (!entity) {
      res.status(404).json({ message: 'Entity not found.' });
      return null;
    }
    return entity;
  }

  // Entity Admin strictly locked to own entityId
  const requestedOther = req.query.entityId || req.body?.entityId || req.params?.entityId;
  if (requestedOther && String(requestedOther) !== String(req.user.entityId)) {
    recordAudit({
      actor: req.user,
      action: 'cross_tenant_admin_blocked',
      targetType: 'entity',
      targetId: String(requestedOther),
      entityId: req.user.entityId,
      details: `Entity Admin ${req.user.email} attempted to access entity ${requestedOther}`,
    });
    res.status(403).json({ message: 'Access denied: Entity Admin cannot manage or view another entity.' });
    return null;
  }

  const entity = findEntity(req.user.entityId);
  if (!entity) {
    res.status(404).json({ message: 'Assigned entity not found.' });
    return null;
  }
  return entity;
};

/**
 * GET /api/entity-admin/overview
 */
const entityAdminOverview = asyncHandler(async (req, res) => {
  const entity = resolveScopedEntityForAdmin(req, res);
  if (!entity) return;

  const eid = String(entity._id);
  const users = (db.users || []).filter((u) => String(u.entityId || '') === eid);
  const teams = (db.teams || []).filter((t) => String(t.entityId || '') === eid);
  const problems = (db.problems || []).filter((p) => String(p.entityId || '') === eid);
  const competitions = (db.competitions || []).filter((c) => String(c.entityId || '') === eid);
  const submissions = (db.submissions || []).filter((s) => String(s.entityId || '') === eid);
  const auditLogs = (db.auditLogs || [])
    .filter((a) => String(a.entityId || '') === eid)
    .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0))
    .slice(0, 20);

  const skillCounts = {};
  users.forEach((u) => {
    (u.skills || []).forEach((s) => {
      const k = String(s.name || '').toLowerCase().trim();
      if (k) skillCounts[k] = (skillCounts[k] || 0) + 1;
    });
  });
  const topSkills = Object.entries(skillCounts)
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 6);

  res.json({
    entity: enrichEntity(entity),
    totals: {
      users: users.length,
      members: users.filter((u) => u.role === 'member').length,
      leaders: users.filter((u) => u.role === 'leader').length,
      organizers: users.filter((u) => u.role === 'organizer').length,
      pendingApprovals: users.filter((u) => u.registrationApprovalStatus === 'pending').length,
      officialEmailVerified: users.filter((u) => u.officialEmailVerified).length,
      teams: teams.length,
      problems: problems.length,
      competitions: competitions.length,
      submissions: submissions.length,
      approvedSubmissions: submissions.filter((s) => s.status === 'approved').length,
    },
    topSkills,
    auditLogs,
  });
});

/**
 * GET /api/entity-admin/users
 */
const entityAdminListUsers = asyncHandler(async (req, res) => {
  const entity = resolveScopedEntityForAdmin(req, res);
  if (!entity) return;

  const eid = String(entity._id);
  const { approvalStatus, role, q } = req.query;
  let users = (db.users || []).filter((u) => String(u.entityId || '') === eid);

  if (approvalStatus && approvalStatus !== 'all') {
    users = users.filter((u) => (u.registrationApprovalStatus || 'approved') === approvalStatus);
  }
  if (role && role !== 'all') {
    users = users.filter((u) => u.role === role);
  }
  if (q && String(q).trim()) {
    const term = String(q).trim().toLowerCase();
    users = users.filter(
      (u) =>
        (u.name || '').toLowerCase().includes(term) ||
        (u.email || '').toLowerCase().includes(term) ||
        (u.officialEmail || '').toLowerCase().includes(term)
    );
  }

  users.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
  res.json(users.map(publicUser));
});

/**
 * PUT /api/entity-admin/users/:userId/approval
 */
const entityAdminApproveUser = asyncHandler(async (req, res) => {
  const entity = resolveScopedEntityForAdmin(req, res);
  if (!entity) return;

  const target = (db.users || []).find((u) => u._id === req.params.userId);
  if (!target) return res.status(404).json({ message: 'User not found.' });
  if (String(target.entityId || '') !== String(entity._id)) {
    return res.status(403).json({ message: 'Access denied: user belongs to a different entity.' });
  }

  const { action, reason = '' } = req.body;
  if (!['approve', 'reject'].includes(action)) {
    return res.status(400).json({ message: 'action must be approve or reject.' });
  }

  target.registrationApprovalStatus = action === 'approve' ? 'approved' : 'rejected';
  target.registrationApprovedBy = req.user._id;
  target.registrationApprovedAt = now();
  target.registrationRejectionReason = action === 'reject' ? String(reason || '').trim() : '';
  if (action === 'approve') target.accountStatus = 'active';
  save();

  recordAudit({
    actor: req.user,
    action: `entity_user_${action}d`,
    targetType: 'user',
    targetId: target._id,
    entityId: entity._id,
    details: `${action.toUpperCase()} registration for ${target.email}`,
  });

  res.json({
    message: `${target.name}'s registration has been ${action === 'approve' ? 'approved' : 'rejected'}.`,
    user: publicUser(target),
  });
});

/**
 * PUT /api/entity-admin/users/:userId/role
 */
const entityAdminUpdateUserRole = asyncHandler(async (req, res) => {
  const entity = resolveScopedEntityForAdmin(req, res);
  if (!entity) return;

  const target = (db.users || []).find((u) => u._id === req.params.userId);
  if (!target) return res.status(404).json({ message: 'User not found.' });
  if (String(target.entityId || '') !== String(entity._id)) {
    return res.status(403).json({ message: 'Access denied: user belongs to a different entity.' });
  }
  if (isSuperAdmin(target)) {
    return res.status(403).json({ message: 'Cannot modify a Super Admin account.' });
  }

  const { role } = req.body;
  const ALLOWED_ENTITY_ROLES = ['member', 'leader', 'organizer', 'entity_admin'];
  if (!ALLOWED_ENTITY_ROLES.includes(role)) {
    return res.status(400).json({ message: 'Invalid role for entity scope.' });
  }

  const prev = target.role;
  target.role = role;
  save();

  recordAudit({
    actor: req.user,
    action: 'entity_user_role_updated',
    targetType: 'user',
    targetId: target._id,
    entityId: entity._id,
    previousValue: prev,
    newValue: role,
    details: `Changed role of ${target.email} from ${prev} to ${role}`,
  });

  res.json({ message: `Updated role to ${role}.`, user: publicUser(target) });
});

/**
 * PUT /api/entity-admin/users/:userId/status
 */
const entityAdminUpdateUserStatus = asyncHandler(async (req, res) => {
  const entity = resolveScopedEntityForAdmin(req, res);
  if (!entity) return;

  const target = (db.users || []).find((u) => u._id === req.params.userId);
  if (!target) return res.status(404).json({ message: 'User not found.' });
  if (String(target.entityId || '') !== String(entity._id)) {
    return res.status(403).json({ message: 'Access denied: user belongs to a different entity.' });
  }
  if (target._id === req.user._id) {
    return res.status(400).json({ message: 'You cannot suspend your own account.' });
  }

  const { accountStatus, reason = '' } = req.body;
  if (!['active', 'suspended', 'deactivated'].includes(accountStatus)) {
    return res.status(400).json({ message: 'Invalid accountStatus.' });
  }

  target.accountStatus = accountStatus;
  target.statusReason = String(reason || '').trim();
  target.statusUpdatedAt = now();
  target.statusUpdatedBy = req.user._id;
  save();

  recordAudit({
    actor: req.user,
    action: 'entity_user_status_updated',
    targetType: 'user',
    targetId: target._id,
    entityId: entity._id,
    details: `Set ${target.email} status to ${accountStatus}`,
  });

  res.json({ message: `Account status set to ${accountStatus}.`, user: publicUser(target) });
});

/**
 * GET /api/entity-admin/settings & PUT /api/entity-admin/settings
 */
const entityAdminGetSettings = asyncHandler(async (req, res) => {
  const entity = resolveScopedEntityForAdmin(req, res);
  if (!entity) return;
  res.json({
    _id: entity._id,
    name: entity.name,
    category: entity.category,
    logoUrl: entity.logoUrl || '',
    bannerUrl: entity.bannerUrl || '',
    logoAdjust: sanitizeAdjust(entity.logoAdjust, DEFAULT_LOGO_ADJUST),
    bannerAdjust: sanitizeAdjust(entity.bannerAdjust, DEFAULT_BANNER_ADJUST),
    description: entity.description,
    tagline: entity.tagline,
    website: entity.website,
    approvedDomains: entity.approvedDomains || [],
    registrationPolicy: entity.registrationPolicy || 'open',
    studentIdRequired: !!entity.studentIdRequired,
    settings: entity.settings || {},
  });
});

const entityAdminUpdateSettings = asyncHandler(async (req, res) => {
  const entity = resolveScopedEntityForAdmin(req, res);
  if (!entity) return;

  const {
    logoUrl,
    bannerUrl,
    logoAdjust,
    bannerAdjust,
    tagline,
    description,
    website,
    registrationPolicy,
    studentIdRequired,
    settings,
  } = req.body;

  if (logoUrl !== undefined) {
    const nextLogo = String(logoUrl || '').trim();
    if (entity.logoUrl && entity.logoUrl !== nextLogo) {
      storageService.deleteFile(entity.logoUrl, 'entities').catch(() => {});
    }
    entity.logoUrl = nextLogo;
  }
  if (bannerUrl !== undefined) {
    const nextBanner = String(bannerUrl || '').trim();
    if (entity.bannerUrl && entity.bannerUrl !== nextBanner) {
      storageService.deleteFile(entity.bannerUrl, 'entities').catch(() => {});
    }
    entity.bannerUrl = nextBanner;
  }
  if (logoAdjust !== undefined) entity.logoAdjust = sanitizeAdjust(logoAdjust, DEFAULT_LOGO_ADJUST);
  if (bannerAdjust !== undefined) entity.bannerAdjust = sanitizeAdjust(bannerAdjust, DEFAULT_BANNER_ADJUST);
  if (tagline !== undefined) entity.tagline = String(tagline).trim();
  if (description !== undefined) entity.description = String(description).trim();
  if (website !== undefined) entity.website = String(website).trim();
  if (registrationPolicy !== undefined && VALID_POLICIES.includes(registrationPolicy)) {
    entity.registrationPolicy = registrationPolicy;
  }
  if (studentIdRequired !== undefined) entity.studentIdRequired = !!studentIdRequired;
  if (settings && typeof settings === 'object') {
    entity.settings = {
      ...(entity.settings || {}),
      maxTeamSize: Number(settings.maxTeamSize || entity.settings?.maxTeamSize || 5),
      allowTeamCreation: settings.allowTeamCreation !== undefined ? !!settings.allowTeamCreation : (entity.settings?.allowTeamCreation ?? true),
    };
  }

  entity.updatedAt = now();
  save();

  recordAudit({
    actor: req.user,
    action: 'entity_settings_updated',
    targetType: 'entity',
    targetId: entity._id,
    entityId: entity._id,
    details: `Entity Admin updated permitted settings for ${entity.name}`,
  });

  res.json({
    message: 'Entity settings saved successfully.',
    entity: enrichEntity(entity),
  });
});

module.exports = {
  listPublicEntities,
  getPublicEntity,
  submitEntityRequest,
  adminListEntities,
  uploadEntityLogo,
  uploadEntityBanner,
  adminCreateEntity,
  adminUpdateEntity,
  adminPatchEntityStatus,
  adminDeleteEntity,
  adminAssignEntityAdmin,
  adminListEntityRequests,
  adminReviewEntityRequest,
  adminGetPlatformAnalytics,
  entityAdminOverview,
  entityAdminListUsers,
  entityAdminApproveUser,
  entityAdminUpdateUserRole,
  entityAdminUpdateUserStatus,
  entityAdminGetSettings,
  entityAdminUpdateSettings,
};
