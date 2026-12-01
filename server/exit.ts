// On Linux a pipe takes writes asynchronously, so `process.exit` right after `console.error` can drop that line; a write
// callback fires only once its data is out.
// Node 24 on Windows aborts with a libuv assertion (`!(handle->flags & UV_HANDLE_CLOSING)`, src\win\async.c) when
// `process.exit` runs just after `fetch` reused a keep-alive connection, so the process ends on its own once its loop
// drains, and `process.exit` only ends one that something still holds open.
const FORCED_EXIT_DELAY_MS = 1_000;

export function exitAfterFlush(code: number): void {
  process.exitCode = code;
  const flushed = (stream: NodeJS.WriteStream) => new Promise<void>((done) => stream.write("", () => done()));
  void Promise.all([flushed(process.stdout), flushed(process.stderr)]).then(() => {
    setTimeout(() => process.exit(code), FORCED_EXIT_DELAY_MS).unref();
  });
}
