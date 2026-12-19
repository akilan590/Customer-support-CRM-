export const label = (v) =>
  v
    .toLowerCase()
    .replace("_", " ")
    .replace(/^./, (c) => c.toUpperCase());
export const date = (v) =>
  new Date(v).toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
export const breached = (t) =>
  t.responseBreach ||
  t.resolutionBreach ||
  +new Date(t.respondedAt || Date.now()) > +new Date(t.responseDue) ||
  +new Date(t.resolvedAt || Date.now()) > +new Date(t.resolutionDue);
