import {
  keywordRenderOverrides,
  seoCopyConfig,
  seoExperiments,
  seoLifecycleRules,
  seoLinkingConfig,
  seoRenderConfig,
  type LifecycleRule,
  type KeywordRenderMode,
  type LifecycleStatus,
  type PinnedLinkRule,
  type SeoExperiment,
  type SeoExperimentVariant,
} from "@/data/seo-config-db";
import { keywords } from "@/data/keywords";
import { products } from "@/data/products";
import type { Category, Keyword, Product, Store } from "@/data/types";
import { MIN_PRODUCTS_TO_INDEX, MIN_STORE_PRODUCTS_TO_INDEX } from "@/lib/site";
import { getKeywordSlug, getLegacyKeywordSlug, keywordPath } from "@/lib/keyword-url";

/**
 * 【SEO owner ★★★★★】SEO 治理与实验核心引擎
 * 把“上下线配置、文案模板、内链策略、AB 实验分桶”从页面组件中彻底抽离出来，
 * 让 Proxy、Sitemap、页面组件、以及实验导出 API 共享同一套决策结果。
 * SEO 策略执行引擎

 */

export function normalizeSeoPath(pathname: string): string {
  let clean = pathname.trim().toLowerCase();
  if (clean.length > 1 && clean.endsWith("/")) clean = clean.slice(0, -1);
  if (getKeywordSlug(clean)) return clean;

  const legacySlug = getLegacyKeywordSlug(clean);
  if (legacySlug) return keywordPath(legacySlug);
  if (!clean.startsWith("/w/") && clean.endsWith(".html")) clean = clean.slice(0, -5);
  return clean || "/";
}

export function getLifecycleRule(pathname: string): LifecycleRule | undefined {
  const normalized = normalizeSeoPath(pathname);
  return seoLifecycleRules.find((rule) => rule.path === normalized);
}

export function getPrerenderedKeywordSlugs(): string[] {
  const { ssgLimit = 50, minMonthlySearchesForSsg = 0 } = seoRenderConfig.keyword;
  const renderable = keywords.filter(({ slug }) => {
    const status = getLifecycleRule(keywordPath(slug))?.status ?? "online";
    return status === "online" || status === "noindex";
  });
  const pinned = renderable.filter(({ slug }) => keywordRenderOverrides[slug] === "SSG");
  const selected = renderable
    .filter(({ slug, monthlySearches }) =>
      !keywordRenderOverrides[slug] && monthlySearches >= minMonthlySearchesForSsg,
    )
    .sort((a, b) => b.monthlySearches - a.monthlySearches)
    .slice(0, ssgLimit);
  return [...pinned, ...selected].map(({ slug }) => slug);
}

const prerenderedKeywordSlugs = new Set(getPrerenderedKeywordSlugs());

export function getKeywordRenderMode(slug: string): KeywordRenderMode {
  if (prerenderedKeywordSlugs.has(slug)) return "SSG";
  return keywordRenderOverrides[slug] === "SSR" ? "SSR" : "ISR";
}

export type EffectiveSeoState = {
  configuredStatus: LifecycleStatus;
  effectiveIndexable: boolean;
  inSitemap: boolean;
  allowPromotionalLinks: boolean;
  httpStatus: 200 | 308 | 404 | 410;
  reason: string;
  redirectTo?: string;
};

