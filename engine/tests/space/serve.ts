// Serves a test page, bundled from source.
import { build } from "esbuild";
import { createServer } from "node:http";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "../../.."), starter = path.join(root, "skills/daubwright/assets/templates/space");
/** The starter imports its own copy of the engine; here that is the source. */
export const fromSource = { name: "engine-from-source", setup(b: { onResolve(o: { filter: RegExp }, f: (a: { path: string }) => { path: string }): void }) { b.onResolve({ filter: /^\.\/engine\/(index|space)\.js$/ }, (a) => ({ path: path.join(root, a.path.includes("space") ? "engine/src/space/index.ts" : "engine/src/index.ts") })); } };
export async function serveSpace(port = 0): Promise<{ url: string; close(): void }> {
  const server = createServer(async (q, a) => {
    const name = /^\/([a-z]+)(\.js)?$/.exec(new URL(q.url!, "http://x").pathname);
    if (!name) { a.statusCode = 404; a.end(); return; }
    if (!name[2]) { a.setHeader("content-type", "text/html"); a.end('<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><link rel="icon" href="data:,"><body style="margin:0"><script type="module" src="/' + name[1] + '.js"></script>'); return; }
    const out = await build({ entryPoints: [name[1] === "starter" ? path.join(starter, "main.js") : path.join(import.meta.dirname, name[1] + ".js")], plugins: [fromSource], bundle: true, format: "esm", target: "es2022", write: false, logLevel: "warning" });
    a.setHeader("content-type", "text/javascript"); a.end(out.outputFiles[0]!.text);
  });
  await new Promise<void>((r) => server.listen(port, "127.0.0.1", r));
  return { url: "http://127.0.0.1:" + (server.address() as { port: number }).port, close: () => { server.closeAllConnections(); server.close(); } };
}
