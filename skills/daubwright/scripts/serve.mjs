#!/usr/bin/env node
import path from "node:path";
import { serve } from "./lib/browser.mjs";
import { number, run, usage } from "./lib/cli.mjs";

const HELP = `serve: open a study in your own browser.

  node serve.mjs <folder> [--port 8123]

Listens on 127.0.0.1 only. Stop with Ctrl+C.`;

await run(HELP, { port: { type: "string", default: "8123" } }, async ({ port }, [folder]) => {
  if (!folder) throw usage("name a study folder.\n\n" + HELP);
  const { url } = await serve(path.resolve(folder), number(port, "port", { min: 0, max: 65535 }));
  console.log(url);
});
