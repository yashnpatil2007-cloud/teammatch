const { db } = require('../data/store');
const { recordAudit } = require('../utils/audit');

const isSuperAdmin = (user) =>
  !!user && (user.role === 'admin' || user.role === 'super_admin');

const isEntityAdmin = (user, entityId = null) => {
  if (!user || user.role !== 'entity_admin') return false;
  if (!entityId) return true;
  return String(user.entityId || '') === String(entityId);
};

const findEntity = (idOrSlug) => {
  if (!idOrSlug) return null;
  const val = String(idOrSlug).trim().toLowerCase();
  return (db.entities || []).find(
    (e) => String(e._id).toLowerCase() === val || String(e.slug || '').toLowerCase() === val
  ) || null;
};

/**
 * Returns the entityId to scope queries by.
 * - For Super Admin: returns requested query entityId if explicitly passed, else null (platform-wide).
 * - For all other users: strictly returns req.user.entityId.
 */
const getScopedEntityId = (req) => {
  if (isSuperAdmin(req.user)) {
    return req.query?.entityId || null;
  }
  return req.user?.entityId || null;
};

/**
 * Checks whether the current user is allowed to access a tenant-owned resource.
 * Logs unauthorized cross-tenant attempts to AuditLog.
 */
const checkEntityAccess = (req, res, record, resourceLabel = 'resource') => {
  if (isSuperAdmin(req.user)) return true;
  const userEntityId = String(req.user?.entityId || '');
  const recordEntityId = String(record?.entityId || '');

  if (!userEntityId || (recordEntityId && userEntityId !== recordEntityId)) {
    recordAudit({
      actor: req.user,
      action: 'cross_tenant_access_blocked',
      targetType: resourceLabel,
      targetId: record?._id || 'unknown',
      entityId: userEntityId,
      details: `Blocked cross-entity access attempt by ${req.user?.email} (${userEntityId}) on ${resourceLabel} belonging to ${recordEntityId}`,
    });
    res.status(403).json({
      message: `Access denied: you cannot access ${resourceLabel} belonging to another entity.`,
    });
    return false;
  }
  return true;
};

const isEmailDomainAllowed = (email, approvedDomains = []) => {
  if (!approvedDomains || approvedDomains.length === 0) return true;
  const parts = String(email || '').trim().toLowerCase().split('@');
  if (parts.length !== 2) return false;
  const domain = parts[1];
  return approvedDomains.some((d) => {
    const clean = String(d).trim().toLowerCase().replace(/^@/, '');
    if (!clean) return false;
    return domain === clean || domain.endsWith('.' + clean);
  });
};

module.exports = {
  isSuperAdmin,
  isEntityAdmin,
  findEntity,
  getScopedEntityId,
  checkEntityAccess,
  isEmailDomainAllowed,
};
