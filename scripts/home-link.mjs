// The paired computer's end of the home connection. The session cookie is the one pairing already issued.
// This process dials public sites from this computer. It does not print the cookie or the computer secret.
import { randomBytes, randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { hostname } from "node:os";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { linkUrl, runDeviceLink } from "../electron/device-link.mjs";
import { linkPath } from "../electron/device-link-protocol.mjs";

const PLATFORMS = new Set(["darwin", "win32", "linux"]);

/** `name=value` from the cookie file pairing left, or null. A newline is refused. */
export function sessionCookie(env, read = readFileSync) {
  const file = typeof env.OMB_HOME_LINK_COOKIE_FILE === "string" ? env.OMB_HOME_LINK_COOKIE_FILE.trim() : "";
  if (!file) return null;
  let text;
  try { text = read(file, "utf8"); } catch { return null; }
  const cookie = text.trim();
  if (!cookie || /[\r\n]/.test(cookie) || !cookie.includes("=")) return null;
  return cookie;
}

/** What this computer registers: its internet connection, and not its folders, terminal, or screen. */
export function homeRegistration(environmentId, id = randomUUID()) {
  return {
    id,
    name: hostname().slice(0, 120) || "home",
    environmentId,
    folders: [],
    terminal: false,
    computer: false,
    internet: true,
    ...(PLATFORMS.has(process.platform) ? { platform: process.platform } : {}),
  };
}

async function main() {
  const origin = process.argv[2]?.trim();
  const cookie = sessionCookie(process.env);
  if (!origin || !cookie) {
    process.stderr.write("Pair this computer first\n");
    process.exitCode = 1;
    return;
  }
  const secret = randomBytes(32).toString("hex");
  const headers = { cookie, origin, "x-omb-computer-secret": secret };
  let environmentId;
  try {
    const described = await fetch(new URL("/.well-known/ai-office-bot/environment", origin), { headers: { cookie, origin } });
    if (described.status === 401 || described.status === 403) {
      process.stderr.write("Pair this computer first\n");
      process.exitCode = 1;
      return;
    }
    const body = await described.json();
    environmentId = body?.environmentId;
    if (!described.ok || typeof environmentId !== "string") throw new Error("unreachable");
  } catch {
    process.stderr.write("Could not open the home connection\n");
    process.exitCode = 1;
    return;
  }
  const registration = homeRegistration(environmentId);
  const connected = await fetch(new URL("/api/shared-computers/connect", origin), {
    method: "POST",
    headers: { ...headers, "content-type": "application/json" },
    body: JSON.stringify(registration),
  });
  if (connected.status === 401 || connected.status === 403) {
    process.stderr.write("Pair this computer first\n");
    process.exitCode = 1;
    return;
  }
  if (!connected.ok) {
    process.stderr.write("Could not open the home connection\n");
    process.exitCode = 1;
    return;
  }
  const stop = new AbortController();
  process.once("SIGINT", () => stop.abort());
  while (!stop.signal.aborted) {
    await runDeviceLink({ url: linkUrl(origin, linkPath(registration.id)), headers, signal: stop.signal });
    if (stop.signal.aborted) break;
    await new Promise((resolve) => setTimeout(resolve, 2_000));
  }
}

function startedDirectly() {
  const entry = process.argv[1];
  if (!entry) return false;
  return resolve(fileURLToPath(import.meta.url)) === resolve(entry);
}

if (startedDirectly()) {
  main().catch(() => {
    process.stderr.write("Could not open the home connection\n");
    process.exitCode = 1;
  });
}
