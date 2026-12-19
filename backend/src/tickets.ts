import { Router } from "express";
import { z } from "zod";
import { db, id, Problem, type Account } from "./core";
import { categories, priorities, statuses, targets } from "../../shared/rules";
import { changed } from "./events";

export const tickets = Router();
const visibility = (u: Account) =>
  u.role === "ADMIN"
    ? {}
    : u.role === "AGENT"
      ? { agentId: u.id }
      : { customerId: u.id };
const author = { select: { id: true, name: true, role: true } };
const details = { customer: author, agent: author };
const content = z.string().trim().min(1).max(5000);
const form = z.object({
  subject: content.min(3).max(160),
  description: content,
  category: z.enum(categories),
  priority: z.enum(priorities),
});
tickets.get("/", async (req, res) => {
  res.json(
    await db.ticket.findMany({
      where: visibility(req.user),
      include: details,
      orderBy: { updatedAt: "desc" },
    }),
  );
});
tickets.get("/:id", async (req, res) => {
  res.json(
    await db.ticket.findFirstOrThrow({
      where: { ...visibility(req.user), id: id.parse(req.params.id) },
      include: {
        ...details,
        messages: {
          where: req.user.role === "CUSTOMER" ? { internal: false } : {},
          include: { author },
          orderBy: { id: "asc" },
        },
      },
    }),
  );
});
tickets.post("/", async (req, res) => {
  if (req.user.role === "AGENT")
    throw new Problem(403, "Customer access required.");
  const customerId =
    req.user.role === "ADMIN" ? id.parse(req.body?.customerId) : req.user.id;
  const data = form.parse(req.body);
  const ticket = await db.$transaction(async (tx) => {
    // Serialize assignment decisions so simultaneous requests see the latest workload.
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(48223)`;
    await tx.user.findFirstOrThrow({
      where: { id: customerId, active: true, role: "CUSTOMER" },
    });
    const agents = await tx.user.findMany({
      where: {
        role: "AGENT",
        active: true,
        available: true,
        skills: { has: data.category },
      },
      select: {
        id: true,
        _count: {
          select: { assignments: { where: { status: { not: "RESOLVED" } } } },
        },
      },
      orderBy: { id: "asc" },
    });
    const agent = agents.sort(
      (a, b) => a._count.assignments - b._count.assignments,
    )[0];
    const createdAt = new Date();
    const [responseDue, resolutionDue] = targets[data.priority].map(
      (hours) => new Date(+createdAt + hours * 3600000),
    );
    return tx.ticket.create({
      data: {
        ...data,
        customerId,
        createdAt,
        responseDue,
        resolutionDue,
        agentId: agent?.id,
      },
    });
  });
  changed(ticket);
  res.status(201).json(ticket);
});
tickets.patch("/:id", async (req, res) => {
  const user = req.user;
  if (user.role === "CUSTOMER")
    throw new Problem(403, "Staff access required.");
  const { status, agentId } = z
    .object({
      status: z.enum(statuses).optional(),
      agentId: id.nullable().optional(),
    })
    .strict()
    .parse(req.body);
  if (!status && agentId === undefined)
    throw new Problem(400, "Choose a status or agent.");
  if (agentId !== undefined) {
    if (user.role !== "ADMIN")
      throw new Problem(403, "Administrator access required.");
    if (agentId)
      await db.user.findFirstOrThrow({
        where: { id: agentId, active: true, role: "AGENT" },
      });
  }
  const where = { id: id.parse(req.params.id), ...visibility(user) };
  const current = await db.ticket.findFirstOrThrow({ where });
  if (current.status === "RESOLVED")
    throw new Problem(409, "Resolved tickets are final.");
  if (status === "RESOLVED" && !current.respondedAt)
    throw new Problem(409, "Send a public reply before resolving.");
  const ticket = await db.ticket.update({
    where: { ...where, status: { not: "RESOLVED" } },
    data: {
      agentId,
      status,
      resolvedAt: status === "RESOLVED" ? new Date() : undefined,
    },
  });
  changed(ticket, false, current.agentId);
  res.json(ticket);
});
tickets.post("/:id/messages", async (req, res) => {
  const { body, internal } = z
    .object({ body: content, internal: z.boolean().default(false) })
    .parse(req.body);
  const staff = req.user.role !== "CUSTOMER";
  if (internal && !staff) throw new Problem(403, "Staff access required.");
  const where = {
    id: id.parse(req.params.id),
    ...visibility(req.user),
    status: { not: "RESOLVED" as const },
  };
  const ticket = await db.$transaction(async (tx) => {
    // Lock the row through an update before recording the first reply.
    const row = await tx.ticket.update({
      where,
      data: { updatedAt: new Date() },
    });
    return tx.ticket.update({
      where,
      data: {
        respondedAt:
          staff && !internal && !row.respondedAt ? new Date() : undefined,
        messages: { create: { body, internal, authorId: req.user.id } },
      },
    });
  });
  changed(ticket, internal);
  res.sendStatus(201);
});
tickets.post("/:id/feedback", async (req, res) => {
  const data = z
    .object({
      rating: z.number().int().min(1).max(5),
      feedback: z.string().trim().max(1000),
    })
    .parse(req.body);
  const ticket = await db.ticket.update({
    where: {
      id: id.parse(req.params.id),
      customerId: req.user.id,
      status: "RESOLVED",
      rating: null,
    },
    data,
  });
  changed(ticket);
  res.sendStatus(204);
});