export function evaluateKeywordSeoState(opts: {
  slug: string;
  productCount: number;
}): EffectiveSeoState {
  const path = keywordPath(opts.slug);
  const rule = getLifecycleRule(path);
  const status: LifecycleStatus = rule?.status ?? "online";

  if (status === "redirect") {
    return {
      configuredStatus: status,
      effectiveIndexable: false,
      inSitemap: false,
      allowPromotionalLinks: false,
      httpStatus: 308,
      redirectTo: rule?.redirectTo,
      reason: rule?.reason ?? "redirect_308",
    };
  }
  if (status === "offline_404") {
    return {
      configuredStatus: status,
      effectiveIndexable: false,
      inSitemap: false,
      allowPromotionalLinks: false,
      httpStatus: 404,
      reason: rule?.reason ?? "offline_404",
    };
  }
  if (status === "offline_410") {
    return {
      configuredStatus: status,
      effectiveIndexable: false,
      inSitemap: false,
      allowPromotionalLinks: false,
      httpStatus: 410,
      reason: rule?.reason ?? "offline_410",
    };
  }
  if (status === "noindex") {
    return {
      configuredStatus: status,
      effectiveIndexable: false,
      inSitemap: false,
      allowPromotionalLinks: false,
      httpStatus: 200,
      reason: rule?.reason ?? "manual_noindex",
    };
  }
  if (opts.productCount < MIN_PRODUCTS_TO_INDEX) {
    return {
      configuredStatus: status,
      effectiveIndexable: false,
      inSitemap: false,
      allowPromotionalLinks: false,
      httpStatus: 200,
      reason: `thin_supply (${opts.productCount} < ${MIN_PRODUCTS_TO_INDEX})`,
    };
  }
  return {
    configuredStatus: "online",
    effectiveIndexable: true,
    inSitemap: true,
    allowPromotionalLinks: !isTargetBlocked(path),
    httpStatus: 200,
    reason: "online_indexable",
  };
}

export function evaluateStoreSeoState(opts: {
  slug: string;
  productCount: number;
}): EffectiveSeoState {
  const path = `/store/${opts.slug}`;
  const rule = getLifecycleRule(path);
  const status: LifecycleStatus = rule?.status ?? "online";

  if (status === "redirect" || status === "offline_404" || status === "offline_410") {
    return {
      configuredStatus: status,
      effectiveIndexable: false,
      inSitemap: false,
      allowPromotionalLinks: false,
      httpStatus: status === "redirect" ? 308 : status === "offline_404" ? 404 : 410,
      redirectTo: rule?.redirectTo,
      reason: rule?.reason ?? status,
    };
  }
  if (status === "noindex") {
    return {
      configuredStatus: status,
      effectiveIndexable: false,
      inSitemap: false,
      allowPromotionalLinks: false,
      httpStatus: 200,
      reason: rule?.reason ?? "manual_noindex",
    };
  }
  if (opts.productCount < MIN_STORE_PRODUCTS_TO_INDEX) {
    return {
      configuredStatus: status,
      effectiveIndexable: false,
      inSitemap: false,
      allowPromotionalLinks: false,
      httpStatus: 200,
      reason: `thin_store (${opts.productCount} < ${MIN_STORE_PRODUCTS_TO_INDEX})`,
    };
  }
  return {
    configuredStatus: "online",
    effectiveIndexable: true,
    inSitemap: true,
    allowPromotionalLinks: true,
    httpStatus: 200,
    reason: "online_indexable",
  };
}

export function isTargetBlocked(targetPath: string): boolean {
  return seoLinkingConfig.blockedTargets.includes(normalizeSeoPath(targetPath));
}

/** 确定性 FNV-1a 哈希分桶：同一 URL 在任何构建/请求下永远落入同一实验分组，保障静态缓存与搜索引擎抓取稳定 */
function fnv1aBucket(seed: string): number {
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i += 1) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0) % 100;
}

export type ExperimentAssignment = {
  id: string;
  name: string;
  bucket: "control" | "treatment";
  startedAt: string;
  variant: SeoExperimentVariant;
};

