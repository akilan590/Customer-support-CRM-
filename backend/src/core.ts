import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { z } from "zod";
export const db = new PrismaClient({ omit: { user: { hash: true } } });
export const secret = z.string().min(32).parse(process.env.JWT_SECRET);
export const id = z.coerce.number().int().positive().max(2147483647);
export class Problem extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}
export type Account = NonNullable<Awaited<ReturnType<typeof account>>>;
export function account(id: number) {
  return db.user.findUnique({ where: { id } });
}
declare global {
  namespace Express {
    interface Request {
      user: Account;
    }
  }
}
