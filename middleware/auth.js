const checkAdminAuth = (req, res, next) => {
  const apiKey = req.headers['x-api-key'];
  const password = req.headers['x-admin-password'];

  if (apiKey !== process.env.ADMIN_API_KEY || password !== process.env.ADMIN_PASSWORD) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  next();
};

module.exports = { checkAdminAuth };
