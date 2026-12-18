const jwt = require('jsonwebtoken');
const { db } = require('../data/store');

const isSuperAdminRole = (role) => role === 'admin' || role === 'super_admin';

const publicUser = (u) => {
  if (!u) return u;
  const { password: _password, passwordHash: _passwordHash, resetToken: _resetToken, tokens: _tokens, __v: _v, ...rest } = u;
  return {
    ...rest,
    accountStatus: rest.accountStatus || 'active',
    registrationApprovalStatus: rest.registrationApprovalStatus || 'approved',
  };
};

const protect = (req, res, next) => {
  let token;
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    token = req.headers.authorization.split(' ')[1];
  }
  if (!token) return res.status(401).json({ message: 'Not authorized, no token' });
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = db.users.find((u) => u._id === decoded.id);
    if (!user) {
      return res.status(401).json({ message: 'User no longer exists or session expired' });
    }
    const status = user.accountStatus || 'active';
    if (status === 'suspended' || status === 'deactivated') {
      return res.status(403).json({
        message: `Account is ${status}${user.statusReason ? `: ${user.statusReason}` : '. Contact an administrator.'}`,
      });
    }
    const regStatus = user.registrationApprovalStatus || 'approved';
    if (regStatus === 'pending') {
      return res.status(403).json({
        message: 'Your registration is pending approval from your entity administrator.',
      });
    }
    if (regStatus === 'rejected') {
      return res.status(403).json({
        message: `Your registration was declined${user.registrationRejectionReason ? `: ${user.registrationRejectionReason}` : '.'}`,
      });
    }

    // Verify entity is active for tenant-scoped accounts
    if (!isSuperAdminRole(user.role) && user.entityId) {
      const entity = (db.entities || []).find((e) => e._id === user.entityId);
      if (entity && (entity.status !== 'active' || entity.approvalStatus !== 'approved')) {
        return res.status(403).json({
          message: `${entity.name} workspace is currently ${entity.status}. Contact TeamMatch Super Admin.`,
        });
      }
    }

    req.user = publicUser(user);
    next();
  } catch {
    return res.status(401).json({ message: 'Not authorized, token failed' });
  }
};

const authorize = (...roles) => (req, res, next) => {
  const effectiveAllowed = new Set(roles);
  if (effectiveAllowed.has('admin') || effectiveAllowed.has('super_admin')) {
    effectiveAllowed.add('admin');
    effectiveAllowed.add('super_admin');
  }
  if (!effectiveAllowed.has(req.user.role)) {
    return res.status(403).json({ message: `Role '${req.user.role}' is not authorized for this action` });
  }
  next();
};

const optionalAuth = (req, res, next) => {
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    return protect(req, res, next);
  }
  return next();
};

module.exports = { protect, authorize, optionalAuth, publicUser, isSuperAdminRole };
