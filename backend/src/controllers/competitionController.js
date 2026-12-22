const { db, save, uid, now } = require('../data/store');
const { asyncHandler } = require('../utils/generateToken');
const { createNotification } = require('../utils/notify');
const { recordAudit } = require('../utils/audit');
const storageService = require('../services/storageService');
const { isSuperAdmin, getScopedEntityId, checkEntityAccess } = require('../middleware/tenant');

const isAssignedOrganizer = (comp, user) => {
  if (!comp || !user) return false;
  if (isSuperAdmin(user)) return true;
  if (String(comp.entityId || '') !== String(user.entityId || '')) return false;
  if (user.role === 'entity_admin') return true;
  if (user.role !== 'organizer') return false;
  const uidStr = String(user._id);
  const fullUser = (db.users || []).find((u) => u._id === uidStr);
  return (
    String(comp.organizer || '') === uidStr ||
    String(comp.createdBy || '') === uidStr ||
    (comp.assignedOrganizers || []).map(String).includes(uidStr) ||
    (comp.judges || []).some((j) => String(j.userId) === uidStr) ||
    (fullUser?.assignedCompetitions || []).map(String).includes(String(comp._id))
  );
};

const enrichPost = (post, comp, entity, viewerUserId) => {
  const likesArr = Array.isArray(post.likes) ? post.likes : [];
  const commentsArr = Array.isArray(post.comments) ? post.comments : [];
  const authorUser = (db.users || []).find((u) => String(u._id) === String(post.authorId));
  return {
    ...post,
    competitionId: comp._id,
    competitionTitle: comp.title,
    competitionCategory: comp.category || 'Hackathon',
    competitionStatus: comp.status,
    competitionMode: comp.mode || 'Online',
    competitionBannerUrl: comp.bannerUrl || '',
    entityName: entity?.name || '',
    entitySlug: entity?.slug || '',
    entityLogoUrl: entity?.logoUrl || '',
    entityVerified: Boolean(entity?.isVerified && entity?.approvalStatus === 'approved'),
    authorAvatar: post.authorAvatar || authorUser?.profilePicture || authorUser?.avatar || '',
    tags: Array.isArray(post.tags) ? post.tags : [],
    likes: likesArr,
    likesCount: likesArr.length,
    likedByMe: viewerUserId ? likesArr.map(String).includes(String(viewerUserId)) : false,
    comments: commentsArr,
    commentsCount: commentsArr.length,
    sharesCount: Number(post.sharesCount) || 0,
  };
};

const enrichCompetition = (comp, viewerUserId = null) => {
  const problems = (db.problems || []).filter((p) => p.competitionId === comp._id);
  const problemIds = new Set(problems.map((p) => p._id));
  const teams = (db.teams || []).filter(
    (t) => t.competitionId === comp._id || problemIds.has(t.problem)
  );
  const teamIds = new Set(teams.map((t) => t._id));
  const submissions = (db.submissions || []).filter(
    (s) => s.competitionId === comp._id || problemIds.has(s.problem) || teamIds.has(s.team)
  );
  const uniqueMembers = new Set();
  teams.forEach((t) => {
    if (t.leader) uniqueMembers.add(String(t.leader._id || t.leader));
    (t.members || []).forEach((m) => uniqueMembers.add(String(m._id || m)));
  });
  const orgUser = (db.users || []).find((u) => u._id === comp.organizer);
  const entity = comp.entityId ? (db.entities || []).find((e) => String(e._id) === String(comp.entityId)) : null;
  const assignedUsers = (comp.assignedOrganizers || [])
    .map((oid) => (db.users || []).find((u) => u._id === oid))
    .filter(Boolean)
    .map((u) => ({ _id: u._id, name: u.name, email: u.email, avatar: u.avatar }));
  const isOpenEvent = Boolean(
    comp.isOpen ||
      comp.visibility === 'open' ||
      (comp.eligibility || '').toLowerCase().includes('open')
  );
  const likesArr = Array.isArray(comp.likes) ? comp.likes : [];
  const reviewsArr = Array.isArray(comp.reviews) ? comp.reviews : [];
  const avgRating = reviewsArr.length
    ? Number((reviewsArr.reduce((acc, r) => acc + (Number(r.rating) || 0), 0) / reviewsArr.length).toFixed(1))
    : 0;
  const postsArr = Array.isArray(comp.posts)
    ? [...comp.posts]
        .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0))
        .map((p) => enrichPost(p, comp, entity, viewerUserId))
    : [];
  const discussionsArr = Array.isArray(comp.discussions) ? comp.discussions : [];

  return {
    ...comp,
    isOpen: isOpenEvent,
    prizePool: comp.prizePool || '',
    mode: ['Online', 'Offline', 'Hybrid'].includes(comp.mode) ? comp.mode : 'Online',
    fee: comp.fee || 'Free',
    contactEmail: comp.contactEmail || orgUser?.email || '',
    contactPhone: comp.contactPhone || orgUser?.mobile || orgUser?.phone || '',
    whatsappGroupUrl: comp.whatsappGroupUrl || '',
    rounds: Array.isArray(comp.rounds) ? comp.rounds : [],
    faqs: Array.isArray(comp.faqs) ? comp.faqs : [],
    discussions: discussionsArr,
    discussionsCount: discussionsArr.length,
    likesCount: likesArr.length,
    likedByMe: viewerUserId ? likesArr.map(String).includes(String(viewerUserId)) : false,
    sharesCount: Number(comp.sharesCount) || 0,
    reviews: reviewsArr,
    reviewsCount: reviewsArr.length,
    avgRating,
    posts: postsArr,
    postsCount: postsArr.length,
    registeredCount: uniqueMembers.size,
    entityName: entity?.name || '',
    entitySlug: entity?.slug || '',
    entityCategory: entity?.category || '',
    entityLogoUrl: entity?.logoUrl || '',
    entityVerified: Boolean(entity?.isVerified && entity?.approvalStatus === 'approved'),
    problemCount: problems.length,
    teamCount: teams.length,
    submissionCount: submissions.length,
    organizerDetails: orgUser
      ? { _id: orgUser._id, name: orgUser.name, email: orgUser.email, avatar: orgUser.avatar }
      : null,
    assignedOrganizerDetails: assignedUsers,
    stats: {
      problemsCount: problems.length,
      teamsCount: teams.length,
      submissionsCount: submissions.length,
      approvedCount: submissions.filter((s) => s.status === 'approved').length,
      registeredCount: uniqueMembers.size,
    },
  };
};