export function assignExperiments(opts: {
  pageType: "keyword" | "product" | "category";
  slug: string;
  path: string;
  categorySlug?: string;
  eligible?: boolean;
}): {
  assignments: ExperimentAssignment[];
  mergedVariant: SeoExperimentVariant;
  headerTag: string;
  lockedByOverride: boolean;
} {
  const override = seoCopyConfig.pageOverrides[opts.path];
  if (override?.lockFromExperiments) {
    return {
      assignments: [],
      mergedVariant: {},
      headerTag: "locked_by_override",
      lockedByOverride: true,
    };
  }

  const active = seoExperiments.filter((exp) => {
    if (opts.eligible === false) return false;
    if (exp.status !== "running") return false;
    if (exp.targetPageType !== opts.pageType) return false;
    if (exp.includeSlugs && !exp.includeSlugs.includes(opts.slug)) return false;
    if (
      exp.scopeCategoryPrefix &&
      opts.categorySlug !== exp.scopeCategoryPrefix &&
      !opts.categorySlug?.startsWith(`${exp.scopeCategoryPrefix}/`)
    ) {
      return false;
    }
    return true;
  });
  if (active.length > 1) {
    throw new Error(`Overlapping SEO experiments for ${opts.path}: ${active.map(({ id }) => id).join(", ")}`);
  }

  const assignments: ExperimentAssignment[] = active.map((exp: SeoExperiment) => {
    const pinned = exp.pinnedAssignments?.[opts.slug];
    const bucket: "control" | "treatment" =
      pinned ?? (fnv1aBucket(`${exp.id}:${opts.slug}`) < exp.splitRatio ? "treatment" : "control");
    return {
      id: exp.id,
      name: exp.name,
      bucket,
      startedAt: exp.startedAt,
      variant: bucket === "treatment" ? exp.treatment : exp.control,
    };
  });

  const mergedVariant = assignments.reduce<SeoExperimentVariant>(
    (acc, item) => ({ ...acc, ...item.variant }),
    {},
  );

  const headerTag =
    assignments.length > 0
      ? assignments.map((a) => `${a.id}:${a.bucket}`).join(",")
      : "none";

  return {
    assignments,
    mergedVariant,
    headerTag,
    lockedByOverride: false,
  };
}

export function getKeywordExperiment(slug: string) {
  const keyword = keywords.find((item) => item.slug === slug);
  const productCount = products.filter((product) => product.tags.includes(slug)).length;
  return assignExperiments({
    pageType: "keyword",
    slug,
    path: keywordPath(slug),
    categorySlug: keyword?.category,
    eligible: Boolean(keyword) && evaluateKeywordSeoState({ slug, productCount }).effectiveIndexable,
  });
}

export function renderTemplate(
  template: string,
  vars: Record<string, string | number>,
): string {
  return template.replace(/\{([a-zA-Z0-9_]+)\}/g, (_, key: string) => {
    const val = vars[key];
    return val !== undefined ? String(val) : "";
  });
}

export function keywordVariables(keyword: Keyword, products: Omit<Product, "tags">[]) {
  const inStockItems = products.filter((p) => p.inStock);
  const pricePool = inStockItems.length > 0 ? inStockItems : products;
  const minPrice =
    pricePool.length > 0
      ? Math.min(...pricePool.map((p) => p.price)).toFixed(2)
      : "0.00";
  const brands = [...new Set(products.map((p) => p.brand))];

  return {
    label: keyword.label,
    labelLower: keyword.label.toLowerCase(),
    count: products.length,
    inStockCount: inStockItems.length,
    minPrice,
    intro: keyword.intro,
    topDesc: keyword.topDesc ?? keyword.intro,
    bottomDesc: keyword.bottomDesc ?? "",
    brandList: brands.length > 0 ? brands.join(", ") : "verified suppliers",
  };
}

/** 单页清空自定义正文后，后台和落地页都用这套规则计算回退内容。 */
export function keywordBodyDefaults(vars: ReturnType<typeof keywordVariables>, variant: SeoExperimentVariant) {
  const tpl = seoCopyConfig.templates.keyword;
  return {
    topDesc: renderTemplate(variant.leadIntroTemplate ?? tpl.leadIntroTemplate, vars).trim(),
    bottomDesc: renderTemplate(variant.bottomDescTemplate ?? tpl.bottomDescTemplate, vars).trim(),
  };
}

export function resolveKeywordCopy(opts: {
  keyword: Keyword;
  products: Omit<Product, "tags">[];
  mergedVariant: SeoExperimentVariant;
}) {
  const { keyword, products, mergedVariant } = opts;
  const path = keywordPath(keyword.slug);
  const override = seoCopyConfig.pageOverrides[path];
  const tpl = seoCopyConfig.templates.keyword;
  const vars = keywordVariables(keyword, products);

  const title =
    override?.customTitle ??
    renderTemplate(
      mergedVariant.titleTemplate ?? tpl.titleTemplate,
      vars,
    );

  const description =
    override?.customDescription ??
    renderTemplate(
      mergedVariant.descriptionTemplate ?? tpl.descriptionTemplate,
      vars,
    );

  const h1 =
    override?.customH1 ??
    renderTemplate(
      mergedVariant.h1Template ?? tpl.h1Template,
      vars,
    );

  const body = keywordBodyDefaults(vars, mergedVariant);

  const faqs = mergedVariant.injectKeywordFaq
    ? tpl.faqTemplates.map((faq) => ({
        question: renderTemplate(faq.questionTemplate, vars),
        answer: renderTemplate(faq.answerTemplate, vars),
      }))
    : [];

  return {
    title,
    description,
    h1,
    topDesc: override?.customTopDesc ?? body.topDesc,
    bottomDesc: override?.customBottomDesc ?? body.bottomDesc,
    editorialNote: override?.editorialNote,
    faqs,
    minPrice: vars.minPrice,
    inStockCount: vars.inStockCount,
  };
}

