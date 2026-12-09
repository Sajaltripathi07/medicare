import jwt from 'jsonwebtoken';
import { prisma } from '../config/db.js';
import { HttpError, asyncH } from '../utils/errors.js';

export const verifyToken = (req, _res, next) => {
  const h = req.headers.authorization || '';
  if (!h.startsWith('Bearer ')) return next(new HttpError(401, 'Authentication required'));
  try { req.auth = jwt.verify(h.slice(7), process.env.JWT_SECRET); next(); }
  catch { next(new HttpError(401, 'Invalid or expired token')); }
};
export const requireActiveUser = asyncH(async (req, _res, next) => {
  const user = await prisma.user.findUnique({ where: { id: req.auth.sub }, include: { doctor: true, patient: true } });
  if (!user || !user.isActive) throw new HttpError(401, 'Account not found or deactivated');
  req.user = user; next();
});
export const requireRole = (...roles) => (req, _res, next) =>
  roles.includes(req.user?.role) ? next() : next(new HttpError(403, 'Insufficient permissions'));
export const protect = (...roles) => roles.length
  ? [verifyToken, requireActiveUser, requireRole(...roles)] : [verifyToken, requireActiveUser];