/**
 * GET /api/competitions
 * Public / role-scoped list of competitions
 * Supports ?open=true for public Unstop-style Open Hackathons directory
 */
const listCompetitions = asyncHandler(async (req, res) => {
  const { mine, status, q, open } = req.query;
  let list = [...(db.competitions || [])];

  if (open === 'true') {
    list = list.filter((c) => {
      if (c.status === 'draft') return false;
      return Boolean(
        c.isOpen ||
          c.visibility === 'open' ||
          (c.eligibility || '').toLowerCase().includes('open')
      );
    });
  } else {
    const scopedEntityId = req.user ? getScopedEntityId(req) : (req.query.entityId || null);
    if (scopedEntityId) {
      list = list.filter((c) => String(c.entityId || '') === String(scopedEntityId));
    }

    const user = req.user || null;
    if (!user || (!isSuperAdmin(user) && !['organizer', 'entity_admin'].includes(user.role))) {
      list = list.filter((c) => c.status !== 'draft');
    } else if (user.role === 'organizer') {
      if (mine === 'true') {
        list = list.filter((c) => isAssignedOrganizer(c, user));
      } else {
        list = list.filter((c) => c.status !== 'draft' || isAssignedOrganizer(c, user));
      }
    }
  }

  if (status && status !== 'all') {
    list = list.filter((c) => c.status === status);
  }
  if (q && String(q).trim()) {
    const term = String(q).trim().toLowerCase();
    list = list.filter(
      (c) =>
        (c.title || '').toLowerCase().includes(term) ||
        (c.description || '').toLowerCase().includes(term) ||
        (c.category || '').toLowerCase().includes(term)
    );
  }

  list.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
  const viewerId = req.user?._id || null;
  res.json(list.map((c) => enrichCompetition(c, viewerId)));
});

/**
 * GET /api/competitions/:id
 */
const getCompetition = asyncHandler(async (req, res) => {
  const comp = (db.competitions || []).find((c) => c._id === req.params.id);
  if (!comp) return res.status(404).json({ message: 'Competition not found' });
  const isOpenEvent = Boolean(
    comp.isOpen ||
      comp.visibility === 'open' ||
      (comp.eligibility || '').toLowerCase().includes('open')
  );
  if (req.user && !isOpenEvent && !checkEntityAccess(req, res, comp, 'competition')) return;

  if (comp.status === 'draft' && (!req.user || !isAssignedOrganizer(comp, req.user))) {
    return res.status(403).json({ message: 'Access denied: draft competition is restricted to assigned organizers and admins' });
  }

  const problems = (db.problems || []).filter(
    (p) => p.competitionId === comp._id && (p.status !== 'draft' || isAssignedOrganizer(comp, req.user))
  );

  res.json({
    ...enrichCompetition(comp, req.user?._id || null),
    problems,
  });
});

/**
 * POST /api/competitions
 * Organizer or Admin creates a competition
 */