export function resolveCategoryCopy(opts: {
  category: Category;
  productCount: number;
}) {
  const tpl = seoCopyConfig.templates.category;
  const vars = {
    name: opts.category.name,
    description: opts.category.description,
    count: opts.productCount,
  };
  return {
    title: renderTemplate(tpl.titleTemplate, vars),
    description: renderTemplate(tpl.descriptionTemplate, vars),
    h1: renderTemplate(tpl.h1Template, vars),
  };
}

export function resolveProductCopy(opts: {
  product: Omit<Product, "tags">;
}) {
  const tpl = seoCopyConfig.templates.product;
  const vars = {
    title: opts.product.title,
    brand: opts.product.brand,
    price: opts.product.price.toFixed(2),
    rating: opts.product.rating,
    reviews: opts.product.reviews,
    ordersCount: opts.product.ordersCount.toLocaleString(),
  };
  return {
    title: renderTemplate(tpl.titleTemplate, vars),
    description: renderTemplate(tpl.descriptionTemplate, vars),
    h1: renderTemplate(tpl.h1Template, vars),
    ctaLabel: renderTemplate(tpl.ctaLabelTemplate, vars),
  };
}

export function resolveStoreCopy(opts: {
  store: Store;
  productCount: number;
}) {
  const tpl = seoCopyConfig.templates.store;
  const vars = {
    name: opts.store.name,
    tagline: opts.store.tagline,
    count: opts.productCount,
    feedback: opts.store.positiveFeedbackPct,
    followers: opts.store.followers.toLocaleString(),
  };
  return {
    title: renderTemplate(tpl.titleTemplate, vars),
    description: renderTemplate(tpl.descriptionTemplate, vars),
  };
}

export function formatKeywordAnchor(opts: {
  label: string;
  productCount: number;
  minPrice?: string;
  anchorStyle?: "exact" | "with_count" | "with_price";
}): string {
  const style = opts.anchorStyle ?? seoLinkingConfig.defaultAnchorStyle;
  if (style === "with_count") {
    return `${opts.label} (${opts.productCount})`;
  }
  if (style === "with_price" && opts.minPrice) {
    return `${opts.label} from $${opts.minPrice}`;
  }
  return opts.label;
}

export function getPinnedLinksForSource(sourcePath: string): PinnedLinkRule[] {
  const normalized = normalizeSeoPath(sourcePath);
  return seoLinkingConfig.pinnedLinks.filter(
    (rule) =>
      rule.sourcePath === normalized && !isTargetBlocked(rule.targetPath),
  );
}

export function inferRoutePolicy(pathname: string) {
  const p = normalizeSeoPath(pathname);
  if (p === "/") return { routeKey: "home" as const, config: seoRenderConfig.home };
  if (p.startsWith("/c/")) return { routeKey: "category" as const, config: seoRenderConfig.category };
  if (getKeywordSlug(p)) return { routeKey: "keyword" as const, config: seoRenderConfig.keyword };
  if (p.startsWith("/p/")) return { routeKey: "product" as const, config: seoRenderConfig.product };
  if (p.startsWith("/store/")) return { routeKey: "store" as const, config: seoRenderConfig.store };
  if (p.startsWith("/blog")) return { routeKey: "blog" as const, config: seoRenderConfig.blog };
  if (p.startsWith("/wiki")) return { routeKey: "wiki" as const, config: seoRenderConfig.wiki };
  if (p.startsWith("/directory")) return { routeKey: "directory" as const, config: seoRenderConfig.directory };
  return null;
}
