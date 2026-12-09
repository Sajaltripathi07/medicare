import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { prisma } from '../config/db.js';
import { HttpError } from '../utils/errors.js';

const safe = ({ passwordHash, ...u }) => u;
const sign = (u) => jwt.sign({ sub: u.id, email: u.email, role: u.role }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '1d' });

export async function registerPatient({ name, email, phone, password }) {
  if (await prisma.user.findUnique({ where: { email } })) throw new HttpError(409, 'Email already registered');
  const user = await prisma.user.create({
    data: { name, email, phone, role: 'PATIENT', passwordHash: await bcrypt.hash(password, 10), patient: { create: {} } },
  });
  return { user: safe(user), token: sign(user) };
}
export async function login({ email, password }) {
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) throw new HttpError(401, 'Invalid email or password');
  if (!user.isActive) throw new HttpError(403, 'Account deactivated');
  return { user: safe(user), token: sign(user) };
}
