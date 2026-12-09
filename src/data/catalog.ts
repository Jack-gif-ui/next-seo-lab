import { cache } from "react";
import {
  readBlogIndex,
  readBlogPost,
  readCatalogIndex,
  readCategoryPage,
  readKeywordPage,
  readProductPage,
  readSeoInventoryReport,
  readStorePage,
  readWikiIndex,
  readWikiTerm,
} from "./catalog-repository";
import type { KeywordSummary, StoreSummary } from "./catalog-repository";

export type {
  CatalogProduct,
  KeywordSummary,
  StoreSummary,
} from "./catalog-repository";

/**
 * 【SEO owner ★★★】请求级去重 + 统一索引准入
 */
export const getCatalogIndex = cache(readCatalogIndex);
export const getCategoryPage = cache(readCategoryPage);
export const getKeywordPage = cache(readKeywordPage);
export const getProductPage = cache(readProductPage);
export const getStorePage = cache(readStorePage);
export const getBlogIndex = cache(readBlogIndex);
export const getBlogPost = cache(readBlogPost);
export const getWikiIndex = cache(readWikiIndex);
export const getWikiTerm = cache(readWikiTerm);
export const getSeoInventoryReport = cache(readSeoInventoryReport);

export function isIndexableKeyword(kw: Pick<KeywordSummary, "seoState">) {
  return kw.seoState.effectiveIndexable;
}

export function isPromotableKeyword(kw: Pick<KeywordSummary, "seoState">) {
  return kw.seoState.allowPromotionalLinks;
}

export function isIndexableStore(store: Pick<StoreSummary, "seoState">) {
  return store.seoState.effectiveIndexable;
}
