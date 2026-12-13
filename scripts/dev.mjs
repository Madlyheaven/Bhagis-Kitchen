import { spawn, spawnSync } from "node:child_process";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { createServer } from "node:net";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const apiPort = Number(process.env.BHAGI_API_PORT ?? 8787);
const nextArgs = process.argv.slice(2);
const portIndex = nextArgs.findIndex((value) => value === "--port" || value === "-p");
const webPort = Number(portIndex >= 0 ? nextArgs[portIndex + 1] : process.env.PORT ?? 3000);
const children = new Set();
let stopping = false;

function stop(code = 0) {
  if (stopping) return;
  stopping = true;
  process.exitCode = code;
  for (const child of children) {
    if (child.exitCode !== null || child.signalCode !== null) continue;
    if (process.platform === "win32") {
      // Stop only the process trees this command started, including workerd.
      spawnSync("taskkill.exe", ["/pid", String(child.pid), "/t", "/f"], { stdio: "ignore", windowsHide: true });
    } else child.kill("SIGTERM");
  }
}

function launch(script, args, nonInteractive = false) {
  const child = spawn(process.execPath, [script, ...args], {
    cwd: root, windowsHide: true,
    stdio: [nonInteractive ? "ignore" : "inherit", "inherit", "inherit"],
    env: { ...process.env, BHAGI_API_PORT: String(apiPort), ...(nonInteractive ? { CI: "1" } : {}) },
  });
  children.add(child);
  child.on("error", (error) => { console.error(error.message); stop(1); });
  return child;
}

async function requireFreePort(port) {
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error(`Invalid local port: ${port}`);
  await new Promise((resolve, reject) => {
    const server = createServer();
    server.once("error", () => reject(new Error(`Port ${port} is already in use. Stop its existing dev command or select a different port.`)));
    server.listen(port, "127.0.0.1", () => server.close(resolve));
  });
}

async function waitForApi(child) {
  const date = new Date(Date.now() + 330 * 60_000).toISOString().slice(0, 10);
  const deadline = Date.now() + 60_000;
  while (Date.now() < deadline && !stopping) {
    if (child.exitCode !== null || child.signalCode !== null) throw new Error("The local API stopped during startup.");
    try {
      const response = await fetch(`http://127.0.0.1:${apiPort}/api/food-orders/availability?date=${date}`, { signal: AbortSignal.timeout(1500) });
      const data = await response.json();
      if (response.ok && data.date === date && data.meals?.lunch && data.meals?.dinner) return;
    } catch { /* The Worker is still compiling or starting. */ }
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  throw new Error("Local availability did not become ready. Check the Worker and migration errors above.");
}

process.on("SIGINT", () => stop());
process.on("SIGTERM", () => stop());

try {
  await requireFreePort(apiPort);
  await requireFreePort(webPort);
  const config = JSON.parse(await readFile(path.join(root, "wrangler.json"), "utf8"));
  // Use the usual local state without production builds, scheduled jobs,
  // or hosted AI calls. Keep the config beside .dev.vars so Wrangler loads it.
  delete config.build;
  delete config.triggers;
  delete config.routes;
  delete config.ai;
  config.main = "./worker/dev.ts";
  const assets = path.join(root, ".wrangler", "dev-assets");
  await mkdir(assets, { recursive: true });
  config.assets = { directory: assets, binding: "ASSETS" };
  const localConfig = path.join(root, ".wrangler.local.json");
  await writeFile(localConfig, JSON.stringify(config, null, 2));
  const wrangler = path.join(root, "node_modules/wrangler/bin/wrangler.js");
  const state = path.join(root, ".wrangler/state");
  const database = config.d1_databases.find((database) => database.binding === "DB");
  if (!database) throw new Error("Missing local DB binding in wrangler.json.");

  console.log("Applying pending migrations to local D1 only…");
  const migration = launch(wrangler, ["d1", "migrations", "apply", database.database_name, "--config", localConfig, "--local", "--persist-to", state], true);
  const code = await new Promise((resolve) => migration.once("exit", resolve));
  if (code !== 0 || stopping) throw new Error("Local migrations did not complete; storefront startup was stopped.");

  const api = launch(wrangler, ["dev", "--config", localConfig, "--local", "--ip", "127.0.0.1", "--port", String(apiPort), "--persist-to", state, "--show-interactive-dev-session=false"], true);
  api.once("exit", (code) => stop(code ?? 1));
  await waitForApi(api);
  console.log(`Local availability is ready. Starting storefront on http://localhost:${webPort}`);
  const web = launch(path.join(root, "node_modules/next/dist/bin/next"), ["dev", ...nextArgs]);
  web.once("exit", (code) => stop(code ?? 1));
} catch (error) {
  console.error(error.message);
  stop(1);
}
