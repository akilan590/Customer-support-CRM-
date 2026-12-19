import { Server } from "socket.io";
import type { Ticket } from "@prisma/client";
export const io = new Server();
export function changed(
  ticket: Ticket,
  internal = false,
  previous?: number | null,
) {
  const rooms = ["ADMIN"];
  if (!internal) rooms.push("user:" + ticket.customerId);
  for (const id of [ticket.agentId, previous]) if (id) rooms.push("user:" + id);
  io.to(rooms).emit("refresh");
}
import { verify } from "./auth";
io.use(async (socket, next) => {
  try {
    const user = await verify(socket.handshake.auth.token);
    socket.data.user = user;
    next();
  } catch {
    next(new Error("Unauthorized"));
  }
});
io.on("connection", (socket) => {
  const u = socket.data.user;
  socket.join(["user:" + u.id, u.role]);
});
