import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import test from "node:test";

import { defaultCompanionDir, defaultDataDir, isDefaultDataDir, legacyUserDataDir, resolveDataDir } from "./data-dir.mjs";

function home(t, ...dirs) {
  const root = mkdtempSync(path.join(tmpdir(), "omb-data-dir-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  for (const dir of dirs) mkdirSync(path.join(root, dir), { recursive: true });
  return root;
}

test("a fresh home gets the new directory, without creating anything", t => {
  const root = home(t);
  assert.equal(defaultDataDir(root), path.join(root, ".ai-office-bot"));
  assert.deepEqual(readdirSync(root), []);
});

test("an install with only the legacy directory keeps using it in place", t => {
  const root = home(t, ".openmausbot");
  writeFileSync(path.join(root, ".openmausbot", "config.json"), "{}");
  assert.equal(defaultDataDir(root), path.join(root, ".openmausbot"));
  assert.ok(existsSync(path.join(root, ".openmausbot", "config.json")));
  assert.ok(!existsSync(path.join(root, ".ai-office-bot")));
});

test("an existing new directory wins over the legacy one, which stays untouched", t => {
  const root = home(t, ".openmausbot", ".ai-office-bot");
  assert.equal(defaultDataDir(root), path.join(root, ".ai-office-bot"));
  assert.ok(existsSync(path.join(root, ".openmausbot")));
});

test("OMB_DATA_DIR always wins, even over a legacy directory", t => {
  const root = home(t, ".openmausbot");
  assert.equal(resolveDataDir({ OMB_DATA_DIR: "/srv/omb" }, root), "/srv/omb");
  assert.equal(resolveDataDir({ OMB_DATA_DIR: "" }, root), path.join(root, ".openmausbot"));
  assert.equal(resolveDataDir({}, root), path.join(root, ".openmausbot"));
});

test("a container volume resolves with posix paths", () => {
  const seen = new Set(["/data/.openmausbot"]);
  const options = { exists: dir => seen.has(dir), join: path.posix.join };
  assert.equal(resolveDataDir({}, "/data", options), "/data/.openmausbot");
  seen.add("/data/.ai-office-bot");
  assert.equal(resolveDataDir({}, "/data", options), "/data/.ai-office-bot");
  assert.equal(resolveDataDir({}, "/empty", options), "/empty/.ai-office-bot");
});

test("both names count as the default directory, and nothing else does", () => {
  assert.ok(isDefaultDataDir("/home/me/.ai-office-bot", "/home/me", path.posix));
  assert.ok(isDefaultDataDir("/home/me/.openmausbot/", "/home/me", path.posix));
  assert.ok(!isDefaultDataDir("/home/me/.ai-office-bot-work", "/home/me", path.posix));
  assert.ok(!isDefaultDataDir("/srv/.ai-office-bot", "/home/me", path.posix));
});

test("the desktop app keeps its legacy folder only while no current one exists", () => {
  const seen = new Set();
  const options = { exists: dir => seen.has(dir), join: path.win32.join };
  const appData = "C:\\Users\\me\\AppData\\Roaming";
  assert.equal(legacyUserDataDir(appData, "AI Office Bot", options), null);
  seen.add(path.win32.join(appData, "OpenMausBot"));
  assert.equal(legacyUserDataDir(appData, "AI Office Bot", options), path.win32.join(appData, "OpenMausBot"));
  seen.add(path.win32.join(appData, "AI Office Bot"));
  assert.equal(legacyUserDataDir(appData, "AI Office Bot", options), null);
  assert.equal(legacyUserDataDir(appData, "OpenMausBot", options), null);
});

test("paired phones stay paired: the companion keeps its legacy directory until a current one exists", t => {
  const root = home(t, ".openmausbot-companion");
  assert.equal(defaultCompanionDir(root), path.join(root, ".openmausbot-companion"));
  mkdirSync(path.join(root, ".ai-office-bot-companion"));
  assert.equal(defaultCompanionDir(root), path.join(root, ".ai-office-bot-companion"));
});