const createCompetition = asyncHandler(async (req, res) => {
  const {
    title,
    description,
    bannerUrl = '',
    rules = '',
    eligibility = 'Open to verified university students and builders',
    category = 'Innovation Challenge',
    prizePool = '',
    isOpen = false,
    mode = 'Online',
    fee = 'Free',
    contactEmail = '',
    contactPhone = '',
    whatsappGroupUrl = '',
    registrationStart,
    registrationEnd,
    startDate,
    endDate,
    teamSizeMin = 2,
    teamSizeMax = 5,
    status = 'published',
    assignedOrganizers = [],
  } = req.body;

  if (!title || !String(title).trim()) {
    return res.status(400).json({ message: 'Competition title is required' });
  }
  if (!description || !String(description).trim()) {
    return res.status(400).json({ message: 'Competition description is required' });
  }

  const allowedStatuses = ['draft', 'published', 'ongoing', 'closed'];
  const settings = (db.settings || [])[0];
  let initialStatus = allowedStatuses.includes(status) ? status : 'published';
  if (req.user.role === 'organizer' && settings?.requireAdminApprovalForCompetitions && initialStatus === 'published') {
    initialStatus = 'draft';
  }

  const minSize = Math.max(1, Number(teamSizeMin) || 2);
  const maxSize = Math.max(minSize, Number(teamSizeMax) || 5);

  const compId = 'comp-' + uid().slice(0, 8);
  const resolvedEntityId = isSuperAdmin(req.user)
    ? (req.body.entityId || (db.entities || [])[0]?._id || 'ent-mitaoe')
    : req.user.entityId;
  const orgList = Array.isArray(assignedOrganizers) ? [...assignedOrganizers] : [];
  if (req.user.role === 'organizer' && !orgList.includes(req.user._id)) {
    orgList.push(req.user._id);
  }

  const primaryOrg = req.user.role === 'organizer' ? req.user._id : orgList[0] || req.user._id;
  const comp = {
    _id: compId,
    entityId: resolvedEntityId,
    title: String(title).trim(),
    description: String(description).trim(),
    bannerUrl: String(bannerUrl || '').trim(),
    rules: String(rules || '').trim(),
    eligibility: String(eligibility || '').trim(),
    category: String(category || 'Innovation Challenge').trim(),
    prizePool: String(prizePool || '').trim(),
    isOpen: Boolean(isOpen),
    visibility: isOpen ? 'open' : 'entity',
    mode: ['Online', 'Offline', 'Hybrid'].includes(mode) ? mode : 'Online',
    fee: String(fee || 'Free').trim() || 'Free',
    contactEmail: String(contactEmail || '').trim(),
    contactPhone: String(contactPhone || '').trim(),
    whatsappGroupUrl: String(whatsappGroupUrl || '').trim(),
    registrationStart: registrationStart || null,
    registrationEnd: registrationEnd || null,
    startDate: startDate || null,
    endDate: endDate || null,
    teamSizeMin: minSize,
    teamSizeMax: maxSize,
    status: initialStatus,
    organizer: primaryOrg,
    assignedOrganizers: Array.from(new Set(orgList)),
    judges:
      req.user.role === 'organizer'
        ? [{ userId: req.user._id, name: req.user.name, email: req.user.email, assignedAt: now() }]
        : [],
    resultsPublished: false,
    winners: [],
    rounds: Array.isArray(req.body.rounds)
      ? req.body.rounds
          .filter((r) => r && String(r.name || '').trim())
          .map((r, i) => ({
            _id: r._id || 'rnd-' + uid().slice(0, 6) + i,
            name: String(r.name).trim(),
            description: String(r.description || '').trim(),
            startDate: r.startDate || null,
            endDate: r.endDate || null,
            status: ['upcoming', 'active', 'completed'].includes(r.status) ? r.status : 'upcoming',
            link: String(r.link || '').trim(),
          }))
      : [],
    faqs: Array.isArray(req.body.faqs)
      ? req.body.faqs
          .filter((f) => f && String(f.question || '').trim() && String(f.answer || '').trim())
          .map((f) => ({
            _id: f._id || 'faq-' + uid().slice(0, 6),
            question: String(f.question).trim(),
            answer: String(f.answer).trim(),
          }))
      : [],
    discussions: [],
    likes: [],
    sharesCount: 0,
    reviews: [],
    posts: [],
    createdBy: req.user._id,
    createdAt: now(),
    updatedAt: now(),
  };

  db.competitions = db.competitions || [];
  db.competitions.unshift(comp);

  // Sync assignedCompetitions onto organizer user records
  comp.assignedOrganizers.forEach((oid) => {
    const u = (db.users || []).find((x) => x._id === oid);
    if (u) {
      u.assignedCompetitions = Array.from(new Set([...(u.assignedCompetitions || []), comp._id]));
    }
  });

  save();
  recordAudit({
    actor: req.user,
    action: 'competition_created',
    targetType: 'competition',
    targetId: comp._id,
    details: `Created competition "${comp.title}" (${comp.status})`,
  });

  res.status(201).json(enrichCompetition(comp));
});

/**
 * PUT /api/competitions/:id
 * Assigned Organizer or Admin updates competition
 */
