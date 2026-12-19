import { PrismaClient } from '@prisma/client';

export const prisma = new PrismaClient();

const OBJECT_ID_REGEX = /^[a-fA-F0-9]{24}$/;

export function isValidObjectId(id: string): boolean {
  return OBJECT_ID_REGEX.test(id);
}
