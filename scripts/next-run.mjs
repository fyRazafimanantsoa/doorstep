// Run Next with its own build folder for build/start.
// This keeps a running dev server's .next folder safe.
import { spawn } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const nextBin = path.join(root, "node_modules", "next", "dist", "bin", "next");
const [command, ...args] = process.argv.slice(2);

const env = { ...process.env };
if (command === "build" || command === "start") {
  env.DOORSTEP_DIST_DIR = "build";
}

const child = spawn(process.execPath, [nextBin, command, ...args], {
  cwd: root,
  stdio: "inherit",
  env,
});

child.on("exit", (code, signal) => {
  process.exit(signal ? 1 : code ?? 0);
});
