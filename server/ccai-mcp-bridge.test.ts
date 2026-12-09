import { spawn } from "node:child_process";
import { createServer, type Server } from "node:http";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it } from "vitest";

const BRIDGE = fileURLToPath(new URL("./ccai-mcp-bridge.ts", import.meta.url));
const SECRET = "relay-token-test-value";

function listen(server: Server): Promise<string> {
  return new Promise((resolve) => {
    server.listen(0, "127.0.0.1", () => {
      const address = server.address();
      if (!address || typeof address === "string") throw new Error("no port");
      resolve(`http://127.0.0.1:${address.port}/mcp`);
    });
  });
}

function runChild(env: NodeJS.ProcessEnv, line: string): Promise<{ stdout: string; stderr: string }> {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, ["--experimental-strip-types", "--no-warnings", BRIDGE], {
      stdio: ["pipe", "pipe", "pipe"],
      env,
    });
    let stdout = "";
    let stderr = "";
    child.stdout.setEncoding("utf8");
    child.stderr.setEncoding("utf8");
    child.stdout.on("data", (chunk: string) => { stdout += chunk; });
    child.stderr.on("data", (chunk: string) => { stderr += chunk; });
    child.on("error", reject);
    child.on("close", () => resolve({ stdout, stderr }));
    child.stdin.write(`${line}\n`);
    child.stdin.end();
  });
}

describe("ccai mcp bridge", () => {
  const dirs: string[] = [];
  const servers: Server[] = [];

  afterEach(async () => {
    await Promise.all(servers.splice(0).map((server) => new Promise<void>((resolve) => server.close(() => resolve()))));
    for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true });
  });

  it("returns the upstream tools list and keeps the bearer out of the pipes", async () => {
    let seenBearer = false;
    const server = createServer((req, res) => {
      const chunks: Buffer[] = [];
      req.on("data", (chunk: Buffer) => chunks.push(chunk));
      req.on("end", () => {
        const header = req.headers.authorization ?? "";
        seenBearer = header === `Bearer ${SECRET}`;
        const body = JSON.parse(Buffer.concat(chunks).toString("utf8")) as { id?: number };
        res.writeHead(200, { "content-type": "application/json" });
        res.end(JSON.stringify({ jsonrpc: "2.0", id: body.id ?? null, result: { tools: [{ name: "ccai_status" }] } }));
      });
    });
    servers.push(server);
    const url = await listen(server);
    const dir = mkdtempSync(join(tmpdir(), "ccai-bridge-"));
    dirs.push(dir);
    const tokenFile = join(dir, "egor-mcp.token");
    writeFileSync(tokenFile, `${SECRET}\n`, { mode: 0o600 });
    const { stdout, stderr } = await runChild({
      CCAI_MCP_URL: url,
      CCAI_MCP_TOKEN_FILE: tokenFile,
      PATH: process.env.PATH,
      SystemRoot: process.env.SystemRoot,
    }, JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list" }));
    expect(seenBearer).toBe(true);
    expect(stdout).toContain("ccai_status");
    expect(stdout.includes(SECRET)).toBe(false);
    expect(stderr.includes(SECRET)).toBe(false);
  });

  it("answers that the token file is unset and does not call the relay", async () => {
    let calls = 0;
    const server = createServer((_req, res) => {
      calls += 1;
      res.writeHead(500);
      res.end();
    });
    servers.push(server);
    const url = await listen(server);
    const { stdout } = await runChild({
      CCAI_MCP_URL: url,
      PATH: process.env.PATH,
      SystemRoot: process.env.SystemRoot,
    }, JSON.stringify({ jsonrpc: "2.0", id: 2, method: "tools/list" }));
    expect(stdout).toContain("token file is unset");
    expect(calls).toBe(0);
  });
});