const updateCompetition = asyncHandler(async (req, res) => {
  const comp = (db.competitions || []).find((c) => c._id === req.params.id);
  if (!comp) return res.status(404).json({ message: 'Competition not found' });

  if (!isAssignedOrganizer(comp, req.user)) {
    return res.status(403).json({ message: 'Access denied: you are not assigned to manage this competition' });
  }

  const editable = [
    'title',
    'description',
    'bannerUrl',
    'rules',
    'eligibility',
    'category',
    'prizePool',
    'isOpen',
    'mode',
    'fee',
    'contactEmail',
    'contactPhone',
    'whatsappGroupUrl',
    'registrationStart',
    'registrationEnd',
    'startDate',
    'endDate',
    'teamSizeMin',
    'teamSizeMax',
    'status',
  ];
  editable.forEach((field) => {
    if (req.body[field] !== undefined) comp[field] = req.body[field];
  });
  if (req.body.isOpen !== undefined) {
    comp.isOpen = Boolean(req.body.isOpen);
    comp.visibility = comp.isOpen ? 'open' : 'entity';
  }
  if (req.body.mode !== undefined && !['Online', 'Offline', 'Hybrid'].includes(req.body.mode)) {
    comp.mode = 'Online';
  }
  if (Array.isArray(req.body.rounds)) {
    comp.rounds = req.body.rounds
      .filter((r) => r && String(r.name || '').trim())
      .map((r, i) => ({
        _id: r._id || 'rnd-' + uid().slice(0, 6) + i,
        name: String(r.name).trim(),
        description: String(r.description || '').trim(),
        startDate: r.startDate || null,
        endDate: r.endDate || null,
        status: ['upcoming', 'active', 'completed'].includes(r.status) ? r.status : 'upcoming',
        link: String(r.link || '').trim(),
      }));
  }
  if (Array.isArray(req.body.faqs)) {
    comp.faqs = req.body.faqs
      .filter((f) => f && String(f.question || '').trim() && String(f.answer || '').trim())
      .map((f) => ({
        _id: f._id || 'faq-' + uid().slice(0, 6),
        question: String(f.question).trim(),
        answer: String(f.answer).trim(),
      }));
  }
  if (comp.teamSizeMin !== undefined && comp.teamSizeMax !== undefined) {
    comp.teamSizeMin = Math.max(1, Number(comp.teamSizeMin) || 1);
    comp.teamSizeMax = Math.max(comp.teamSizeMin, Number(comp.teamSizeMax) || comp.teamSizeMin);
  }
  if (req.user.role === 'admin' && Array.isArray(req.body.assignedOrganizers)) {
    comp.assignedOrganizers = Array.from(new Set(req.body.assignedOrganizers.map(String)));
  }

  comp.updatedAt = now();
  save();
  res.json(enrichCompetition(comp));
});

/**
 * PATCH /api/competitions/:id/status
 */
const updateCompetitionStatus = asyncHandler(async (req, res) => {
  const comp = (db.competitions || []).find((c) => c._id === req.params.id);
  if (!comp) return res.status(404).json({ message: 'Competition not found' });

  if (!isAssignedOrganizer(comp, req.user)) {
    return res.status(403).json({ message: 'Access denied: you cannot change status of an unassigned competition' });
  }

  const { status } = req.body;
  const allowed = ['draft', 'published', 'ongoing', 'closed'];
  if (!allowed.includes(status)) {
    return res.status(400).json({ message: 'Invalid status. Allowed: draft, published, ongoing, closed' });
  }

  const prev = comp.status;
  comp.status = status;
  comp.updatedAt = now();
  save();
  recordAudit({
    actor: req.user,
    action: 'competition_status_changed',
    targetType: 'competition',
    targetId: comp._id,
    details: `Competition "${comp.title}" status changed from ${prev} to ${status}`,
    previousValue: { status: prev },
    newValue: { status },
  });
  res.json(enrichCompetition(comp));
});

/**
 * POST /api/competitions/:id/judges
 * Assign judges / reviewers to competition
 */
const assignJudges = asyncHandler(async (req, res) => {
  const comp = (db.competitions || []).find((c) => c._id === req.params.id);
  if (!comp) return res.status(404).json({ message: 'Competition not found' });

  if (!isAssignedOrganizer(comp, req.user)) {
    return res.status(403).json({ message: 'Access denied: only assigned organizers or admins can manage judges' });
  }

  const { userId, email, name, judges } = req.body;
  comp.judges = comp.judges || [];

  if (Array.isArray(judges)) {
    comp.judges = judges
      .map((j) => {
        const jUser = j.userId
          ? (db.users || []).find((u) => u._id === j.userId)
          : j.email
          ? (db.users || []).find((u) => u.email.toLowerCase() === String(j.email).toLowerCase())
          : null;
        return {
          userId: jUser ? jUser._id : j.userId || `ext-${uid().slice(0, 6)}`,
          name: jUser ? jUser.name : String(j.name || j.email || 'External Judge').trim(),
          email: jUser ? jUser.email : String(j.email || '').trim(),
          expertise: String(j.expertise || '').trim(),
          assignedAt: j.assignedAt || now(),
        };
      })
      .filter((j) => j.name || j.email);

    comp.updatedAt = now();
    save();
    return res.json(enrichCompetition(comp));
  }

  let target = userId ? (db.users || []).find((u) => u._id === userId) : null;
  if (!target && email) {
    target = (db.users || []).find((u) => u.email.toLowerCase() === String(email).toLowerCase());
  }

  const judgeEntry = {
    userId: target ? target._id : `ext-${uid().slice(0, 6)}`,
    name: target ? target.name : String(name || email || 'External Judge').trim(),
    email: target ? target.email : String(email || '').trim(),
    assignedAt: now(),
  };

  if (comp.judges.some((j) => j.userId === judgeEntry.userId || (judgeEntry.email && j.email === judgeEntry.email))) {
    return res.status(400).json({ message: 'This reviewer is already assigned as a judge' });
  }

  comp.judges.push(judgeEntry);
  comp.updatedAt = now();

  if (target) {
    createNotification({
      recipient: target._id,
      sender: req.user._id,
      type: 'system',
      title: 'Assigned as Competition Judge',
      message: `You have been assigned to review submissions for "${comp.title}".`,
      link: '/dashboard/organizer/judging',
    });
  }

  save();
  res.json(enrichCompetition(comp));
});

