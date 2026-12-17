import { setTimeout as delay } from "node:timers/promises";
import { categories } from "./categories";
import { blogPosts, wikiTerms } from "./content";
import { keywords } from "./keywords";
import { products } from "./products";
import {
  seoExperiments,
  seoLifecycleRules,
  seoLinkingConfig,
} from "./seo-config-db";
import { stores } from "./stores";
import type { Category, Keyword, Product, Store } from "./types";
import { productPath, SITE_NAME, SITE_URL } from "@/lib/site";
import { getKeywordSlug, keywordPath } from "@/lib/keyword-url";
import {
  evaluateKeywordSeoState,
  evaluateStoreSeoState,
  getKeywordExperiment,
  getKeywordRenderMode,
  getPinnedLinksForSource,
  isTargetBlocked,
  resolveKeywordCopy,
  type EffectiveSeoState,
} from "@/seo/engine";

export type CatalogProduct = Omit<Product, "tags">;
export type KeywordSummary = Keyword & {
  productCount: number;
  inStockCount: number;
  minPrice: string;
  seoState: EffectiveSeoState;
};
export type StoreSummary = Store & {
  productCount: number;
  seoState: EffectiveSeoState;
};



//★ 数据查询及商品召回逻辑
const queryLatencyMs = Number(process.env.CATALOG_LATENCY_MS ?? 200);
if (
  !Number.isInteger(queryLatencyMs) ||
  queryLatencyMs < 0 ||
  queryLatencyMs > 2_147_483_647
) {
  throw new Error(
    "CATALOG_LATENCY_MS must be an integer between 0 and 2147483647",
  );
}

function findCategory(slug: string): Category | undefined {
  return categories.find((category) => category.slug === slug);
}

function getRequiredCategory(slug: string): Category {
  const category = findCategory(slug);
  if (!category) {
    throw new Error(`Catalog entry references unknown category: ${slug}`);
  }
  return category;
}

function findStore(slug: string): Store | undefined {
  return stores.find((store) => store.slug === slug);
}

function getRequiredStore(slug: string): Store {
  const store = findStore(slug);
  if (!store) {
    throw new Error(`Product references unknown store: ${slug}`);
  }
  return store;
}

function findKeyword(slug: string): Keyword | undefined {
  return keywords.find((keyword) => keyword.slug === slug);
}

function productsForKeyword(slug: string): Product[] {
  return products.filter((product) => product.tags.includes(slug));
}

function productsForStore(slug: string): Product[] {
  return products.filter((product) => product.storeSlug === slug);
}

function minPriceOf(items: Product[]): string {
  const inStock = items.filter((p) => p.inStock);
  const pool = inStock.length > 0 ? inStock : items;
  if (pool.length === 0) return "0.00";
  return Math.min(...pool.map((p) => p.price)).toFixed(2);
}

function withKeywordSummary(keyword: Keyword): KeywordSummary {
  const matched = productsForKeyword(keyword.slug);
  return {
    ...keyword,
    productCount: matched.length,
    inStockCount: matched.filter((p) => p.inStock).length,
    minPrice: minPriceOf(matched),
    seoState: evaluateKeywordSeoState({
      slug: keyword.slug,
      productCount: matched.length,
    }),
  };
}

function withStoreSummary(store: Store): StoreSummary {
  const count = productsForStore(store.slug).length;
  return {
    ...store,
    productCount: count,
    seoState: evaluateStoreSeoState({ slug: store.slug, productCount: count }),
  };
}

function toCatalogProduct({ tags, ...product }: Product): CatalogProduct {
  return product;
}

function rootSlugOf(categorySlug: string): string {
  return categorySlug.split("/")[0] ?? categorySlug;
}

/** 验证人工强插内链的目标是否合法且可上线暴露 */
function isPromotableTargetPath(targetPath: string): boolean {
  if (isTargetBlocked(targetPath)) return false;
  const keywordSlug = getKeywordSlug(targetPath);
  if (keywordSlug) {
    const kw = findKeyword(keywordSlug);
    if (!kw) return false;
    return withKeywordSummary(kw).seoState.allowPromotionalLinks;
  }
  if (targetPath.startsWith("/blog/")) {
    const slug = targetPath.slice(6);
    return blogPosts.some((p) => p.slug === slug);
  }
  if (targetPath.startsWith("/wiki/")) {
    const slug = targetPath.slice(6);
    return wikiTerms.some((t) => t.slug === slug);
  }
  if (targetPath.startsWith("/c/")) {
    const slug = targetPath.slice(3);
    return categories.some((c) => c.slug === slug);
  }
  return true;
}

