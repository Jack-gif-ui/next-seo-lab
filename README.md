# SEO Lab：独立 SEO 页面服务（Next.js 16 实战场）

技术栈：Next.js 16（App Router）+ React 19 + TypeScript。
本仓库模拟独立 SEO 页面服务，主要练习速卖通式的关键词搜索结果落地页 `/w/wholesale-关键词.html`。爬虫和访客访问同一 URL 时获得同一版本的落地页，交易链接跳到由 `MAIN_SITE_URL` 指定的主站。

## 0. 快速启动

```bash
npm install
npm run dev
```

一条命令会同时启动 [SEO 网站](http://localhost:3000) 和 [本机配置后台](http://localhost:3001)。按 Ctrl+C 同时停止。原来的 [SEO 观测台](http://localhost:3000/seo-console) 继续只读。

| 命令 | 用途 |
| --- | --- |
| `npm run dev` | 启动网站与配置后台，开发模式下保存后刷新落地页验收 |
| `PORT=3100 ADMIN_PORT=3101 npm run dev` | 更换两个端口，端口冲突时会明确报错 |
| `npm run dev:site` | 只启动 Next.js 网站 |
| `npm run admin` | 单独运行配置后台 |
| `npm run test:admin` | 检查配置校验及数据读取，不会改动你的配置 |
| `npm run start:site` | 只运行已构建的网站 |

### 第一次操作

1. 进入「关键词页面」，搜索 Wireless Charger。点击「编辑」，修改标题并保存。右侧的外链图标会打开对应的公开 URL。刷新页面后检查浏览器标签标题。
2. 将发布状态改为「禁止索引」。检查网页的 robots 标签，并在站点地图中确认移除。状态选「正常上线」后还要满足商品数门槛。
3. 在「变更记录」恢复到操作前。每条记录保存所有分区在该次变更前的快照，恢复也会记一条记录。
4. 「渲染策略」配置预生成数量、搜索量、最低商品数。「文案模板」提供词库预览。「内链配置」可改推荐数量、锚文本、指定链接与屏蔽列表。「SEO 实验」支持新建、分组、暂停及导出 assignments.json。
5. 这份后台管理现有 /w/ 词库。新增词和商品仍在 src/data/keywords.ts 和 products.ts 维护。站点原有的店铺、博客和百科页面继续使用原配置。

### 数据如何生效

- `scripts/run.mjs` 启动两个服务。开发双端口模式用 Webpack，避免切换 SSR 入口后部分开发页面保留旧配置。后台界面代码在 `admin/`，修改后台界面代码后重新启动。编辑配置本身无需手动重启开发服务。
- `admin/server.mjs` 只监听本机 127.0.0.1，写入校验请求来源和配置版本。后台没有账号权限系统，勿将端口代理到公网。配置接口仅在后台端口提供。
- `admin/model.ts` 校验配置，并复用网站盘点函数和 SEO 引擎。后台显示的可索引状态由本地规则计算，不能代表 Google 已收录。
- `src/data/seo-config-db.ts` 保存默认值。`src/data/seo-settings.json` 保存后台修改过的配置分区，同一分区优先使用 JSON。保留该文件即可保留配置。历史快照在本地 `.data/admin/history.json`，保留 30 条，不提交到 Git。
- `npm start` 也会启动后台。生产站点使用构建时的配置，保存本地配置后需要重新构建并启动才能发布。构建前先核对 JSON 变更。后台没有接入远程数据库或 CDN。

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

三种方式可以用 `wireless-charger`、`gan-charger`、`desk-lamp` 验收。SSR 请求由 src/proxy.ts 内部改写，浏览器 URL 与 canonical 都保留 `/w/wholesale-desk-lamp.html`。已生成词页的 ISR 间隔由路由文件里的 `revalidate = 3600` 声明。观察真实缓存行为时请查看 `Cache-Control` 和 `X-Nextjs-Cache`。

公开地址、内链、sitemap 和实验快照共用 `keywordPath(slug)`。例如 slug `wireless-charger` 对应 `/w/wholesale-wireless-charger.html`。旧入口 `/s/wireless-charger` 会永久跳转到这个地址。

模拟库目前是随代码部署的 TS 与 JSON 文件。编辑后开发环境自动刷新，生产环境重新构建并部署。`/api/seo/revalidate` 可以让已部署版本重新生成指定的缓存页面，需要显式设置 `SEO_REVALIDATE_TOKEN`。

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

## 6. 在商品列表上下配置正文

进入配置后台的「关键词页面」，找到 Travel Adapter 并点「编辑」。在「商品列表文案」中可以直接编辑 Top Desc 和 Bottom Desc，各自最多 2,000 个字符，支持纯文本换行。输入框会带出自动生成的内容。只改顶部时，底部仍随模板变化。清空某一段或点它的「恢复自动生成」，再保存，即可取消该段的单页覆盖。

| 需求 | 实现位置 |
| --- | --- |
| 每个词有独立的默认文案 | `src/data/types.ts` 声明可选字段，`src/data/keywords.ts` 存储 `topDesc` 和 `bottomDesc`。旧词缺字段时顶部沿用 `intro`，底部不显示 |
| 批量修改生成规则 | 「文案模板」的顶部沿用 `leadIntroTemplate`，底部使用 `bottomDescTemplate`。默认分别为 `{topDesc}` 和 `{bottomDesc}`，可用 `{label}`、`{count}` 等变量组合。右侧预览仅展示默认模板 |
| 只改一个 URL | `admin/pages.tsx` 收集 `customTopDesc` 和 `customBottomDesc`，`admin/model.ts` 校验，`admin/server.mjs` 写入 `src/data/seo-settings.json` 的 pages 分区。单页文案按原文显示 |
| 做一次文案实验 | 「SEO 实验」为 A、B 两组分别设置模板。每一段都按单页自定义、命中的实验模板、全局模板的顺序取第一个可用值 |
| 验收 HTML | `src/seo/engine.ts` 计算文案，`src/seo/keyword-page.tsx` 输出正文。查看 /w/ 的页面源代码，定位 `data-seo="top-desc"`、商品列表和 `data-seo="bottom-desc"`，确认顺序。Meta Description 使用独立字段 |
| 批量核对 | CSV 含 Top Desc、Bottom Desc 两列。/api/seo/inventory 的关键词记录增加 renderedTopDesc、renderedBottomDesc，跳转和下线页这两项为 null |

例如要测试在底部加一句产品数量，可以仅给实验组设置 `Compare {count} options. {bottomDesc}`，保留对照组默认值。先确认实验页面没有锁定实验或单独覆盖底部文案。
