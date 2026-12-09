import { keywordPath } from "@/lib/keyword-url";
import { notFound } from "next/navigation";
import Link from "next/link";
import type { Metadata } from "next";
import {
  getWikiIndex,
  getWikiTerm,
  isPromotableKeyword,
} from "@/data/catalog";
import { buildMetadata, faqLd, wikiTermLd } from "@/lib/seo";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { ContentSources } from "@/components/ContentSources";
import { JsonLd } from "@/components/JsonLd";
import { ProductGrid } from "@/components/ProductGrid";

/**
 * 【SEO owner ★★★★】Wiki 词条详情页 /wiki/[slug]
 * 职责：
 *  - 简明定义段（瞄准 Featured Snippet / AI 摘要）
 *  - FAQ 问答 + FAQPage + DefinedTerm 双结构化数据
 *  - 连接导购文章（/blog）、搜索集合（/w）与商品详情（/p）
 */
export const revalidate = 86400;
export const dynamicParams = false;

export async function generateStaticParams() {
  const { terms } = await getWikiIndex();
  return terms.map((t) => ({ slug: t.slug }));
}

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const data = await getWikiTerm(slug);
  if (!data) return { title: "Term not found", robots: { index: false } };

  const { term } = data;
  return buildMetadata({
    title: `What Is ${term.term}? Definition & FAQ`,
    description: term.shortDefinition,
    path: `/wiki/${term.slug}`,
    image: "/img/wiki.svg",
  });
}

export default async function WikiTermPage({ params }: Props) {
  const { slug } = await params;
  const data = await getWikiTerm(slug);
  if (!data) notFound();

  const {
    term,
    category,
    parentCategory,
    relatedProducts,
    relatedKeywords,
    relatedBlogs,
  } = data;

  const indexableKeywords = relatedKeywords.filter(isPromotableKeyword);

  return (
    <>
      <Breadcrumbs
        items={[
          { name: "Home", path: "/" },
          { name: "Tech Wiki", path: "/wiki" },
          { name: term.term, path: `/wiki/${term.slug}` },
        ]}
      />

      <article className="article-wrap">
        <div className="meta">
          Tech Glossary · Category:{" "}
          <Link href={`/c/${category.slug}`}>{category.name}</Link> · Updated{" "}
          <time dateTime={term.updatedAt}>{term.updatedAt.slice(0, 10)}</time>
        </div>
        <h1>What Is {term.term}?</h1>

        <div className="definition-box">
          <strong>Quick Definition:</strong> {term.shortDefinition}
        </div>

        {term.details.map((paragraph) => (
          <p key={paragraph}>{paragraph}</p>
        ))}

        {term.faqs.length > 0 && (
          <section>
            <h2>Frequently Asked Questions</h2>
            <dl className="faq-list">
              {term.faqs.map((faq) => (
                <div key={faq.question} className="panel">
                  <dt><strong>{faq.question}</strong></dt>
                  <dd>{faq.answer}</dd>
                </div>
              ))}
            </dl>
          </section>
        )}
        <ContentSources sources={term.sources} />
      </article>

      {relatedProducts.length > 0 && (
        <section>
          <h2>Related Products</h2>
          <ProductGrid items={relatedProducts} />
        </section>
      )}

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

        <div className="panel">
          <h2>Explore Related Pages</h2>
          <ul className="chips">
            {parentCategory && (
              <li>
                <Link href={`/c/${parentCategory.slug}`}>
                  {parentCategory.name}
                </Link>
              </li>
            )}
            <li>
              <Link href={`/c/${category.slug}`}>{category.name}</Link>
            </li>
            {indexableKeywords.map((kw) => (
              <li key={kw.slug}>
                <Link href={keywordPath(kw.slug)}>{kw.label}</Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <JsonLd
        data={wikiTermLd({
          term: term.term,
          definition: term.shortDefinition,
          path: `/wiki/${term.slug}`,
          updatedAt: term.updatedAt,
        })}
      />
      {term.faqs.length > 0 && <JsonLd data={faqLd(term.faqs)} />}
    </>
  );
}
