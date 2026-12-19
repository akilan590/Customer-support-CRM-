import { test } from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { randomUUID } from "node:crypto";
import { app } from "../src/app";
import { db } from "../src/core";
import { io } from "../src/events";
import { io as connect } from "socket.io-client";
import bcrypt from "bcrypt";
test("CRM workflow", async (t) => {
  const server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  io.attach(server);
  const addr = server.address();
  if (!addr || typeof addr === "string") throw Error();
  const base = "http://127.0.0.1:" + addr.port;
  const suffix = randomUUID() + "@example.com";
  const password = randomUUID();
  const profile = (name: string) => ({ name, email: name + suffix, password });
  const where = { email: { endsWith: suffix } };
  t.after(async () => {
    await io.close();
    await db.ticket.deleteMany({ where: { customer: where } });
    await db.user.deleteMany({ where });
    await db.$disconnect();
  });
  async function call(
    path: string,
    token = "",
    body?: object,
    status = 200,
    method = body ? "POST" : "GET",
  ) {
    const response = await fetch(base + "/api/" + path, {
      method,
      headers: {
        Authorization: "Bearer " + token,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    });
    const raw = await response.text();
    assert.equal(response.status, status, path + " " + raw.slice(0, 120));
    assert.ok(!raw.includes('"hash"'));
    return raw.startsWith("{") || raw.startsWith("[") ? JSON.parse(raw) : null;
  }
  await db.user.create({
    data: {
      name: "Admin",
      email: profile("admin").email,
      role: "ADMIN",
      hash: await bcrypt.hash(password, 10),
    },
  });
  const login = async (name: string) =>
    (await call("login", "", profile(name))).token;
  const admin = await login("admin");
  await call("register", "", { ...profile("customer"), role: "ADMIN" }, 201);
  const customer = await login("customer");
  assert.equal((await call("me", customer)).role, "CUSTOMER");
  await call("people", customer, undefined, 403);
  await call("people", "", undefined, 401);
  const agent = await call(
    "people",
    admin,
    {
      ...profile("agent"),
      role: "AGENT",
      skills: ["Billing"],
      available: true,
    },
    201,
  );
  assert.equal((await call("me", await login("agent"))).id, agent.id);
  const staff = await login("agent");
  // Only assert exact routing when there are no other eligible billing agents.
  const existing = (await call("people", admin)).some(
    (p: {
      id: number;
      role: string;
      active: boolean;
      available: boolean;
      skills: string[];
    }) =>
      p.id !== agent.id &&
      p.role === "AGENT" &&
      p.active &&
      p.available &&
      p.skills.includes("Billing"),
  );
  const form = {
    subject: "Missing invoice",
    description: "Invoice request",
    category: "Billing",
    priority: "HIGH",
  };
  const ticket = await call("tickets", customer, form, 201);
  if (!existing) {
    assert.equal(ticket.agentId, agent.id);
    const second = await call(
      "people",
      admin,
      {
        ...profile("second"),
        role: "AGENT",
        available: true,
        skills: ["Billing"],
      },
      201,
    );
    const next = await call("tickets", customer, form, 201);
    assert.equal(next.agentId, second.id);
    await call("tickets/" + next.id, staff, undefined, 404);
    const update = (id: number, body: object) =>
      call("people/" + id, admin, body, 200, "PATCH");
    await update(agent.id, { available: false });
    assert.equal(
      (await call("tickets", customer, form, 201)).agentId,
      second.id,
    );
    await update(second.id, { skills: ["General"] });
    assert.equal((await call("tickets", customer, form, 201)).agentId, null);
    await update(agent.id, { available: true });
    t.diagnostic(
      "Checked category, workload, availability, no match, and agent isolation",
    );
  }
  const path = "tickets/" + ticket.id;
  assert.ok(ticket.agentId);
  await call(path, admin, { agentId: agent.id }, 200, "PATCH");
  await call(path, staff, { status: "IN_PROGRESS" }, 200, "PATCH");
  await call(path, staff, { agentId: null }, 403, "PATCH");
  await call("register", "", profile("other"), 201);
  const other = await login("other");
  await call(path, other, undefined, 404);
  await call(path, customer, { status: "RESOLVED" }, 403, "PATCH");
  await call(path, admin, { agentId: null }, 200, "PATCH");
  await call(path, staff, undefined, 404);
  await call(path, admin, { agentId: agent.id }, 200, "PATCH");
  const messages = path + "/messages";
  await call(messages, customer, { body: "test", internal: true }, 403);
  await call(messages, staff, { body: "secret", internal: true }, 201);
  assert.equal((await call(path, customer)).messages.length, 0);
  assert.equal((await call(path, staff)).respondedAt, null);
  await call(messages, other, { body: "test" }, 404);
  const socket = connect(base, {
    auth: { token: customer },
    reconnection: false,
  });
  t.after(() => {
    socket.disconnect();
  });
  await new Promise<void>((resolve, reject) => {
    socket.once("connect", resolve).once("connect_error", reject);
  });
  const refresh = new Promise<void>((resolve, reject) => {
    const timer = setTimeout(() => reject(Error("No live update")), 3000);
    socket.once("refresh", () => {
      clearTimeout(timer);
      resolve();
    });
  });
  await call(messages, staff, { body: "Hello" }, 201);
  assert.equal((await call(path, customer)).messages.length, 1);
  await refresh;
  await call(path, staff, { status: "RESOLVED" }, 200, "PATCH");
  await call(path + "/feedback", other, { rating: 5, feedback: "" }, 404);
  await call(
    path + "/feedback",
    customer,
    { rating: 5, feedback: "Helpful" },
    204,
  );
  await db.ticket.update({
    where: { id: ticket.id },
    data: { responseDue: new Date(0) },
  });
  const { monitor } = await import("../src/sla");
  await monitor(ticket.id);
  assert.equal((await call(path, admin)).responseBreach, true);
  await call("people/" + agent.id, admin, { active: false }, 200, "PATCH");
  await call("me", staff, undefined, 401);
  await call("logout", customer, {}, 204);
  await call("me", customer, undefined, 401);
});
