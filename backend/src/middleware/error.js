import { ZodError } from 'zod';
export const notFound = (_req, res) => res.status(404).json({ success: false, message: 'Route not found' });
export const errorHandler = (err, _req, res, _next) => {
  if (err instanceof ZodError) return res.status(400).json({ success: false, message: 'Validation failed', errors: err.flatten().fieldErrors });
  if (err.code === 'P2002') return res.status(409).json({ success: false, message: 'Already exists / slot already booked' });
  const status = err.status || 500;
  if (status === 500) console.error(err.message);
  res.status(status).json({ success: false, message: status === 500 ? 'Internal server error' : err.message });
};
