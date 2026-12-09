// Stdio pipe from a bot engine to the Egor relay. The container is on VM 100, so it
// cannot open the Windows loopback at 127.0.0.1:8791. The bearer stays in a file.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { createInterface } from "node:readline";
import { fileURLToPath } from "node:url";

export const DEFAULT_CCAI_MCP_URL = "https://ccai-mcp-relay.webmaster-bc8.workers.dev/mcp";

const FORWARDED = new Set(["initialize", "tools/list", "tools/call"]);

type RpcId = string | number | null;

type Frame = { id?: RpcId; method?: string };

export function readTokenFile(path: string | undefined): { ok: true; token: string } | { ok: false } {
  if (!path?.trim()) return { ok: false };
  let text: string;
  try {
    text = readFileSync(path, "utf8");
  } catch {
    return { ok: false };
  }
  const token = text.trim();
  if (!token || /[\r\n]/.test(token)) return { ok: false };
  return { ok: true, token };
}

/** Drop the bearer if a reply or an error string repeats it. */
export function redact(text: string, token: string): string {
  if (!token) return text;
  return text.split(token).join("[redacted]");
}

function errorLine(id: RpcId, code: number, message: string): string {
  return JSON.stringify({ jsonrpc: "2.0", id, error: { code, message } });
}

export async function forwardFrame(
  raw: unknown,
  options: { url: string; token: string | null; fetchImpl?: typeof fetch },
): Promise<string | null> {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return errorLine(null, -32600, "Invalid request");
  const frame = raw as Frame;
  const id: RpcId = frame.id === undefined ? null : frame.id;
  const method = typeof frame.method === "string" ? frame.method : "";
  if (!FORWARDED.has(method)) {
    if (frame.id === undefined) return null;
    return errorLine(id, -32601, `Method not found: ${method || "missing"}`);
  }
  if (!options.token) return errorLine(id, -32000, "token file is unset");
  const fetchImpl = options.fetchImpl ?? fetch;
  let response: Response;
  try {
    response = await fetchImpl(options.url, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${options.token}`,
        "Content-Type": "application/json",
        Accept: "application/json, text/event-stream",
      },
      body: JSON.stringify(raw),
      signal: AbortSignal.timeout(130_000),
    });
  } catch {
    return errorLine(id, -32000, "Could not reach the Egor relay.");
  }
  if (response.status === 202) return null;
  if (!response.ok) return errorLine(id, -32000, `relay returned HTTP ${response.status}`);
  const text = await response.text();
  try {
    return redact(JSON.stringify(JSON.parse(text) as unknown), options.token);
  } catch {
    return errorLine(id, -32700, "Parse error");
  }
}

export async function runBridge(
  input: NodeJS.ReadableStream,
  output: NodeJS.WritableStream,
  env: NodeJS.ProcessEnv = process.env,
  fetchImpl?: typeof fetch,
): Promise<void> {
  const url = (env.CCAI_MCP_URL || DEFAULT_CCAI_MCP_URL).trim() || DEFAULT_CCAI_MCP_URL;
  const read = readTokenFile(env.CCAI_MCP_TOKEN_FILE);
  const token = read.ok ? read.token : null;
  const lines = createInterface({ input, crlfDelay: Infinity });
  for await (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    let parsed: unknown;
    try {
      parsed = JSON.parse(trimmed) as unknown;
    } catch {
      output.write(`${errorLine(null, -32700, "Parse error")}\n`);
      continue;
    }
    const reply = await forwardFrame(parsed, { url, token, fetchImpl });
    if (reply) output.write(`${redact(reply, token ?? "")}\n`);
  }
}

function startedDirectly(): boolean {
  const entry = process.argv[1];
  if (!entry) return false;
  return resolve(fileURLToPath(import.meta.url)) === resolve(entry);
}

if (startedDirectly()) {
  runBridge(process.stdin, process.stdout).catch(() => {
    process.stderr.write("bridge failed\n");
    process.exitCode = 1;
  });
}
