import saved from "./seo-settings.json";
import { keywordPath } from "../lib/keyword-url";

/**
 * 【SEO owner ★★★★★】模拟 SEO 运营配置中心（Config DB）
 *
 * 在真实的独立 SEO 服务中，SEO 工程师不需要每次改业务页面代码，而是通过配置库控制 5 大核心能力：
 *  1. seoRenderConfig     —— 页面渲染与缓存策略配置（SSG 覆盖门槛、CDN s-maxage、按需刷新）
 *  2. seoLifecycleRules   —— 页面上下线配置（online / noindex / redirect 308 / offline_404 / offline_410）
 *  3. seoCopyConfig       —— 组页文案模板 & 单页人工覆写库（从模拟库读取，零硬编码）
 *  4. seoLinkingConfig    —— 全站内链图谱配置（各页面类型内链配额、锚文本策略、手动强插、黑名单屏蔽）
 *  5. seoExperiments      —— 确定性页面分组实验配置（Control vs Treatment 模板/内链/FAQ 变体与打标）
 */

export type LifecycleStatus =
  | "online"
  | "noindex"
  | "redirect"
  | "offline_404"
  | "offline_410";

export type LifecycleRule = {
  path: string;
  status: LifecycleStatus;
  redirectTo?: string;
  reason: string;
  updatedAt: string;
  operator: string;
};

export type RouteRenderConfig = {
  mode: "SSG+ISR" | "TopN-SSG+OnDemand-ISR" | "Static+ISR";
  revalidateSeconds: number;
  dynamicParams: boolean;
  cdnCacheControl: string;
  ssgLimit?: number;
  minMonthlySearchesForSsg?: number;
  note: string;
};

export type KeywordRenderMode = "SSG" | "ISR" | "SSR";

export type PinnedLinkRule = {
  sourcePath: string;
  targetPath: string;
  anchorText: string;
  slot: "editorial_callout" | "related_boost";
};

export type SeoExperimentVariant = {
  titleTemplate?: string;
  descriptionTemplate?: string;
  h1Template?: string;
  leadIntroTemplate?: string;
  bottomDescTemplate?: string;
  maxRelatedKeywords?: number;
  anchorStyle?: "exact" | "with_count" | "with_price";
  injectKeywordFaq?: boolean;
};

export type SeoExperiment = {
  id: string;
  version: number;
  name: string;
  hypothesis: string;
  status: "running" | "paused" | "concluded";
  targetPageType: "keyword" | "product" | "category";
  /** 可选类目范围限定，不填表示全站该类型页面参与 */
  scopeCategoryPrefix?: string;
  includeSlugs?: readonly string[];
  /** 0-100 的百分比，确定性分桶进入 treatment 组的比例 */
  splitRatio: number;
  startedAt: string;
  /** 人工强制分组（方便匹配对实验或固定验收特定 URL） */
  pinnedAssignments?: Record<string, "control" | "treatment">;
  control: SeoExperimentVariant;
  treatment: SeoExperimentVariant;
};

/** ---------------------------------------------------------------------------
 * 1. 渲染方式与缓存策略配置表
 * 注意 Next.js 编译约束：page.tsx 顶部的 `export const revalidate = 3600` 与 `dynamicParams`
 * 必须是静态字面量，而 `generateStaticParams` 预生成数量/门槛以及 CDN Cache-Control 头完全可由本配置驱动。
 * --------------------------------------------------------------------------- */
const initialSeoRenderConfig: Record<
  "home" | "category" | "keyword" | "product" | "store" | "blog" | "wiki" | "directory",
  RouteRenderConfig
