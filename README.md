# SEO Lab：独立 SEO 页面服务（Next.js 16 实战场）

技术栈：Next.js 16（App Router）+ React 19 + TypeScript。
本仓库模拟独立 SEO 页面服务，主要练习速卖通式的关键词搜索结果落地页 `/w/wholesale-关键词.html`。爬虫和访客访问同一 URL 时获得同一版本的落地页，交易链接跳到由 `MAIN_SITE_URL` 指定的主站。

## 0. 快速启动

```bash
npm install
npm run dev
```

生产构建与运行（`ALLOW_INDEXING=true` 开启可爬取 `robots.txt`）：

```bash
SITE_URL=https://alilab.example.com ALLOW_INDEXING=true npm run build
SITE_URL=https://alilab.example.com ALLOW_INDEXING=true npm start
```

---

## 1. 五大核心配置能力（都在 `src/data/seo-config-db.ts`）

| 能力 | 配置位置 | 联动机制 |
|---|---|---|
| **上下线治理** | `seoLifecycleRules` | `online` 按质量门槛决定索引资格；`noindex` 返回 200 并输出索引指令；`redirect` 返回 308；`offline_404` 和 `offline_410` 分别返回 404 和 410。站内推广链接、词页 sitemap 共用索引资格。 |
| **渲染方式配置** | `keywordRenderOverrides` 和 `seoRenderConfig.keyword` | `SSG` 构建时生成，`ISR` 首次访问生成并缓存，`SSR` 每次请求渲染。单页覆写以外，按搜索量门槛和 Top N 确定构建名单。 |
| **组页文案配置** | `seoCopyConfig` | 从模拟库读取页面模板（`title`/`description`/`h1`/`leadIntro`/`faqTemplates`）及单页人工覆写（`Override > 实验变体 > 默认模板`） |
| **内链拓扑配置** | `seoLinkingConfig` | 控制首页/类目/词页/商品页内链配额、共现+同大类兜底策略、锚文本风格（`exact`/`with_count`/`with_price`）、人工强插与黑名单屏蔽 |
| **页面实验与分析** | `seoExperiments` | 按指定 URL 范围、固定分组或确定性哈希分配 `control` / `treatment`，在 HTML、响应头和导出清单中使用同一分组。 |

三种方式可以用 `wireless-charger`、`gan-charger`、`desk-lamp` 验收。SSR 请求由 Next.js rewrite 内部改写，浏览器 URL 与 canonical 都保留 `/w/wholesale-desk-lamp.html`。已生成词页的 ISR 间隔由路由文件里的 `revalidate = 3600` 声明。观察真实缓存行为时请查看 `Cache-Control` 和 `X-Nextjs-Cache`。

公开地址、内链、sitemap 和实验快照共用 `keywordPath(slug)`。例如 slug `wireless-charger` 对应 `/w/wholesale-wireless-charger.html`。旧入口 `/s/wireless-charger` 会永久跳转到这个地址。

模拟库目前是随代码部署的 TS 文件。编辑后开发环境自动刷新，生产环境重新构建并部署。`/api/seo/revalidate` 可以让已部署版本重新生成指定的缓存页面，需要显式设置 `SEO_REVALIDATE_TOKEN`。

---

## 2. 站点结构地图

```text
src/
├─ data/seo-config-db.ts          ★★★★★ SEO 运营配置中心（上下线/渲染/文案/内链/实验）
├─ seo/engine.ts                  ★★★★★ 统一决策引擎（模板插值、分桶哈希、生命周期校验）
├─ seo/keyword-page.tsx            ★★★★★ 三种渲染方式共用的关键词页模板
├─ lib/keyword-url.ts             ★★★★★ 关键词 slug 与公开 URL 的转换
├─ proxy.ts                       ★★★★★ 入口拦截：URL 规范化(308)、合并跳转(308)、永久下线(410)、实验响应头注入
├─ app/
│   ├─ page.tsx                   ★★★   SEO 首页 Hub（无搜索框，纯静态权重分发）
│   ├─ directory/                 ★★★★  A-Z 词库字母目录（让爬虫 2 跳发现全站在线词页）
│   ├─ c/[...slug]/page.tsx       ★★★★  L1/L2 多级类目树（dynamicParams=false）
│   ├─ w/[keyword]/page.tsx       ★★★★★ 搜索结果落地页 /w/wholesale-关键词.html
│   ├─ seo-render/keyword/        ★★★★★ 逐请求渲染入口，由公开词页内部改写进入
│   ├─ p/[slugId]/page.tsx        ★★★★  SEO PDP（规格/Schema/反哺词库内链 + 跳主站交易 CTA）
│   ├─ store/[slug]/page.tsx      ★★★★  卖家店铺页（空壳店铺 noindex）
│   ├─ blog/ & wiki/              ★★★★  MOFU 导购 + TOFU 百科（BlogPosting / DefinedTerm / FAQPage）
│   ├─ sitemap.xml/route.ts       ★★★★★ 根 XML Sitemap Index（汇总 8 类子 Sitemap）
│   ├─ seo-console/page.tsx       ★★★★★ 内部观测面板（noindex + robots Disallow）
│   └─ api/seo/
│       ├─ experiments/route.ts   ★★★★★ 导出实验分桶清单（供 GSC / CausalImpact 归因分析）
│       ├─ inventory/route.ts     ★★★★★ 导出全站 URL 上下线/索引/标题盘点清单
│       └─ revalidate/route.ts    ★★★★  按需触发指定路径 ISR 缓存失效刷新
```

