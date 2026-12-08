const SESSION_COOKIE_NAME = 'cellulite_session';
const SESSION_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

function sessionCookieOptions(req) {
  const secure = process.env.NODE_ENV === 'production' || Boolean(req?.secure);
  return {
    httpOnly: true,
    secure,
    sameSite: 'lax',
    path: '/',
    maxAge: SESSION_MAX_AGE_MS,
  };
}

function clearSessionCookieOptions(req) {
  const options = sessionCookieOptions(req);
  delete options.maxAge;
  return { ...options, expires: new Date(0) };
}

function setSessionCookie(res, req, token) {
  res.cookie(SESSION_COOKIE_NAME, token, sessionCookieOptions(req));
}

function clearSessionCookie(res, req) {
  res.clearCookie(SESSION_COOKIE_NAME, clearSessionCookieOptions(req));
}

function isAllowedRequestOrigin(req) {
  const rawOrigin = req.get('origin');
  const rawReferer = req.get('referer');
  const candidate = rawOrigin || rawReferer;
  if (!candidate) return false;

  let requestOrigin;
  try {
    requestOrigin = new URL(candidate).origin;
  } catch {
    return false;
  }

  const allowedOrigins = [process.env.FRONTEND_URL || 'http://localhost:3000', process.env.ADMIN_URL || '']
    .flatMap((value) => value.split(','))
    .map((value) => value.trim())
    .filter(Boolean);

  return allowedOrigins.includes(requestOrigin);
}

module.exports = {
  SESSION_COOKIE_NAME,
  sessionCookieOptions,
  setSessionCookie,
  clearSessionCookie,
  clearSessionCookieOptions,
  isAllowedRequestOrigin,
};