export async function readCatalogIndex() {
  await delay(queryLatencyMs);
  return {
    categories,
    rootCategories: categories.filter((c) => !c.parentSlug),
    subCategories: categories.filter((c) => Boolean(c.parentSlug)),
    keywords: keywords.map(withKeywordSummary),
    stores: stores.map(withStoreSummary),
    products: products.map(toCatalogProduct),
    blogPosts,
    wikiTerms,
  };
}

export async function readCategoryPage(slug: string) {
  await delay(queryLatencyMs);
  const category = findCategory(slug);
  if (!category) return null;

  const isRoot = !category.parentSlug;
  const parentCategory = category.parentSlug
    ? getRequiredCategory(category.parentSlug)
    : null;
  const subcategories = isRoot
    ? categories.filter((c) => c.parentSlug === category.slug)
    : [];
  const siblings = category.parentSlug
    ? categories.filter(
        (c) => c.parentSlug === category.parentSlug && c.slug !== category.slug,
      )
    : [];

  const categoryProducts = products
    .filter((p) => (isRoot ? p.rootCategory === slug : p.category === slug))
    .map(toCatalogProduct);

  const categoryKeywords = keywords
    .filter((kw) =>
      isRoot ? rootSlugOf(kw.category) === slug : kw.category === slug,
    )
    .map(withKeywordSummary);

  const relatedBlogs = blogPosts.filter((post) =>
    isRoot ? rootSlugOf(post.category) === slug : post.category === slug,
  );

  return {
    category,
    parentCategory,
    subcategories,
    siblings,
    products: categoryProducts,
    keywords: categoryKeywords,
    relatedBlogs,
  };
}

//搜索结果页面组装数据服务
export async function readKeywordPage(slug: string) {
  await delay(queryLatencyMs);
  const keyword = findKeyword(slug);
  if (!keyword) return null;

  const summary = withKeywordSummary(keyword);
  if (summary.seoState.httpStatus === 404 || summary.seoState.httpStatus === 410) {
    return null;
  }

  const matchingProducts = productsForKeyword(slug);
  const category = getRequiredCategory(keyword.category);
  // 继续查询内链、关联文章、百科等
  const parentCategory = category.parentSlug
    ? getRequiredCategory(category.parentSlug)
    : null;

  const overlapRelated = keywords
    .filter((candidate) => candidate.slug !== slug)
    .filter((candidate) =>
      seoLinkingConfig.keywordRelatedStrategy !== "same_category_only" ||
      candidate.category === keyword.category,
    )
    .map((candidate) => ({
      keyword: candidate,
      overlap: matchingProducts.filter((product) =>
        product.tags.includes(candidate.slug),
      ).length,
    }))
    .filter(({ overlap }) =>
      overlap > 0 || seoLinkingConfig.keywordRelatedStrategy === "same_category_only",
    )
    .sort((a, b) => b.overlap - a.overlap || b.keyword.monthlySearches - a.keyword.monthlySearches)
    .map(({ keyword: candidate }) => withKeywordSummary(candidate));

  const overlapSlugs = new Set(overlapRelated.map((k) => k.slug));
  const fallbackRelated =
    seoLinkingConfig.keywordRelatedStrategy === "cooccurrence_then_category"
      ? keywords
          .filter(
            (candidate) =>
              candidate.slug !== slug &&
              !overlapSlugs.has(candidate.slug) &&
              rootSlugOf(candidate.category) === rootSlugOf(keyword.category),
          )
          .sort((a, b) => b.monthlySearches - a.monthlySearches)
          .map(withKeywordSummary)
      : [];

  const allRelatedCandidates = [...overlapRelated, ...fallbackRelated].filter(
    (item) => item.seoState.allowPromotionalLinks,
  );

  const path = keywordPath(slug);
  const pinnedLinks = getPinnedLinksForSource(path).filter((rule) =>
    rule.targetPath !== path && isPromotableTargetPath(rule.targetPath),
  );

  const relatedBlogs = blogPosts.filter((post) =>
    post.relatedKeywords.includes(slug) && !isTargetBlocked(`/blog/${post.slug}`),
  );
  const relatedWiki = wikiTerms.filter((term) =>
    term.relatedKeywords.includes(slug) && !isTargetBlocked(`/wiki/${term.slug}`),
  );

  return {
    keyword: summary,
    category,
    parentCategory,
    products: matchingProducts.map(toCatalogProduct),
    related: allRelatedCandidates,
    pinnedLinks,
    relatedBlogs,
    relatedWiki,
  };
}