> = {
  home: {
    mode: "Static+ISR",
    revalidateSeconds: 3600,
    dynamicParams: false,
    cdnCacheControl: "public, s-maxage=3600, stale-while-revalidate=86400",
    note: "SEO 权重调度首页：全静态 + 每小时 ISR 刷新",
  },
  category: {
    mode: "SSG+ISR",
    revalidateSeconds: 3600,
    dynamicParams: false,
    cdnCacheControl: "public, s-maxage=3600, stale-while-revalidate=86400",
    note: "有限类目树全量预生成；未定义类目路由层直接 404，不击穿源站查询",
  },
  keyword: {
    mode: "TopN-SSG+OnDemand-ISR",
    revalidateSeconds: 3600,
    dynamicParams: true,
    ssgLimit: 50,
    minMonthlySearchesForSsg: 50000,
    cdnCacheControl: "public, s-maxage=3600, stale-while-revalidate=86400",
    note: "只对月搜索量 >= 50,000 且 Top 50 的在线词做构建期 SSG；长尾词按需首次爬取 ISR 缓存",
  },
  product: {
    mode: "TopN-SSG+OnDemand-ISR",
    revalidateSeconds: 3600,
    dynamicParams: true,
    ssgLimit: 100,
    cdnCacheControl: "public, s-maxage=3600, stale-while-revalidate=86400",
    note: "SEO PDP 预生成头部热销品，其余长尾商品按需 ISR 缓存",
  },
  store: {
    mode: "TopN-SSG+OnDemand-ISR",
    revalidateSeconds: 3600,
    dynamicParams: true,
    cdnCacheControl: "public, s-maxage=3600, stale-while-revalidate=86400",
    note: "卖家店铺页按需 ISR 缓存，不达标店铺自动输出 noindex",
  },
  blog: {
    mode: "SSG+ISR",
    revalidateSeconds: 86400,
    dynamicParams: false,
    cdnCacheControl: "public, s-maxage=86400, stale-while-revalidate=604800",
    note: "评测导购内容变更低频，长周期缓存",
  },
  wiki: {
    mode: "SSG+ISR",
    revalidateSeconds: 86400,
    dynamicParams: false,
    cdnCacheControl: "public, s-maxage=86400, stale-while-revalidate=604800",
    note: "百科词条长青内容，长周期缓存",
  },
  directory: {
    mode: "SSG+ISR",
    revalidateSeconds: 3600,
    dynamicParams: false,
    cdnCacheControl: "public, s-maxage=3600, stale-while-revalidate=86400",
    note: "A-Z 词库字母索引页：只负责把所有在线达标词喂给爬虫",
  },
};

// SSG 在构建生成，ISR 在首次访问生成，SSR 每次请求重新渲染。
// 其余词使用上面的关键词搜索量门槛和 Top N 规则。
const initialKeywordRenderOverrides: Readonly<Record<string, KeywordRenderMode>> = {
  "gan-charger": "ISR",
  "desk-lamp": "SSR",
  "laptop-stand": "SSR",
};

/** ---------------------------------------------------------------------------
 * 2. 页面上下线治理表（SEO Lifecycle DB）
 * 任何 URL 只要在此表变更状态，会同步联动：
 *   Proxy HTTP 状态码 (308/410) + 页面 Meta (noindex/404) + XML Sitemap 剔除 + 内链图谱摘除
 * --------------------------------------------------------------------------- */
const initialSeoLifecycleRules: LifecycleRule[] = [
  {
    path: keywordPath("travel-adapter"),
    status: "noindex",
    reason: "供给虽已满 3 个品，但文案处于灰测质检期，运营手动置为 noindex 暂不放进索引",
    updatedAt: "2026-12-06T09:00:00.000Z",
    operator: "seo-ops-alice",
  },
  {
    path: keywordPath("qi-charger"),
    status: "redirect",
    redirectTo: keywordPath("wireless-charger"),
    reason: "搜索意图重叠，308 永久合并到 Wireless Charger",
    updatedAt: "2026-12-01T08:00:00.000Z",
    operator: "seo-ops-bob",
  },
  {
    path: keywordPath("bluetooth-speaker"),
    status: "offline_404",
    reason: "类目临时下架整顿，下线并返回 404",
    updatedAt: "2026-11-25T08:00:00.000Z",
    operator: "seo-ops-alice",
  },
  {
    path: keywordPath("micro-usb-cable"),
    status: "offline_410",
    reason: "淘汰接口永久下线，返回 410 Gone",
    updatedAt: "2026-11-10T08:00:00.000Z",
    operator: "seo-ops-bob",
  },
  {
    path: "/store/novagadget-outlet",
    status: "noindex",
    reason: "新入驻测试店铺暂不放开收录",
    updatedAt: "2026-11-12T08:00:00.000Z",
    operator: "seo-ops-alice",
  },
];

/** ---------------------------------------------------------------------------
 * 3. 组页文案配置表（Copy Templates & Page Overrides DB）
 * 优先级：单页人工覆写 (pageOverrides) > 命中实验变体 (seoExperiments) > 默认模板 (templates)
 * --------------------------------------------------------------------------- */
