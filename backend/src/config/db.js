import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
// Runtime uses pooled DATABASE_URL; migrations use DIRECT_URL via the Prisma CLI.
export const prisma = new PrismaClient();
