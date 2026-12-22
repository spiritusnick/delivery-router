import { createHash, timingSafeEqual } from 'crypto';

const digest = (s) => createHash('sha256').update(s).digest();

// What a driver needs without a password: the driver page, its files, and one route by its random id.
export function isOpen(req) {
  if (req.method !== 'GET') return false;
  return req.path === '/api/health' || req.path.startsWith('/driver/') || req.path.startsWith('/assets/')
    || /^\/api\/routes\/[\w-]{16,}$/.test(req.path);
}

// Everything else shows customer names and addresses, so it asks for the password.
export function requirePassword(password) {
  const want = digest(password);
  return (req, res, next) => {
    if (isOpen(req)) return next();
    const [scheme, value] = (req.headers.authorization || '').split(' ');
    if (scheme === 'Basic' && value) {
      const given = Buffer.from(value, 'base64').toString();
      if (timingSafeEqual(digest(given.slice(given.indexOf(':') + 1)), want)) return next();
    }
    res.set('WWW-Authenticate', 'Basic realm="Delivery router"').status(401).json({ error: 'Password needed' });
  };
}
