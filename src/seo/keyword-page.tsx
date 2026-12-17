import { notFound, permanentRedirect } from "next/navigation";
import Link from "next/link";
import type { Metadata } from "next";
import { cache } from "react";
import { getKeywordPage } from "@/data/catalog";
import { seoLinkingConfig } from "@/data/seo-config-db";
import { buildMetadata, faqLd, itemListLd } from "@/lib/seo";
import { productPath } from "@/lib/site";
import { getKeywordSlug, keywordPath } from "@/lib/keyword-url";
import {
  formatKeywordAnchor,
  getKeywordExperiment,
  resolveKeywordCopy,
} from "@/seo/engine";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { JsonLd } from "@/components/JsonLd";
import { ProductGrid } from "@/components/ProductGrid";


// 搜索结果页面组装
type Props = { params: Promise<{ keyword: string }> };

const getPageContent = cache(async (segment: string) => {
  const slug = getKeywordSlug(`/w/${segment}`);
  if (!slug) return null;

  const data = await getKeywordPage(slug);
  if (!data) return null;

  const exp = getKeywordExperiment(slug);
  const copy = resolveKeywordCopy({
    keyword: data.keyword,
    products: data.products,
    mergedVariant: exp.mergedVariant,
  });
  return { ...data, exp, copy };
});

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { keyword } = await params;
  const data = await getPageContent(keyword);
  if (!data) return { title: "Keyword not found", robots: { index: false } };

  const { keyword: kw, copy, exp } = data;
  if (kw.seoState.httpStatus === 308 && kw.seoState.redirectTo) {
    return { robots: { index: false } };
  }

  return buildMetadata({
    title: copy.title,
    description: copy.description,
    path: keywordPath(kw.slug),
    noindex: !kw.seoState.effectiveIndexable,
    seoMeta: {
      pageType: "keyword",
      lifecycle: `${kw.seoState.configuredStatus}:${kw.seoState.effectiveIndexable ? "index" : "noindex"}`,
      experimentTag: exp.headerTag,
    },
  });
}

export default async function KeywordPage({ params }: Props) {
  const { keyword } = await params;
  const data = await getPageContent(keyword);
  if (!data) notFound();

  const {
    keyword: kw,
    category,
    parentCategory,
    products: items,
    related,
    pinnedLinks,
    relatedBlogs,
    relatedWiki,
    exp,
    copy,
  } = data;

  if (kw.seoState.httpStatus === 308 && kw.seoState.redirectTo) {
    permanentRedirect(kw.seoState.redirectTo);
  }

  const maxRelated =
    exp.mergedVariant.maxRelatedKeywords ??
    seoLinkingConfig.quotas.keywordMaxRelated;
  const pinnedTargets = new Set(pinnedLinks.map(({ targetPath }) => targetPath));
  const relatedLinks = related
    .filter(({ slug }) => !pinnedTargets.has(keywordPath(slug)))
    .slice(0, maxRelated);

  const crumbs = [
    { name: "Home", path: "/" },
    ...(parentCategory
      ? [{ name: parentCategory.name, path: `/c/${parentCategory.slug}` }]
      : []),
    { name: category.name, path: `/c/${category.slug}` },
    { name: kw.label, path: keywordPath(kw.slug) },
  ];

  return (
    <>
      <Breadcrumbs items={crumbs} />
      <h1>{copy.h1}</h1>
      {copy.topDesc && <p className="keyword-desc" data-seo="top-desc">{copy.topDesc}</p>}

      {copy.editorialNote && (
        <div className="definition-box">{copy.editorialNote}</div>
      )}

      <ProductGrid items={items} />

      {copy.bottomDesc && (
        <p className="keyword-desc keyword-desc-bottom" data-seo="bottom-desc">{copy.bottomDesc}</p>
      )}

      {pinnedLinks.length > 0 && (
        <section className="panel">
          <h2>Recommended Collections and Guides</h2>
          <ul className="chips">
            {pinnedLinks.map((rule) => (
              <li key={rule.targetPath}>
                <Link href={rule.targetPath}>{rule.anchorText}</Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {relatedLinks.length > 0 && (
        <section>
          <h2>Related Keyword Collections</h2>
          <ul className="chips">
            {relatedLinks.map((r) => (
              <li key={r.slug}>
                <Link href={keywordPath(r.slug)}>
                  {formatKeywordAnchor({
                    label: r.label,
                    productCount: r.productCount,
                    minPrice: r.minPrice,
                    anchorStyle: exp.mergedVariant.anchorStyle,
                  })}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {copy.faqs.length > 0 && (
        <section className="panel">
          <h2>Frequently Asked Questions</h2>
          <dl className="faq-list">
            {copy.faqs.map((faq) => (
              <div key={faq.question}>
                <dt><strong>{faq.question}</strong></dt>
                <dd>{faq.answer}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      {(relatedBlogs.length > 0 || relatedWiki.length > 0) && (
        <section className="two-col">
          {relatedBlogs.length > 0 && (
            <div className="panel">
              <h2>Related Buying Guides</h2>
              <ul className="plain-list">
                {relatedBlogs.map((post) => (
                  <li key={post.slug}>
                    <Link href={`/blog/${post.slug}`} className="list-link">
                      {post.title}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {relatedWiki.length > 0 && (
            <div className="panel">
              <h2>Tech Glossary</h2>
              <ul className="plain-list">
                {relatedWiki.map((term) => (
                  <li key={term.slug}>
                    <Link href={`/wiki/${term.slug}`} className="list-link">
                      {term.term}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      )}

      <JsonLd
        data={itemListLd(
          copy.h1,
          items.map((p) => ({ name: p.title, path: productPath(p) })),
        )}
      />
      {copy.faqs.length > 0 && <JsonLd data={faqLd(copy.faqs)} />}
    </>
  );
}