/**
 * POST /api/competitions/:id/results
 * Publish competition winners and official results
 */
const publishResults = asyncHandler(async (req, res) => {
  const comp = (db.competitions || []).find((c) => c._id === req.params.id);
  if (!comp) return res.status(404).json({ message: 'Competition not found' });

  if (!isAssignedOrganizer(comp, req.user)) {
    return res.status(403).json({ message: 'Access denied: only assigned organizers or admins can publish results' });
  }

  const { winners = [], resultsPublished = true } = req.body;
  if (!Array.isArray(winners)) {
    return res.status(400).json({ message: 'winners must be an array' });
  }

  comp.winners = winners.map((w, idx) => {
    const team = (db.teams || []).find((t) => t._id === w.teamId);
    const sub = (db.submissions || []).find((s) => s._id === w.submissionId || s.team === w.teamId);
    return {
      rank: Number(w.rank) || idx + 1,
      teamId: w.teamId,
      teamName: w.teamName || team?.name || 'Team',
      submissionId: w.submissionId || sub?._id || '',
      projectTitle: w.projectTitle || sub?.title || '',
      score: Number(w.score) || sub?.reviews?.[0]?.score || 0,
      prize: String(w.prize || '').trim(),
      notes: String(w.notes || '').trim(),
    };
  });
  comp.resultsPublished = Boolean(resultsPublished);
  comp.updatedAt = now();

  if (comp.resultsPublished) {
    comp.winners.forEach((w) => {
      const team = (db.teams || []).find((t) => t._id === w.teamId);
      if (team) {
        (team.members || []).forEach((m) => {
          const mid = String(m._id || m);
          createNotification({
            recipient: mid,
            sender: req.user._id,
            type: 'system',
            title: `Competition Results Published (${comp.title})`,
            message: `Congratulations! Team "${team.name}" placed #${w.rank} in "${comp.title}"!`,
            link: `/dashboard/teams/${team._id}/workspace`,
          });
        });
      }
    });
  }

  save();
  recordAudit({
    actor: req.user,
    action: 'competition_results_published',
    targetType: 'competition',
    targetId: comp._id,
    details: `${comp.resultsPublished ? 'Published' : 'Saved'} results for "${comp.title}" (${comp.winners.length} ranked winners)`,
  });

  res.json(enrichCompetition(comp));
});

/**
 * GET /api/competitions/:id/teams
 * Participating teams for a competition (Admin or Assigned Organizer only)
 */
const getCompetitionTeams = asyncHandler(async (req, res) => {
  const comp = (db.competitions || []).find((c) => c._id === req.params.id);
  if (!comp) return res.status(404).json({ message: 'Competition not found' });

  if (!isAssignedOrganizer(comp, req.user)) {
    return res.status(403).json({ message: 'Access denied: you are not assigned to monitor this competition' });
  }

  const problems = (db.problems || []).filter((p) => p.competitionId === comp._id);
  const problemIds = new Set(problems.map((p) => p._id));
  const teams = (db.teams || []).filter((t) => t.competitionId === comp._id || problemIds.has(t.problem));

  const populated = teams.map((t) => {
    const prob = problems.find((p) => p._id === t.problem) || (db.problems || []).find((p) => p._id === t.problem);
    const sub = (db.submissions || []).find((s) => s.team === t._id);
    const members = (t.members || []).map((mid) => {
      const u = (db.users || []).find((x) => x._id === String(mid._id || mid));
      return u ? { _id: u._id, name: u.name, role: u.role, avatar: u.avatar, skills: u.skills || [] } : { _id: mid };
    });
    const leaderUser = (db.users || []).find((u) => u._id === t.leader);
    return {
      ...t,
      problemTitle: prob?.title || '',
      leaderName: leaderUser?.name || t.leaderName || '',
      members,
      submissionStatus: sub ? sub.status : 'none',
      submissionId: sub?._id || null,
    };
  });

  res.json(populated);
});

/**
 * DELETE /api/competitions/:id
 */
const deleteCompetition = asyncHandler(async (req, res) => {
  const idx = (db.competitions || []).findIndex((c) => c._id === req.params.id);
  if (idx === -1) return res.status(404).json({ message: 'Competition not found' });
  const comp = db.competitions[idx];

  if (!isSuperAdmin(req.user) && String(comp.entityId || '') !== String(req.user.entityId || '')) {
    return res.status(403).json({ message: 'Access denied: competition belongs to another entity' });
  }
  if (!isSuperAdmin(req.user) && req.user.role !== 'entity_admin' && String(comp.createdBy) !== req.user._id && String(comp.organizer) !== req.user._id) {
    return res.status(403).json({ message: 'Access denied: only the competition owner or admin can delete this competition' });
  }

  const linkedProblems = (db.problems || []).filter((p) => p.competitionId === comp._id);
  if (linkedProblems.length > 0 && req.query.force !== 'true') {
    return res.status(400).json({
      message: `Competition still has ${linkedProblems.length} linked problem statement(s). Archive/close it instead or pass ?force=true.`,
    });
  }

  if (comp.bannerUrl) {
    storageService.deleteFile(comp.bannerUrl, 'banners').catch(() => {});
  }
  db.competitions.splice(idx, 1);
  save();
  recordAudit({
    actor: req.user,
    action: 'competition_deleted',
    targetType: 'competition',
    targetId: comp._id,
    details: `Deleted competition "${comp.title}"`,
  });

  res.json({ message: 'Competition removed' });
});

