import Link from "next/link";
import type { Metadata } from "next";
import { getSeoInventoryReport } from "@/data/catalog";
import {
  seoCopyConfig,
  seoLifecycleRules,
  seoLinkingConfig,
  seoRenderConfig,
} from "@/data/seo-config-db";
import { buildMetadata } from "@/lib/seo";

/**
 * 【SEO owner ★★★★★】内部 SEO 运营观测台 (/seo-console)
 * 已配置 noindex + X-Robots-Tag + robots.txt Disallow，仅供 SEO 工程师核对：
 *  1) 各路由渲染策略表
 *  2) 关键词/店铺上下线全量状态明细
 *  3) AB 实验分组（Control vs Treatment）与最终渲染 Title/H1/FAQ 预览
 *  4) 内链强插规则与全局屏蔽列表
 */
export const dynamic = "force-dynamic";

export const metadata: Metadata = buildMetadata({
  title: "SEO Operations & Experiment Console",
  description: "Internal SEO control plane view (noindex).",
  path: "/seo-console",
  noindex: true,
});

export default async function SeoConsolePage() {
  const report = await getSeoInventoryReport();

  return (
    <>
      <section className="panel">
        <h1>SEO Operations &amp; Experiment Console</h1>
        <p className="muted">
          Internal control plane (<code>noindex</code> +{" "}
          <code>Disallow: /seo-console</code>). Export JSON feeds:{" "}
          <a href="/api/seo/inventory">/api/seo/inventory</a> ·{" "}
          <a href="/api/seo/experiments">/api/seo/experiments</a>
        </p>
      </section>

      <section className="panel">
        <h2>1. Route Rendering Matrix (seoRenderConfig)</h2>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Route Key</th>
                <th>Mode</th>
                <th>Revalidate</th>
                <th>dynamicParams</th>
                <th>SSG Rule</th>
                <th>Note</th>
              </tr>
            </thead>
            <tbody>
              {Object.entries(seoRenderConfig).map(([key, cfg]) => (
                <tr key={key}>
                  <td><code>{key}</code></td>
                  <td><code>{cfg.mode}</code></td>
                  <td>{cfg.revalidateSeconds}s</td>
                  <td>{String(cfg.dynamicParams)}</td>
                  <td>
                    {cfg.ssgLimit ? `Top ${cfg.ssgLimit}` : "All"}
                    {cfg.minMonthlySearchesForSsg
                      ? ` (vol >= ${cfg.minMonthlySearchesForSsg.toLocaleString()})`
                      : ""}
                  </td>
                  <td>{cfg.note}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="panel">
        <h2>2. Keyword Lifecycle &amp; Experiment Assignment</h2>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>URL</th>
                <th>HTTP</th>
                <th>Indexable / Sitemap</th>
                <th>Reason</th>
                <th>Render Mode</th>
                <th>Experiment Tag</th>
                <th>Rendered Title</th>
              </tr>
            </thead>
            <tbody>
              {report.keywords.map((kw) => (
                <tr key={kw.url}>
                  <td>
                    <Link href={kw.url}>{kw.url}</Link>
                  </td>
                  <td>
                    <code>{kw.httpStatus}</code>
                    {kw.redirectTo ? ` → ${kw.redirectTo}` : ""}
                  </td>
                  <td>
                    <span
                      className={
                        kw.effectiveIndexable ? "badge-online" : "badge-oos"
                      }
                    >
                      {kw.effectiveIndexable ? "index + sitemap" : "excluded"}
                    </span>
                  </td>
                  <td><code>{kw.reason}</code></td>
                  <td><code>{kw.renderMode ?? "—"}</code></td>
                  <td><code>{kw.experimentTag}</code></td>
                  <td>{kw.renderedTitle}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="panel">
        <h2>3. Active Split Experiments</h2>
        {report.experiments.map((exp) => (
          <div key={exp.id} className="exp-card">
            <h3>
              {exp.name} (<code>{exp.id}</code>)
            </h3>
            <p className="meta">
              Status: <strong>{exp.status}</strong> · Version: {exp.version} · Started:{" "}
              {exp.startedAt.slice(0, 10)} · Hypothesis: {exp.hypothesis}
            </p>
            <div className="two-col">
              <div>
                <strong>Control ({exp.controlUrls.length}):</strong>
                <ul className="plain-list">
                  {exp.controlUrls.map((u) => (
                    <li key={u}><Link href={u}>{u}</Link></li>
                  ))}
                </ul>
              </div>
              <div>
                <strong>Treatment ({exp.treatmentUrls.length}):</strong>
                <ul className="plain-list">
                  {exp.treatmentUrls.map((u) => (
                    <li key={u}><Link href={u}>{u}</Link></li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        ))}
      </section>

      <section className="two-col">
        <div className="panel">
          <h2>4. Explicit Lifecycle Rules ({seoLifecycleRules.length})</h2>
          <ul className="plain-list">
            {seoLifecycleRules.map((rule) => (
              <li key={rule.path}>
                <code>{rule.path}</code> → <strong>{rule.status}</strong>
                {rule.redirectTo ? ` → ${rule.redirectTo}` : ""}
                <div className="meta">{rule.reason}</div>
              </li>
            ))}
          </ul>
        </div>

        <div className="panel">
          <h2>5. Internal Linking &amp; Copy Overrides</h2>
          <p className="meta">
            Strategy: <code>{seoLinkingConfig.keywordRelatedStrategy}</code> ·
            Default Anchor: <code>{seoLinkingConfig.defaultAnchorStyle}</code> ·
            Blocked: <code>{seoLinkingConfig.blockedTargets.join(", ")}</code>
          </p>
          <ul className="plain-list">
            {seoLinkingConfig.pinnedLinks.map((p) => (
              <li key={`${p.sourcePath}->${p.targetPath}`}>
                <code>{p.sourcePath}</code> → <code>{p.targetPath}</code> (
                {p.anchorText})
              </li>
            ))}
          </ul>
          <p className="meta" style={{ marginTop: 12 }}>
            Page Overrides:{" "}
            <code>{Object.keys(seoCopyConfig.pageOverrides).join(", ")}</code>
          </p>
        </div>
      </section>
    </>
  );
}
