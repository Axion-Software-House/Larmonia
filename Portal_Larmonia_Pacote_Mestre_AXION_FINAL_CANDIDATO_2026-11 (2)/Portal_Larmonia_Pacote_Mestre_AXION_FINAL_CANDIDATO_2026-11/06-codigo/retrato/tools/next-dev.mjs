import { spawn } from "node:child_process";
// The supervised preview supplies Vite-style CLI flags. Translate them for Next.
const input = process.argv.slice(2),
  args = ["dev"];
for (let i = 0; i < input.length; i++) {
  if (input[i] === "--host") {
    args.push("--hostname", input[++i]);
  } else if (input[i] !== "--strictPort") {
    args.push(input[i]);
  }
}
if (!args.includes("--hostname")) args.push("--hostname", "0.0.0.0");
if (!args.includes("--port")) args.push("--port", "4173");
const child = spawn(
  process.execPath,
  ["node_modules/next/dist/bin/next", ...args],
  { stdio: "inherit" },
);
for (const signal of ["SIGTERM", "SIGINT"])
  process.on(signal, () => child.kill(signal));
child.on("exit", (code) => process.exit(code ?? 1));
