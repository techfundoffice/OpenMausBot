import { existsSync } from "node:fs";
import path from "node:path";

export const DATA_DIR_NAME = ".ai-office-bot";
export const LEGACY_DATA_DIR_NAME = ".openmausbot";

/**
 * The data directory under `home` when OMB_DATA_DIR is not set. An install that predates the AI Office Bot name keeps
 * its legacy directory in place: it is never moved, so a still-running older process or service on it is never cut
 * off, and an existing new directory always wins.
 */
export function defaultDataDir(home, options) {
  return currentOrLegacy(home, DATA_DIR_NAME, LEGACY_DATA_DIR_NAME, options);
}

/** The phone companion's own state directory under `home`, kept in place under its legacy name the same way. */
export function defaultCompanionDir(home, options) {
  return currentOrLegacy(home, ".ai-office-bot-companion", ".openmausbot-companion", options);
}

function currentOrLegacy(home, name, legacyName, { exists = existsSync, join = path.join } = {}) {
  const current = join(home, name);
  if (exists(current)) return current;
  const legacy = join(home, legacyName);
  return exists(legacy) ? legacy : current;
}

/** OMB_DATA_DIR when set and non-empty, else defaultDataDir(home). */
export function resolveDataDir(env, home, options) {
  return env.OMB_DATA_DIR || defaultDataDir(home, options);
}

/** Whether `dir` is a default data directory under `home`, by either name. */
export function isDefaultDataDir(dir, home, { join = path.join, resolve = path.resolve } = {}) {
  const resolved = resolve(dir);
  return resolved === join(home, DATA_DIR_NAME) || resolved === join(home, LEGACY_DATA_DIR_NAME);
}

export const LEGACY_PRODUCT_NAME = "OpenMausBot";

/**
 * Electron names the desktop app's own folder (userData) after productName. Returns the legacy folder to keep using
 * when only it exists, else null; an existing folder under the current name always wins.
 */
export function legacyUserDataDir(appData, currentName, { exists = existsSync, join = path.join } = {}) {
  if (currentName === LEGACY_PRODUCT_NAME || exists(join(appData, currentName))) return null;
  const legacy = join(appData, LEGACY_PRODUCT_NAME);
  return exists(legacy) ? legacy : null;
}