/**
 * POST /api/competitions/upload-banner
 * Authenticated organizer/admin uploads a competition banner image (JPG, PNG, WEBP <= 5MB)
 */
const uploadCompetitionBanner = asyncHandler(async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ message: 'No image file uploaded' });
  }

  try {
    storageService.validateImageFile(req.file);
  } catch (err) {
    return res.status(400).json({ message: err.message });
  }

  const processed = await storageService.processUpload(req.file, 'banners');

  res.status(200).json({
    message: 'Banner uploaded successfully',
    bannerUrl: processed.url,
    file: {
      name: processed.name,
      url: processed.url,
      size: processed.size,
      provider: processed.provider,
    },
  });
});

/**
 * DELETE /api/competitions/:id/banner
 * Removes the banner image from an existing competition
 */
const deleteCompetitionBanner = asyncHandler(async (req, res) => {
  const comp = (db.competitions || []).find((c) => c._id === req.params.id);
  if (!comp) return res.status(404).json({ message: 'Competition not found' });

  if (!isAssignedOrganizer(comp, req.user)) {
    return res.status(403).json({ message: 'Access denied: only assigned organizers or admins can modify this competition banner' });
  }

  if (comp.bannerUrl) {
    await storageService.deleteFile(comp.bannerUrl, 'banners');
    comp.bannerUrl = '';
    comp.updatedAt = now();
    save();
  }

  res.json({
    message: 'Competition banner removed successfully',
    competition: enrichCompetition(comp),
  });
});

const addDiscussionPost = asyncHandler(async (req, res) => {
  const comp = (db.competitions || []).find((c) => c._id === req.params.id);
  if (!comp) return res.status(404).json({ message: 'Competition not found' });
  const text = String(req.body?.text || '').trim();
  if (!text) return res.status(400).json({ message: 'Message text is required.' });
  const allowedTags = ['question', 'looking_for_team', 'announcement'];
  const rawTag = String(req.body?.tag || 'question');
  const tag = allowedTags.includes(rawTag) ? rawTag : 'question';

  const post = {
    _id: 'disc-' + uid().slice(0, 8),
    authorId: req.user._id,
    authorName: req.user.name,
    authorRole: req.user.role,
    text: text.slice(0, 1000),
    tag,
    createdAt: now(),
    replies: [],
  };
  comp.discussions = Array.isArray(comp.discussions) ? comp.discussions : [];
  comp.discussions.unshift(post);
  comp.updatedAt = now();
  save();
  res.status(201).json(post);
});

const replyDiscussionPost = asyncHandler(async (req, res) => {
  const comp = (db.competitions || []).find((c) => c._id === req.params.id);
  if (!comp) return res.status(404).json({ message: 'Competition not found' });
  const post = (comp.discussions || []).find((d) => d._id === req.params.postId);
  if (!post) return res.status(404).json({ message: 'Discussion post not found' });
  const text = String(req.body?.text || '').trim();
  if (!text) return res.status(400).json({ message: 'Reply text is required.' });

  const reply = {
    _id: 'rep-' + uid().slice(0, 8),
    authorId: req.user._id,
    authorName: req.user.name,
    authorRole: req.user.role,
    text: text.slice(0, 800),
    createdAt: now(),
  };
  post.replies = Array.isArray(post.replies) ? post.replies : [];
  post.replies.push(reply);
  comp.updatedAt = now();
  save();
  res.status(201).json(reply);
});

const updateCompetitionFaqs = asyncHandler(async (req, res) => {
  const comp = (db.competitions || []).find((c) => c._id === req.params.id);
  if (!comp) return res.status(404).json({ message: 'Competition not found' });
  if (!isAssignedOrganizer(comp, req.user)) {
    return res.status(403).json({ message: 'Access denied: only assigned organizers or admins can manage FAQs.' });
  }
  const faqs = Array.isArray(req.body?.faqs)
    ? req.body.faqs
        .filter((f) => f && String(f.question || '').trim() && String(f.answer || '').trim())
        .map((f) => ({
          _id: f._id || 'faq-' + uid().slice(0, 6),
          question: String(f.question).trim(),
          answer: String(f.answer).trim(),
        }))
    : [];
  comp.faqs = faqs;
  comp.updatedAt = now();
  save();
  res.json({ faqs: comp.faqs });
});

/**
 * POST /api/competitions/:id/like
 * Authenticated user toggles like on a competition
 */
const toggleCompetitionLike = asyncHandler(async (req, res) => {
  const comp = (db.competitions || []).find((c) => c._id === req.params.id);
  if (!comp) return res.status(404).json({ message: 'Competition not found' });
  comp.likes = Array.isArray(comp.likes) ? comp.likes : [];
  const userIdStr = String(req.user._id);
  const idx = comp.likes.findIndex((x) => String(x) === userIdStr);
  let liked = false;
  if (idx >= 0) {
    comp.likes.splice(idx, 1);
    liked = false;
  } else {
    comp.likes.push(userIdStr);
    liked = true;
  }
  comp.updatedAt = now();
  save();
  res.json({ liked, likesCount: comp.likes.length });
});

