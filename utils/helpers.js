const { randomUUID } = require('crypto');

const generateCookieId = () => {
  return randomUUID();
};

const getClientIP = (req) => {
  return req.headers['x-forwarded-for']?.split(',')[0] || 
         req.socket.remoteAddress || 
         req.connection.remoteAddress || 
         'unknown';
};

const getUserFingerprint = (req) => {
  const ip = getClientIP(req);
  const userAgent = req.headers['user-agent'] || 'unknown';
  return `${ip}:${userAgent}`;
};

module.exports = {
  generateCookieId,
  getClientIP,
  getUserFingerprint
};
