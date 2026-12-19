import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { Router, type RequestHandler } from "express";
import { z } from "zod";
import { account, db, Problem, secret } from "./core";
import { categories } from "../../shared/rules";

const email = z.string().trim().email().max(254).toLowerCase();
const password = z
  .string()
  .min(10)
  .refine((p) => Buffer.byteLength(p) <= 72, "Maximum 72 bytes");
const contact = z.object({
  name: z.string().trim().min(2).max(80),
  email,
  phone: z.string().trim().max(32).optional(),
  company: z.string().trim().max(100).optional(),
});
const registration = contact.extend({ password });
const staffFields = {
  skills: z.array(z.enum(categories)).max(4),
  available: z.boolean(),
};
const create = registration.extend({
  role: z.enum(["CUSTOMER", "AGENT"]),
  ...staffFields,
});
export async function bootstrap() {
  if (await db.user.count({ where: { role: "ADMIN" } })) return;
  const address = email.parse(process.env.ADMIN_EMAIL);
  const hash = await bcrypt.hash(
    password.parse(process.env.ADMIN_PASSWORD),
    12,
  );
  await db.user.create({
    data: { name: "CRM Admin", email: address, hash, role: "ADMIN" },
  });
}
export async function verify(token: string) {
  try {
    const payload = jwt.verify(token, secret, { algorithms: ["HS256"] });
    if (typeof payload !== "string") {
      const user = await account(Number(payload.sub));
      if (user?.active && user.version === payload.version) return user;
    }
  } catch (error) {
    if (!(error instanceof jwt.JsonWebTokenError)) throw error;
  }
  throw new Problem(401, "Please sign in again.");
}
export const admin: RequestHandler = (req, res, next) => {
  if (req.user.role !== "ADMIN")
    throw new Problem(403, "Administrator access required.");
  next();
};
export const api = Router();
const attempts = new Map<string, number>();
setInterval(() => attempts.clear(), 600000).unref();
api.use(["/login", "/register"], (req, res, next) => {
  const key = req.ip || "local";
  const count = (attempts.get(key) || 0) + 1;
  attempts.set(key, count);
  if (count > 40) throw new Problem(429, "Too many attempts. Try again later.");
  next();
});
async function add(input: z.infer<typeof create>) {
  const { password, ...data } = input;
  return db.user.create({
    data: { ...data, hash: await bcrypt.hash(password, 12) },
  });
}
api.post("/register", async (req, res) => {
  await add({
    ...registration.parse(req.body),
    role: "CUSTOMER",
    available: true,
    skills: [],
  });
  res.sendStatus(201);
});
api.post("/login", async (req, res) => {
  const data = z
    .object({ email, password: z.string().max(72) })
    .parse(req.body);
  const u = await db.user.findUnique({
    where: { email: data.email },
    omit: { hash: false },
  });
  if (!u?.active || !(await bcrypt.compare(data.password, u.hash)))
    throw new Problem(401, "Incorrect email or password.");
  res.json({
    token: jwt.sign({ version: u.version }, secret, {
      subject: String(u.id),
      expiresIn: "8h",
    }),
  });
});
api.use(async (req, res, next) => {
  req.user = await verify(
    req.headers.authorization?.replace(/^Bearer /, "") || "",
  );
  next();
});
api.get("/me", (req, res) => {
  res.json(req.user);
});
api.post("/logout", async (req, res) => {
  await db.user.update({
    where: { id: req.user.id },
    data: { version: { increment: 1 } },
  });
  res.sendStatus(204);
});
api.get("/people", admin, async (req, res) => {
  res.json(
    await db.user.findMany({
      where: { role: { not: "ADMIN" } },
      orderBy: { name: "asc" },
    }),
  );
});
api.post("/people", admin, async (req, res) => {
  res.status(201).json(await add(create.parse(req.body)));
});
api.patch("/people/:id", admin, async (req, res) => {
  const id = z.coerce.number().int().positive().parse(req.params.id);
  const data = contact
    .extend({ ...staffFields, active: z.boolean() })
    .partial()
    .parse(req.body);
  res.json(
    await db.user.update({
      where: { id, role: { not: "ADMIN" } },
      data: {
        ...data,
        version: data.active === false ? { increment: 1 } : undefined,
      },
    }),
  );
});