/**
 * POST /api/competitions/:id/share
 * Increments share counter for a competition (public)
 */
const recordCompetitionShare = asyncHandler(async (req, res) => {
  const comp = (db.competitions || []).find((c) => c._id === req.params.id);
  if (!comp) return res.status(404).json({ message: 'Competition not found' });
  comp.sharesCount = (Number(comp.sharesCount) || 0) + 1;
  comp.updatedAt = now();
  save();
  res.json({ sharesCount: comp.sharesCount });
});

/**
 * POST /api/competitions/:id/reviews
 * Authenticated user adds or updates their rating/review on a competition
 */
const addCompetitionReview = asyncHandler(async (req, res) => {
  const comp = (db.competitions || []).find((c) => c._id === req.params.id);
  if (!comp) return res.status(404).json({ message: 'Competition not found' });
  const rating = Math.min(5, Math.max(1, Number(req.body?.rating) || 0));
  const comment = String(req.body?.comment || '').trim();
  if (!rating) return res.status(400).json({ message: 'Rating between 1 and 5 is required.' });
  if (!comment) return res.status(400).json({ message: 'Review comment is required.' });

  comp.reviews = Array.isArray(comp.reviews) ? comp.reviews : [];
  const existingIdx = comp.reviews.findIndex((r) => String(r.userId) === String(req.user._id));
  const reviewObj = {
    _id: existingIdx >= 0 ? comp.reviews[existingIdx]._id : 'rev-' + uid().slice(0, 8),
    userId: req.user._id,
    userName: req.user.name,
    userAvatar: req.user.profilePicture || req.user.avatar || '',
    rating,
    comment: comment.slice(0, 1000),
    createdAt: now(),
  };
  if (existingIdx >= 0) comp.reviews[existingIdx] = reviewObj;
  else comp.reviews.unshift(reviewObj);

  comp.updatedAt = now();
  save();
  const avgRating = Number(
    (comp.reviews.reduce((acc, r) => acc + (Number(r.rating) || 0), 0) / comp.reviews.length).toFixed(1)
  );
  res.status(201).json({ review: reviewObj, reviews: comp.reviews, avgRating, reviewsCount: comp.reviews.length });
});

/**
 * POST /api/competitions/posts/upload-image
 * Uploads a photo for a hackathon social post (JPG/PNG/WEBP <= 5MB)
 */
const uploadPostImage = asyncHandler(async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ message: 'No image file uploaded' });
  }
  try {
    storageService.validateImageFile(req.file);
  } catch (err) {
    return res.status(400).json({ message: err.message });
  }
  const processed = await storageService.processUpload(req.file, 'posts');
  res.status(200).json({
    message: 'Post photo uploaded successfully',
    imageUrl: processed.url,
    file: {
      name: processed.name,
      url: processed.url,
      size: processed.size,
      provider: processed.provider,
    },
  });
});

/**
 * GET /api/competitions/posts/feed
 * Public social feed of posts from open non-draft competitions
 */
const listPostsFeed = asyncHandler(async (req, res) => {
  const { competitionId, q } = req.query;
  const viewerId = req.user?._id || null;
  let feed = [];

  (db.competitions || []).forEach((comp) => {
    if (comp.status === 'draft') return;
    const isOpenEvent = Boolean(
      comp.isOpen ||
        comp.visibility === 'open' ||
        (comp.eligibility || '').toLowerCase().includes('open')
    );
    if (!isOpenEvent && !competitionId) return;
    if (competitionId && comp._id !== competitionId) return;

    const entity = comp.entityId ? (db.entities || []).find((e) => String(e._id) === String(comp.entityId)) : null;
    (comp.posts || []).forEach((post) => {
      feed.push(enrichPost(post, comp, entity, viewerId));
    });
  });

  if (q && String(q).trim()) {
    const term = String(q).trim().toLowerCase();
    feed = feed.filter(
      (p) =>
        (p.caption || '').toLowerCase().includes(term) ||
        (p.competitionTitle || '').toLowerCase().includes(term) ||
        (p.entityName || '').toLowerCase().includes(term) ||
        (p.authorName || '').toLowerCase().includes(term) ||
        (p.tags || []).some((t) => String(t).toLowerCase().includes(term))
    );
  }

  feed.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
  res.json(feed);
});

/**
 * POST /api/competitions/:id/posts
 * Organizer/Admin publishes a photo + caption social post for a hackathon
 */
