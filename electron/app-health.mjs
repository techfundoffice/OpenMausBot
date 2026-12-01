/** The `app` an AI Office Bot server names in /api/health; already released servers answer with the legacy name. */
export const HEALTH_APP_NAMES = Object.freeze(["ai-office-bot", "openmausbot"]);

export function isAppHealth(body) {
  return HEALTH_APP_NAMES.includes(body?.app);
}