export async function readProductPage(slugId: string) {
  await delay(queryLatencyMs);
  const match = /^(\d+)(?:-|$)/.exec(slugId);
  if (!match) return null;
  const id = match[1];

  const product = products.find((item) => item.id === id);
  if (!product) return null;

  const category = getRequiredCategory(product.category);
  const parentCategory = category.parentSlug
    ? getRequiredCategory(category.parentSlug)
    : null;
  const store = withStoreSummary(getRequiredStore(product.storeSlug));

  const matchedKeywords = product.tags
    .map(findKeyword)
    .filter((kw): kw is Keyword => kw !== undefined)
    .map(withKeywordSummary)
    .filter((kw) => kw.seoState.allowPromotionalLinks)
    .slice(0, seoLinkingConfig.quotas.productMaxFoundInKeywords);

  const relatedBlogs = blogPosts.filter((post) =>
    post.recommendedProductIds.includes(product.id),
  );
  const relatedWiki = wikiTerms.filter((term) =>
    term.relatedProductIds.includes(product.id),
  );

  const similarProducts = products
    .filter((p) => p.category === product.category && p.id !== product.id)
    .slice(0, seoLinkingConfig.quotas.productMaxSimilarProducts)
    .map(toCatalogProduct);

  return {
    product: toCatalogProduct(product),
    category,
    parentCategory,
    store,
    keywords: matchedKeywords,
    relatedBlogs,
    relatedWiki,
    similarProducts,
  };
}

export async function readStorePage(slug: string) {
  await delay(queryLatencyMs);
  const store = findStore(slug);
  if (!store) return null;

  const summary = withStoreSummary(store);
  if (summary.seoState.httpStatus === 404 || summary.seoState.httpStatus === 410) {
    return null;
  }

  const storeProducts = productsForStore(slug).map(toCatalogProduct);
  const storeCategorySlugs = [...new Set(storeProducts.map((p) => p.category))];
  const storeCategories = storeCategorySlugs.map(getRequiredCategory);

  return {
    store: summary,
    products: storeProducts,
    categories: storeCategories,
  };
}

export async function readBlogIndex() {
  await delay(queryLatencyMs);
  return {
    posts: blogPosts.map((post) => ({
      ...post,
      categoryObj: getRequiredCategory(post.category),
    })),
  };
}

export async function readBlogPost(slug: string) {
  await delay(queryLatencyMs);
  const post = blogPosts.find((p) => p.slug === slug);
  if (!post) return null;

  const category = getRequiredCategory(post.category);
  const parentCategory = category.parentSlug
    ? getRequiredCategory(category.parentSlug)
    : null;

  const recommendedProducts = post.recommendedProductIds
    .map((id) => products.find((p) => p.id === id))
    .filter((p): p is Product => p !== undefined)
    .map(toCatalogProduct);

  const relatedKeywords = post.relatedKeywords
    .map(findKeyword)
    .filter((kw): kw is Keyword => kw !== undefined)
    .map(withKeywordSummary)
    .filter((kw) => kw.seoState.allowPromotionalLinks);

  const relatedWiki = wikiTerms.filter((term) =>
    post.relatedWikiSlugs.includes(term.slug),
  );

  return {
    post,
    category,
    parentCategory,
    recommendedProducts,
    relatedKeywords,
    relatedWiki,
  };
}

export async function readWikiIndex() {
  await delay(queryLatencyMs);
  return {
    terms: wikiTerms.map((term) => ({
      ...term,
      categoryObj: getRequiredCategory(term.category),
    })),
  };
}

