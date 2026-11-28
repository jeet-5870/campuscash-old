const jwt = require('jsonwebtoken');
const db = require('../db');
const { HttpError } = require('./validate');

const signToken = (userId) => jwt.sign({}, process.env.JWT_SECRET, {
  algorithm: 'HS256',
  subject: String(userId),
  expiresIn: process.env.JWT_EXPIRES_IN || '7d',
});

async function authenticate(req, res, next) {
  const [scheme, token] = (req.headers.authorization || '').split(' ');
  if (scheme !== 'Bearer' || !token) throw new HttpError(401, 'Authentication required');

  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] });
  } catch {
    throw new HttpError(401, 'Invalid or expired token');
  }

  // Read the role from the database so deleted or changed accounts lose access immediately.
  const user = await db.get('SELECT id, name, email, phone, role, created_at FROM users WHERE id = ?', [payload.sub]);
  if (!user) throw new HttpError(401, 'Account no longer exists');
  req.user = user;
  next();
}

const requireRole = (...roles) => [
  authenticate,
  (req, res, next) => {
    if (!roles.includes(req.user.role)) throw new HttpError(403, 'You do not have access to this resource');
    next();
  },
];

module.exports = { signToken, authenticate, requireRole };