---

## 3. 用 curl 验证全部配置与实验效果

```bash
# 1. 验证上下线状态码矩阵（308 合并 / 404 下线 / 410 永久退场 / 200 人工 noindex / 200 达标）
curl -I http://localhost:3000/w/wholesale-qi-charger.html         # 308 -> /w/wholesale-wireless-charger.html
curl -I http://localhost:3000/w/wholesale-bluetooth-speaker.html  # 404 Not Found
curl -I http://localhost:3000/w/wholesale-micro-usb-cable.html     # 410 Gone
curl -s http://localhost:3000/w/wholesale-travel-adapter.html | grep -i robots  # noindex, follow

# 2. 验证实验分桶响应头 & HTML Meta 标记（Control vs Treatment）
curl -I http://localhost:3000/w/wholesale-wireless-charger.html   # 观察 X-SEO-Experiment / X-SEO-Render-Mode
curl -s http://localhost:3000/w/wholesale-wireless-charger.html | grep -oE '<title>[^<]*</title>|<meta name="seo-exp"[^>]*>'

# 3. 验证 Sitemap Index 与分片子 Sitemap（已下线/noindex 词自动消失）
curl -s http://localhost:3000/sitemap.xml
curl -s http://localhost:3000/w/sitemap/0.xml

# 4. 导出实验分组与全站盘点清单（方便对接 Search Console API 分析）
curl -s http://localhost:3000/api/seo/experiments
curl -s http://localhost:3000/api/seo/inventory

# 5. 按需刷新单个页面 ISR 缓存
curl -X POST http://localhost:3000/api/seo/revalidate \
  -H "Content-Type: application/json" \
  -H "x-seo-token: $SEO_REVALIDATE_TOKEN" \
  -d '{"paths":["/w/wholesale-wireless-charger.html","/sitemap.xml"]}'
```

## 4. 用 Search Console 数据回看一批页面

1. 在 `seoExperiments` 记录实验 ID、版本、上线时间、假设和 `includeSlugs`。先看 `/seo-console` 核对文案与分组。标题示例只改标题，同一实验的页面使用同一渲染方式。综合内链与 FAQ 示例衡量的是整套改动。
2. 用实际发布域名配置 `SITE_URL`。上线时保存下面的分组快照，整个实验期间固定 URL 分组和模板版本。已有实验结束后保留这份快照，后续用它和 Search Console 的历史数据对账。

   ```bash
   curl -fsS http://localhost:3000/api/seo/experiments -o assignments.json
   ```

3. 从 Search Console Search Analytics API 分别取上线前、上线后的同长度时间窗，使用相同过滤条件，`dimensions` 只传 `["page"]`。把两个 JSON 响应保存为 `before.json` 和 `after.json`。每行的数据形状如下。

   ```json
   {"rows":[{"keys":["https://seo.example.com/w/wholesale-wireless-charger.html"],"clicks":24,"impressions":600,"ctr":0.04,"position":8.2}]}
   ```

4. 运行汇总，按快照中的完整 canonical URL 关联数据。

   ```bash
   npm run seo:report -- exp_kw_title_2026 assignments.json before.json after.json
   ```

汇总输出两组的点击、展现、CTR、平均排名和缺数 URL。前后对比使用两个时间窗都出现的页面，CTR 按总点击除以总展现计算。`ctrDifferenceInChangesPoints` 是实验组 CTR 变化减去对照组变化，单位是百分点。分析时结合数据覆盖率、排名变化和样本量，示例分组只用于跑通流程。

## 5. 导购、术语和搜索结果页怎么互链

`src/data/content.ts` 的 `blogPosts` 存放解决具体购买问题的导购，`wikiTerms` 存放术语定义和问答。`relatedKeywords` 关联已上线的搜索集合，`relatedWikiSlugs` 和 `relatedBlogSlugs` 连接导购与 Wiki。可在开发环境访问下面两条链路：

| 导购 | Wiki | 搜索结果页 |
|---|---|---|
| `/blog/wireless-charger-slow-troubleshooting` | `/wiki/wireless-charging-coil-alignment` | `/w/wholesale-wireless-charger.html` |
| `/blog/usb-c-charger-wattage-sharing` | `/wiki/usb-c-charger-power-budget` | `/w/wholesale-gan-charger.html` |

导购和 Wiki 页面从同一份内容记录生成可见正文、SEO 元信息和站点地图。新增记录会进入对应频道列表和 `/blog/sitemap.xml` 或 `/wiki/sitemap.xml`。
