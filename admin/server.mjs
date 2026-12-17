import { createServer } from "node:http";
import { createHash, randomUUID } from "node:crypto";
import { createRequire } from "node:module";
import { readFileSync, writeFileSync, renameSync, mkdirSync, existsSync } from "node:fs";
import { resolve } from "node:path";
import { build, context } from "esbuild";

const require = createRequire(import.meta.url);
const file = resolve("src/data/seo-settings.json");
const data = resolve(".data/admin");
const modelFile = resolve(data, "model.cjs");
const historyFile = resolve(data, "history.json");
const revision = () => createHash("sha256").update(readFileSync(file)).digest("hex");
const history = () => (existsSync(historyFile) ? JSON.parse(readFileSync(historyFile, "utf8")) : []);

function writeJSON(path, value) {
  const temp = path + "." + randomUUID() + ".tmp";
  writeFileSync(temp, JSON.stringify(value, null, 2) + "\n", { flag: "wx", mode: 0o600 });
  renameSync(temp, path);
}

async function readBody(req) {
  let size = 0;
  const chunks = [];
  for await (const chunk of req) {
    size += chunk.length;
    if (size > 1024 * 1024) throw Error("配置不能超过 1 MB");
    chunks.push(chunk);
  }
  return JSON.parse(Buffer.concat(chunks).toString("utf8"));
}

export async function startAdmin(port, sitePort, mode) {
  mkdirSync(data, { recursive: true });
  const site = "http://localhost:" + sitePort;
  const allowed = new Set(["localhost:" + port, "127.0.0.1:" + port]);
  // 本地构建 React 后台，所有脚本、字体和图标均无需访问外网。
  const bundle = await build({
    entryPoints: ["admin/main.tsx"],
    bundle: true,
    write: false,
    minify: true,
    define: { "process.env.NODE_ENV": '"production"' },
  });
  const assets = new Map([
    ["/", ["text/html; charset=utf-8", readFileSync("admin/index.html")]],
    ["/admin.js", ["text/javascript; charset=utf-8", bundle.outputFiles[0].contents]],
    ["/admin.css", ["text/css; charset=utf-8", readFileSync("admin/admin.css")]],
  ]);
  // 复用 Next.js 的 TypeScript 数据模型。重建时加载最新 JSON，避免进程模块缓存。
  const model = await context({
    entryPoints: ["admin/model.ts"],
    bundle: true,
    platform: "node",
    format: "cjs",
    external: ["zod"],
    outfile: modelFile,
    define: { "process.env.CATALOG_LATENCY_MS": '"0"' },
  });
  let busy = false;
  async function load() {
    await model.rebuild();
    delete require.cache[modelFile];
    return require(modelFile);
  }
  await load();
  const server = createServer(async (req, res) => {
    const host = req.headers.host;
    res.setHeader("Cache-Control", "no-store");
    res.setHeader("X-Robots-Tag", "noindex, nofollow");
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader(
      "Content-Security-Policy",
      "default-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'",
    );
    const send = (status, body) => {
      res.writeHead(status, { "Content-Type": "application/json; charset=utf-8" });
      res.end(JSON.stringify(body));
    };
    if (!allowed.has(host) || (req.headers.origin && req.headers.origin !== "http://" + host)) {
      return send(403, { error: "只允许从本机后台访问" });
    }
    if (req.url === "/favicon.ico") return res.writeHead(204).end();
    const asset = assets.get(req.url);
    if (req.method === "GET" && asset) {
      res.writeHead(200, { "Content-Type": asset[0] });
      return res.end(asset[1]);
    }
    if (req.url !== "/api/config" || !["GET", "POST"].includes(req.method)) return send(404, {});
    const mutation = req.method === "POST";
    if (
      mutation &&
      (req.headers.origin !== "http://" + host || req.headers["content-type"] !== "application/json")
    ) {
      return send(403, { error: "请从本机配置后台提交" });
    }
    if (busy && mutation) return send(409, { error: "正在保存，请稍后刷新重试" });
    if (mutation) busy = true;
    try {
      if (mutation) {
        const input = await readBody(req);
        const { validate, settings } = await load();
        if (revision() !== input.revision) return send(409, { error: "配置已变更，请刷新后重新编辑" });
        const records = history();
        const restore = input.restore && records.find((item) => item.id === input.restore);
        if (input.restore && !restore) throw Error("未找到这个历史版本");
        const next = validate(restore ? restore.settings : input.settings);
        const summary = restore
          ? "撤销至「" + restore.summary + "」之前"
          : String(input.summary || "修改配置").slice(0, 120);
        const previous = JSON.parse(readFileSync(file, "utf8"));
        if (JSON.stringify(previous) !== JSON.stringify(next)) {
          const record = { id: randomUUID(), date: new Date().toISOString(), summary, settings };
          writeJSON(historyFile, [record, ...records].slice(0, 30));
          writeJSON(file, next);
        }
      }
      const current = await load();
      const hash = revision();
      const state = await current.snapshot();
      send(200, {
        ...state,
        revision: hash,
        mode,
        site,
        history: history().map(({ id, date, summary }) => ({ id, date, summary })),
      });
    } catch (error) {
      console.error(error.message);
      send(mutation ? 400 : 500, { error: error.message });
    } finally {
      if (mutation) busy = false;
    }
  });
  server.on("close", () => model.dispose());
  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(port, "127.0.0.1", resolve);
  });
  console.log("  SEO 配置后台   http://localhost:" + port);
  return server;
}