const createCompetitionPost = asyncHandler(async (req, res) => {
  const comp = (db.competitions || []).find((c) => c._id === req.params.id);
  if (!comp) return res.status(404).json({ message: 'Competition not found' });

  if (!isAssignedOrganizer(comp, req.user)) {
    return res.status(403).json({ message: 'Access denied: only assigned organizers or admins can publish posts for this hackathon' });
  }

  const caption = String(req.body?.caption || '').trim();
  const imageUrl = String(req.body?.imageUrl || '').trim();
  if (!caption && !imageUrl) {
    return res.status(400).json({ message: 'Please provide a post description or upload a photo.' });
  }
  const rawTags = req.body?.tags;
  const tags = Array.isArray(rawTags)
    ? rawTags.map((t) => String(t).trim().replace(/^#/, '')).filter(Boolean).slice(0, 8)
    : typeof rawTags === 'string'
    ? rawTags.split(',').map((t) => t.trim().replace(/^#/, '')).filter(Boolean).slice(0, 8)
    : [];

  const post = {
    _id: 'post-' + uid().slice(0, 8),
    authorId: req.user._id,
    authorName: req.user.name,
    authorRole: req.user.role,
    authorAvatar: req.user.profilePicture || req.user.avatar || '',
    caption: caption.slice(0, 2000),
    imageUrl,
    tags,
    likes: [],
    comments: [],
    sharesCount: 0,
    createdAt: now(),
    updatedAt: now(),
  };

  comp.posts = Array.isArray(comp.posts) ? comp.posts : [];
  comp.posts.unshift(post);
  comp.updatedAt = now();
  save();

  const entity = comp.entityId ? (db.entities || []).find((e) => String(e._id) === String(comp.entityId)) : null;
  recordAudit({
    actor: req.user,
    action: 'competition_post_created',
    targetType: 'competition',
    targetId: comp._id,
    details: `Published social post on "${comp.title}"`,
  });
  res.status(201).json(enrichPost(post, comp, entity, req.user._id));
});

/**
 * DELETE /api/competitions/:id/posts/:postId
 */
const deleteCompetitionPost = asyncHandler(async (req, res) => {
  const comp = (db.competitions || []).find((c) => c._id === req.params.id);
  if (!comp) return res.status(404).json({ message: 'Competition not found' });

  if (!isAssignedOrganizer(comp, req.user)) {
    return res.status(403).json({ message: 'Access denied: only assigned organizers or admins can delete posts for this hackathon' });
  }

  comp.posts = Array.isArray(comp.posts) ? comp.posts : [];
  const idx = comp.posts.findIndex((p) => p._id === req.params.postId);
  if (idx === -1) return res.status(404).json({ message: 'Post not found' });

  const [removed] = comp.posts.splice(idx, 1);
  if (removed?.imageUrl) {
    storageService.deleteFile(removed.imageUrl, 'posts').catch(() => {});
  }
  comp.updatedAt = now();
  save();
  res.json({ message: 'Post deleted successfully' });
});

const findPostAcrossCompetitions = (postId) => {
  for (const comp of db.competitions || []) {
    const post = (comp.posts || []).find((p) => p._id === postId);
    if (post) return { comp, post };
  }
  return { comp: null, post: null };
};

/**
 * POST /api/competitions/posts/:postId/like
 */
const togglePostLike = asyncHandler(async (req, res) => {
  const { comp, post } = findPostAcrossCompetitions(req.params.postId);
  if (!post || !comp) return res.status(404).json({ message: 'Post not found' });

  post.likes = Array.isArray(post.likes) ? post.likes : [];
  const userIdStr = String(req.user._id);
  const idx = post.likes.findIndex((x) => String(x) === userIdStr);
  let liked = false;
  if (idx >= 0) {
    post.likes.splice(idx, 1);
    liked = false;
  } else {
    post.likes.push(userIdStr);
    liked = true;
  }
  post.updatedAt = now();
  comp.updatedAt = now();
  save();
  res.json({ liked, likesCount: post.likes.length });
});

/**
 * POST /api/competitions/posts/:postId/comment
 */
const commentOnPost = asyncHandler(async (req, res) => {
  const { comp, post } = findPostAcrossCompetitions(req.params.postId);
  if (!post || !comp) return res.status(404).json({ message: 'Post not found' });

  const text = String(req.body?.text || '').trim();
  if (!text) return res.status(400).json({ message: 'Comment text is required.' });

  const comment = {
    _id: 'cmt-' + uid().slice(0, 8),
    authorId: req.user._id,
    authorName: req.user.name,
    authorRole: req.user.role,
    authorAvatar: req.user.profilePicture || req.user.avatar || '',
    text: text.slice(0, 800),
    createdAt: now(),
  };
  post.comments = Array.isArray(post.comments) ? post.comments : [];
  post.comments.push(comment);
  post.updatedAt = now();
  comp.updatedAt = now();
  save();
  res.status(201).json({ comment, commentsCount: post.comments.length });
});

/**
 * POST /api/competitions/posts/:postId/share
 */
const sharePost = asyncHandler(async (req, res) => {
  const { comp, post } = findPostAcrossCompetitions(req.params.postId);
  if (!post || !comp) return res.status(404).json({ message: 'Post not found' });

  post.sharesCount = (Number(post.sharesCount) || 0) + 1;
  post.updatedAt = now();
  comp.updatedAt = now();
  save();
  res.json({ sharesCount: post.sharesCount });
});

module.exports = {
  isAssignedOrganizer,
  listCompetitions,
  getCompetition,
  createCompetition,
  updateCompetition,
  updateCompetitionStatus,
  assignJudges,
  publishResults,
  getCompetitionTeams,
  deleteCompetition,
  uploadCompetitionBanner,
  deleteCompetitionBanner,
  addDiscussionPost,
  replyDiscussionPost,
  updateCompetitionFaqs,
  toggleCompetitionLike,
  recordCompetitionShare,
  addCompetitionReview,
  uploadPostImage,
  listPostsFeed,
  createCompetitionPost,
  deleteCompetitionPost,
  togglePostLike,
  commentOnPost,
  sharePost,
};
