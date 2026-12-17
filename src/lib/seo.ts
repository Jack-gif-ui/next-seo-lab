import type { Metadata } from "next";
import { SITE_NAME, SITE_URL } from "./site";

/**
 * 【SEO owner ★★★】全站 Meta 与 JSON-LD 工厂。Meta 和结构化数据生成工具
 * 新增 `experiments` / `pageType` 自定义 Meta 标记：
 *  - <meta name="seo-page-type" content="keyword" />
 *  - <meta name="seo-exp" content="exp_kw_title_2026:treatment,..." />
 * 便于 Screaming Frog / Sitebulb 爬虫抓取后直接按实验分桶导出，与 GSC 曝光/点击做归因分析。
 */
export function buildMetadata(opts: {
  title: string;
  description: string;
  path: string;
  noindex?: boolean;
  image?: string;
  type?: "website" | "article";
  publishedTime?: string;
  modifiedTime?: string;
  authors?: string[];
  seoMeta?: {
    pageType: string;
    experimentTag?: string;
    lifecycle?: string;
  };
}): Metadata {
  const {
    title,
    description,
    path,
    noindex,
    image,
    type = "website",
    publishedTime,
    modifiedTime,
    authors,
    seoMeta,
  } = opts;

  const other: Record<string, string> = {};
  if (seoMeta?.pageType) other["seo-page-type"] = seoMeta.pageType;
  if (seoMeta?.lifecycle) other["seo-lifecycle"] = seoMeta.lifecycle;
  if (seoMeta?.experimentTag) other["seo-exp"] = seoMeta.experimentTag;

  return {
    title,
    description,
    alternates: { canonical: path },
    robots: noindex ? { index: false, follow: true } : { index: true, follow: true },
    openGraph: {
      title,
      description,
      url: path,
      siteName: SITE_NAME,
      type,
      images: image ? [image] : undefined,
      ...(type === "article"
        ? { publishedTime, modifiedTime, authors }
        : {}),
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: image ? [image] : undefined,
    },
    ...(Object.keys(other).length > 0 ? { other } : {}),
  };
}

export const abs = (path: string) =>
  `${SITE_URL}${path.startsWith("/") ? path : `/${path}`}`;

export function breadcrumbLd(items: { name: string; path: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((it, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: it.name,
      item: abs(it.path),
    })),
  };
}

export function itemListLd(
  name: string,
  items: { name: string; path: string }[],
) {
  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name,
    numberOfItems: items.length,
    itemListElement: items.map((item, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: item.name,
      url: abs(item.path),
    })),
  };
}

export function productLd(opts: {
  id: string;
  title: string;
  brand: string;
  description: string;
  path: string;
  imagePath: string;
  price: number;
  currency: string;
  inStock: boolean;
  rating: number;
  reviews: number;
  sellerName: string;
  sellerPath: string;
}) {
  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: opts.title,
    sku: opts.id,
    description: opts.description,
    image: [abs(opts.imagePath)],
    brand: { "@type": "Brand", name: opts.brand },
    url: abs(opts.path),
    aggregateRating: {
      "@type": "AggregateRating",
      ratingValue: opts.rating,
      reviewCount: opts.reviews,
    },
    offers: {
      "@type": "Offer",
      url: abs(opts.path),
      price: opts.price.toFixed(2),
      priceCurrency: opts.currency,
      availability: opts.inStock
        ? "https://schema.org/InStock"
        : "https://schema.org/OutOfStock",
      seller: {
        "@type": "Organization",
        name: opts.sellerName,
        url: abs(opts.sellerPath),
      },
    },
  };
}

export function articleLd(opts: {
  title: string;
  description: string;
  path: string;
  imagePath: string;
  author: string;
  publishedAt: string;
  updatedAt: string;
}) {
  return {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: opts.title,
    description: opts.description,
    image: [abs(opts.imagePath)],
    mainEntityOfPage: abs(opts.path),
    datePublished: opts.publishedAt,
    dateModified: opts.updatedAt,
    author: { "@type": "Organization", name: opts.author },
    publisher: { "@type": "Organization", name: SITE_NAME },
  };
}

export function wikiTermLd(opts: {
  term: string;
  definition: string;
  path: string;
  updatedAt: string;
}) {
  return {
    "@context": "https://schema.org",
    "@type": "DefinedTerm",
    name: opts.term,
    description: opts.definition,
    url: abs(opts.path),
    inDefinedTermSet: abs("/wiki"),
    dateModified: opts.updatedAt,
  };
}

export function faqLd(faqs: { question: string; answer: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((faq) => ({
      "@type": "Question",
      name: faq.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: faq.answer,
      },
    })),
  };
}
