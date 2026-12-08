const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { SESSION_COOKIE_NAME, isAllowedRequestOrigin } = require('./session');

function getJwtSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error('JWT_SECRET must be configured with at least 32 characters');
  }
  return secret;
}

function isTokenVersionCurrent(payload, user) {
  return Number(payload.ver || 0) === Number(user.tokenVersion || 0);
}

async function requireAuth(req, res, next) {
  const authorization = req.headers.authorization || '';
  const bearerToken = authorization.startsWith('Bearer ') ? authorization.slice(7) : null;
  const cookieToken = req.cookies?.[SESSION_COOKIE_NAME] || null;
  const token = cookieToken || bearerToken;
  if (!token) return res.status(401).json({ error: 'Authentication required' });

  // SameSite cookies reduce cross-site requests; enforce an explicit origin check as
  // a second CSRF barrier for state-changing requests authenticated by the cookie.
  if (cookieToken && !['GET', 'HEAD', 'OPTIONS'].includes(req.method) && !isAllowedRequestOrigin(req)) {
    return res.status(403).json({ error: 'Request origin could not be verified' });
  }

  try {
    const payload = jwt.verify(token, getJwtSecret());
    const user = await User.findById(payload.sub).select('-passwordHash').lean();
    if (!user || !isTokenVersionCurrent(payload, user)) return res.status(401).json({ error: 'Invalid session' });
    req.user = user;
    return next();
  } catch (err) {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
}

function requireAdminPermission(permission) {
  return function permissionGuard(req, res, next) {
    const roles = Array.isArray(req.user?.roles) ? req.user.roles : [];
    const permissions = Array.isArray(req.user?.adminPermissions) ? req.user.adminPermissions : [];
    if (roles.includes('Admin') || permissions.includes('*') || permissions.includes(permission)) return next();
    return res.status(403).json({ error: 'You do not have permission to perform this financial operation' });
  };
}

function requireAdmin(req, res, next) {
  if (!req.user || !Array.isArray(req.user.roles) || !req.user.roles.includes('Admin')) {
    return res.status(403).json({ error: 'Administrator access required' });
  }
  return next();
}

module.exports = { requireAuth, requireAdmin, requireAdminPermission, getJwtSecret, isTokenVersionCurrent };
