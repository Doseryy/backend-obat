const jwt = require('jsonwebtoken');

exports.auth = (req, res, next) => {
  const h = req.headers.authorization || '';
  const token = h.startsWith('Bearer ') ? h.slice(7) : null;
  if (!token) return res.status(401).json({ message: 'Token diperlukan' });
  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET);
    next();
  } catch {
    res.status(401).json({ message: 'Token tidak valid / kedaluwarsa' });
  }
};

exports.adminOnly = (req, res, next) =>
  req.user.role === 'ADMIN' ? next() : res.status(403).json({ message: 'Hanya admin yang boleh mengakses' });