const initialSeoCopyConfig = {
  templates: {
    home: {
      title: "{siteName} – Programmatic Category, Wholesale & Product SEO Hub",
      description:
        "Crawlable hub of L1/L2 categories, curated keyword collections, verified storefronts, buying guides and hardware wiki.",
      h1: "{siteName}: Curated Catalog & Topic Hub",
      leadIntro:
        "Static crawler-first landing architecture mapping verified buyer search demand to factory-direct product clusters.",
    },
    category: {
      titleTemplate: "{name} – Direct Factory Catalog & Guides",
      descriptionTemplate:
        "{description} Compare {count} verified listings, sub-collections and buying guides.",
      h1Template: "{name}",
    },
    keyword: {
      titleTemplate: "{label} – Buy Online from ${minPrice}",
      descriptionTemplate:
        "Compare {count} {labelLower} products ({inStockCount} in stock) starting at ${minPrice}. {intro}",
      h1Template: "{label}",
      // 继续使用已有顶部字段，兼容已保存的模板和实验。
      leadIntroTemplate: "{topDesc}",
      bottomDescTemplate: "{bottomDesc}",
      faqTemplates: [
        {
          questionTemplate: "What is the lowest price for {labelLower} right now?",
          answerTemplate:
            "Verified listings for {labelLower} currently start at ${minPrice} across {inStockCount} in-stock options (total {count} catalog items).",
        },
        {
          questionTemplate: "Which brands offer {labelLower} in this catalog?",
          answerTemplate:
            "Featured suppliers include {brandList}, all linked to canonical product specification pages and verified stores.",
        },
      ],
    },
    product: {
      titleTemplate: "{title} – ${price} Specs & Reviews",
      descriptionTemplate:
        "{title} by {brand} at ${price}. Rated {rating}/5 ({reviews} reviews, {ordersCount}+ orders). Full specs and compatible collections.",
      h1Template: "{title}",
      ctaLabelTemplate: "View Live Offer & Checkout on Main Store (${price})",
    },
    store: {
      titleTemplate: "{name} – Verified Seller Catalog ({count} Products)",
      descriptionTemplate:
        "{tagline} {feedback}% positive feedback across {followers} followers.",
    },
  },

  /** 单页人工精选文案覆写（模拟 CMS 运营手动改核心词页面文案） */
  pageOverrides: {
    [keywordPath("magsafe")]: {
      customH1: "MagSafe Compatible Chargers, Mounts & Wallets",
      editorialNote:
        "Editor Pick: Focus on N52 ring strength and Qi2 15W certification when comparing magnetic accessories.",
      lockFromExperiments: true,
    },
    [keywordPath("wireless-charger")]: {
      editorialNote:
        "Pro Tip: Active Peltier cooling chargers maintain 15W peak output longer than flat pads.",
      lockFromExperiments: false,
    },
  } as Record<
    string,
    {
      customTitle?: string;
      customDescription?: string;
      customH1?: string;
      customTopDesc?: string;
      customBottomDesc?: string;
      editorialNote?: string;
      lockFromExperiments?: boolean;
    }
  >,
};

/** ---------------------------------------------------------------------------
 * 4. 全站内链配置表（Internal Linking Config DB）
 * --------------------------------------------------------------------------- */
const initialSeoLinkingConfig = {
  quotas: {
    homeMaxKeywords: 12,
    homeMaxProducts: 8,
    categoryMaxKeywords: 10,
    keywordMaxRelated: 4,
    productMaxFoundInKeywords: 5,
    productMaxSimilarProducts: 4,
  },
  keywordRelatedStrategy: "cooccurrence_then_category" as
    | "cooccurrence_then_category"
    | "same_category_only",
  defaultAnchorStyle: "exact" as "exact" | "with_count" | "with_price",

  /** 人工强插内链：把高权重页面的流量精准导给重点培育词/文章（前提：目标必须在线且可索引） */
  pinnedLinks: [
    {
      sourcePath: keywordPath("wireless-charger"),
      targetPath: keywordPath("gan-charger"),
      anchorText: "Pair with 65W–100W GaN Fast Chargers",
      slot: "related_boost",
    },
    {
      sourcePath: keywordPath("fast-charger"),
      targetPath: "/blog/best-65w-100w-gan-chargers-buying-guide",
      anchorText: "Read 2026 GaN Charger Buying Guide",
      slot: "editorial_callout",
    },
    {
      sourcePath: keywordPath("laptop-stand"),
      targetPath: keywordPath("desk-lamp"),
      anchorText: "Complete Setup: Eye-Care LED Desk Lamps",
      slot: "related_boost",
    },
  ] as PinnedLinkRule[],

  /** 全局屏蔽目标：即使重合度高，也不给黑名单页面分配促销内链 */
  blockedTargets: [keywordPath("water-bottle")],
};