export async function readWikiTerm(slug: string) {
  await delay(queryLatencyMs);
  const term = wikiTerms.find((t) => t.slug === slug);
  if (!term) return null;

  const category = getRequiredCategory(term.category);
  const parentCategory = category.parentSlug
    ? getRequiredCategory(category.parentSlug)
    : null;

  const relatedProducts = term.relatedProductIds
    .map((id) => products.find((p) => p.id === id))
    .filter((p): p is Product => p !== undefined)
    .map(toCatalogProduct);

  const relatedKeywords = term.relatedKeywords
    .map(findKeyword)
    .filter((kw): kw is Keyword => kw !== undefined)
    .map(withKeywordSummary)
    .filter((kw) => kw.seoState.allowPromotionalLinks);

  const relatedBlogs = blogPosts.filter((post) =>
    term.relatedBlogSlugs.includes(post.slug),
  );

  return {
    term,
    category,
    parentCategory,
    relatedProducts,
    relatedKeywords,
    relatedBlogs,
  };
}

/**
 * 【SEO owner ★★★★★】全站 SEO 盘点与实验归因清单导出（用于 /seo-console 与 /api/seo/inventory）
 * 输出每个词页的上下线状态、可索引判定、Sitemap、渲染策略及实验分桶。
 */
export async function readSeoInventoryReport() {
  await delay(queryLatencyMs);

  const keywordItems = keywords.map((kw) => {
    const matched = productsForKeyword(kw.slug);
    const summary = withKeywordSummary(kw);
    const exp = getKeywordExperiment(kw.slug);
    const copy = resolveKeywordCopy({
      keyword: kw,
      products: matched.map(toCatalogProduct),
      mergedVariant: exp.mergedVariant,
    });

    return {
      url: keywordPath(kw.slug),
      slug: kw.slug,
      pageType: "keyword" as const,
      monthlySearches: kw.monthlySearches,
      productCount: summary.productCount,
      inStockCount: summary.inStockCount,
      lifecycleStatus: summary.seoState.configuredStatus,
      httpStatus: summary.seoState.httpStatus,
      effectiveIndexable: summary.seoState.effectiveIndexable,
      inSitemap: summary.seoState.inSitemap,
      reason: summary.seoState.reason,
      redirectTo: summary.seoState.redirectTo,
      renderMode: summary.seoState.httpStatus === 200 ? getKeywordRenderMode(kw.slug) : null,
      renderedTitle: summary.seoState.httpStatus === 200 ? `${copy.title} | ${SITE_NAME}` : null,
      renderedH1: summary.seoState.httpStatus === 200 ? copy.h1 : null,
      renderedTopDesc: summary.seoState.httpStatus === 200 ? copy.topDesc : null,
      renderedBottomDesc: summary.seoState.httpStatus === 200 ? copy.bottomDesc : null,
      hasFaqSchema: copy.faqs.length > 0,
      experiments: Object.fromEntries(
        exp.assignments.map((a) => [a.id, a.bucket]),
      ),
      experimentTag: exp.headerTag,
    };
  });

  const storeItems = stores.map((store) => {
    const summary = withStoreSummary(store);
    return {
      url: `/store/${store.slug}`,
      slug: store.slug,
      pageType: "store" as const,
      productCount: summary.productCount,
      lifecycleStatus: summary.seoState.configuredStatus,
      httpStatus: summary.seoState.httpStatus,
      effectiveIndexable: summary.seoState.effectiveIndexable,
      inSitemap: summary.seoState.inSitemap,
      reason: summary.seoState.reason,
    };
  });

  return {
    generatedAt: new Date().toISOString(),
    lifecycleRulesCount: seoLifecycleRules.length,
    keywords: keywordItems,
    stores: storeItems,
    categoriesCount: categories.length,
    productsCount: products.length,
    productUrlsSample: products.slice(0, 5).map(productPath),
    blogCount: blogPosts.length,
    wikiCount: wikiTerms.length,
    experiments: seoExperiments.map((exp) => {
      const assignments = keywordItems.flatMap((page) => {
        const bucket = page.experiments[exp.id];
        return bucket ? [{
          path: page.url,
          url: new URL(page.url, SITE_URL).href,
          bucket,
          renderMode: page.renderMode,
        }] : [];
      });
      return {
        id: exp.id,
        version: exp.version,
        name: exp.name,
        hypothesis: exp.hypothesis,
        status: exp.status,
        startedAt: exp.startedAt,
        targetPageType: exp.targetPageType,
        assignments,
        controlUrls: assignments.filter((page) => page.bucket === "control").map((page) => page.path),
        treatmentUrls: assignments.filter((page) => page.bucket === "treatment").map((page) => page.path),
      };
    }),
  };
}
