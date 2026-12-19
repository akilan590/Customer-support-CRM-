export const categories = /** @type {const} */ ([
  "Technical",
  "Billing",
  "Account",
  "General",
]);
export const statuses = /** @type {const} */ ([
  "OPEN",
  "IN_PROGRESS",
  "WAITING",
  "RESOLVED",
]);
export const priorities = /** @type {const} */ ([
  "LOW",
  "MEDIUM",
  "HIGH",
  "URGENT",
]);
// Hours to first public staff reply and resolution, measured continuously.
export const targets = {
  LOW: [24, 96],
  MEDIUM: [8, 48],
  HIGH: [4, 24],
  URGENT: [1, 8],
};
