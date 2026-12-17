import { spawn } from "node:child_process";
import { createRequire } from "node:module";
import { startAdmin } from "../admin/server.mjs";

const require = createRequire(import.meta.url);
const [mode, ...args] = process.argv.slice(2);
const portIndex = args.findIndex((a) => a === "-p" || a === "--port");
const sitePort = Number(
  (portIndex !== -1 ? args[portIndex + 1] : args.find((a) => a.startsWith("--port="))?.slice(7)) ??
    process.env.PORT ??
    3000,
);
const adminPort = Number(process.env.ADMIN_PORT ?? 3001);
if (
  [sitePort, adminPort].some((p) => !Number.isInteger(p) || p < 1 || p > 65535) ||
  sitePort === adminPort
) {
  throw Error("PORT 和 ADMIN_PORT 需为不同的有效端口");
}

try {
  process.env.SITE_URL ??= process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:" + sitePort;
  const server = await startAdmin(adminPort, sitePort, mode);
  const child =
    mode === "admin"
      ? null
      : spawn(
          process.execPath,
          [
            require.resolve("next/dist/bin/next"),
            mode,
            ...args,
            ...(portIndex < 0 && !args.some((a) => a.startsWith("--port="))
              ? ["-p", String(sitePort)]
              : []),
          ],
          { stdio: "inherit" },
        );
  child?.once("exit", (code) => {
    process.exitCode = code ?? 0;
    server.close();
  });
  child?.once("error", (err) => {
    console.error(err);
    process.exitCode = 1;
    server.close();
  });
  for (const signal of ["SIGINT", "SIGTERM"]) {
    process.once(signal, () => {
      if (child) child.kill(signal);
      else server.close();
    });
  }
} catch (error) {
  console.error(
    error.code === "EADDRINUSE" ? "后台端口被占用，请修改 ADMIN_PORT 或停止已有进程" : error,
  );
  process.exit(1);
}