/** ---------------------------------------------------------------------------
 * 5. SEO 页面实验配置表（Split-Testing Registry）
 * 每个词根据 slug 确定性哈希分到 control / treatment，并在 HTML Meta + 响应头打标，方便 GSC/日志对账。
 * --------------------------------------------------------------------------- */
const initialSeoExperiments: SeoExperiment[] = [
  {
    id: "exp_kw_title_2026",
    version: 1,
    name: "Keyword Title Year/Stock CTR Test",
    hypothesis:
      "Adding '2026' and live in-stock count to keyword page titles lifts organic SERP CTR without hurting rank.",
    status: "running",
    targetPageType: "keyword",
    includeSlugs: ["wireless-charger", "fast-charger", "usb-c-cable"],
    splitRatio: 50,
    startedAt: "2026-12-01T00:00:00.000Z",
    pinnedAssignments: {
      "wireless-charger": "treatment",
      "fast-charger": "control",
    },
    control: {
      titleTemplate: "{label} – Buy Online from ${minPrice}",
    },
    treatment: {
      titleTemplate: "Best {label} 2026 – {inStockCount} In Stock from ${minPrice}",
    },
  },
  {
    id: "exp_kw_links_faq",
    version: 1,
    name: "Keyword Internal Link Density + Programmatic FAQ Test",
    hypothesis:
      "Expanding related keyword links (3 -> 6), showing price-anchored text, and injecting templated FAQPage schema increases crawl depth and long-tail impressions.",
    status: "running",
    targetPageType: "keyword",
    includeSlugs: ["laptop-stand", "desk-lamp"],
    splitRatio: 50,
    startedAt: "2026-12-03T00:00:00.000Z",
    pinnedAssignments: {
      "laptop-stand": "control",
      "desk-lamp": "treatment",
    },
    control: {
      maxRelatedKeywords: 3,
      anchorStyle: "exact",
      injectKeywordFaq: false,
    },
    treatment: {
      maxRelatedKeywords: 6,
      anchorStyle: "with_price",
      injectKeywordFaq: true,
    },
  },
];

// 后台只把有变更的配置分区写入 JSON。移除某个分区后恢复上面的示例配置。
const { ssgLimit = 50, minMonthlySearchesForSsg = 0 } = initialSeoRenderConfig.keyword;
const { faqTemplates, ...templates } = initialSeoCopyConfig.templates.keyword;
export const defaults = {
  render: { ssgLimit, minMonthlySearchesForSsg, minProducts: 3 },
  modes: initialKeywordRenderOverrides,
  rules: initialSeoLifecycleRules.filter(rule => rule.path.startsWith("/w/")),
  templates,
  pages: initialSeoCopyConfig.pageOverrides,
  links: initialSeoLinkingConfig,
  experiments: initialSeoExperiments,
};
export type Settings = typeof defaults;
// 旧版本的 templates 只有四个字段，逐字段合并才能保留新加的底部模板。
const overrides = saved as Partial<Settings>;
export const settings: Settings = {
  ...defaults,
  ...overrides,
  templates: { ...templates, ...overrides.templates },
};

export const keywordRenderOverrides = settings.modes;
export const seoLifecycleRules = [
  ...initialSeoLifecycleRules.filter(rule => !rule.path.startsWith("/w/")),
  ...settings.rules,
];
export const seoCopyConfig = {
  templates: { ...initialSeoCopyConfig.templates, keyword: { ...settings.templates, faqTemplates } },
  pageOverrides: settings.pages,
};
export const seoLinkingConfig = settings.links;
export const seoExperiments = settings.experiments;
export const seoRenderConfig = {
  ...initialSeoRenderConfig,
  keyword: {
    ...initialSeoRenderConfig.keyword,
    ssgLimit: settings.render.ssgLimit,
    minMonthlySearchesForSsg: settings.render.minMonthlySearchesForSsg,
    note: `月搜索量 ≥ ${settings.render.minMonthlySearchesForSsg}，按搜索量选前 ${settings.render.ssgLimit} 个词预生成，单词指定策略优先`,
  },
};
