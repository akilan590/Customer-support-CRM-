import { db } from "./core";
import { io } from "./events";
export async function monitor(ticketId?: number) {
  const now = new Date();
  const { responseDue, resolutionDue } = db.ticket.fields;
  const response = await db.ticket.updateMany({
    where: {
      id: ticketId,
      responseBreach: false,
      responseDue: { lt: now },
      OR: [{ respondedAt: null }, { respondedAt: { gt: responseDue } }],
    },
    data: { responseBreach: true },
  });
  const resolution = await db.ticket.updateMany({
    where: {
      id: ticketId,
      resolutionBreach: false,
      resolutionDue: { lt: now },
      OR: [{ resolvedAt: null }, { resolvedAt: { gt: resolutionDue } }],
    },
    data: { resolutionBreach: true },
  });
  if (response.count + resolution.count)
    io.to(["ADMIN", "AGENT"]).emit("refresh");
}
