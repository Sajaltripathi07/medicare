import { app } from './app.js';
import { prisma } from './config/db.js';
const port = process.env.PORT || 5000;
try { await prisma.$queryRaw`SELECT 1`; console.log('Neon connection OK'); }
catch (e) { console.error('Neon connection FAILED — check DATABASE_URL/DIRECT_URL in backend/.env'); }
app.listen(port, () => console.log(`API on :${port}`));
