const rateLimit = require('express-rate-limit');

// Helper to detect local/private IPv4 addresses (simple check for 10., 172.16-31., 192.168.)
function isPrivateIp(ip) {
  if (!ip) return false;
  // req.ip may include port or be in IPv6 mapped format ::ffff:192.168.0.1
  const cleaned = ip.replace(/^::ffff:/, '').split(':')[0];
  if (cleaned.startsWith('10.')) return true;
  if (cleaned.startsWith('192.168.')) return true;
  const parts = cleaned.split('.').map(n => parseInt(n, 10));
  if (parts[0] === 172 && parts[1] >= 16 && parts[1] <= 31) return true;
  return false;
}

const generalLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 100,
  message: 'Demasiadas solicitudes desde esta IP',
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) => {
    // During development or for private/local IP ranges, skip the global limiter
    if (process.env.NODE_ENV !== 'production') return true;
    if (isPrivateIp(req.ip)) return true;
    return false;
  }
});

const voteLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 5,
  message: 'Demasiados votos desde esta IP en la última hora',
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) => {
    const blockedIPs = req.app.get('blockedIPs') || new Set();
    if (blockedIPs.has(req.ip)) return true;
    // Allow skipping vote limiter during development or from private IPs
    if (process.env.NODE_ENV !== 'production') return true;
    if (isPrivateIp(req.ip)) return true;
    return false;
  }
});

module.exports = { generalLimiter, voteLimiter };
