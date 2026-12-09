import { keywordPath } from "@/lib/keyword-url";
import { notFound } from "next/navigation";
import Link from "next/link";
import type { Metadata } from "next";
import {
  getBlogIndex,
  getBlogPost,
  isPromotableKeyword,
} from "@/data/catalog";
import { articleLd, buildMetadata } from "@/lib/seo";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { ContentSources } from "@/components/ContentSources";
import { JsonLd } from "@/components/JsonLd";
import { ProductGrid } from "@/components/ProductGrid";

/**
 * 【SEO owner ★★★★】Buying Guide 文章页 /blog/[slug]
 * 职责：
 *  - 输出 BlogPosting JSON-LD（headline, datePublished, dateModified, author, image）
 *  - 在导购正文中内嵌关联商品卡片 + 达标关键词落地页 + Wiki 术语页，把资讯流量导流到变现页
 */
export const revalidate = 86400;
export const dynamicParams = false;

export async function generateStaticParams() {
  const { posts } = await getBlogIndex();
  return posts.map((p) => ({ slug: p.slug }));
}

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const data = await getBlogPost(slug);
  if (!data) return { title: "Guide not found", robots: { index: false } };

  const { post } = data;
  return buildMetadata({
    title: post.title,
    description: post.excerpt,
    path: `/blog/${post.slug}`,
    image: "/img/blog.svg",
    type: "article",
    publishedTime: post.publishedAt,
    modifiedTime: post.updatedAt,
    authors: [post.author],
  });
}

export default async function BlogPostPage({ params }: Props) {
  const { slug } = await params;
  const data = await getBlogPost(slug);
  if (!data) notFound();

  const {
    post,
    category,
    parentCategory,
    recommendedProducts,
    relatedKeywords,
    relatedWiki,
  } = data;

  const indexableKeywords = relatedKeywords.filter(isPromotableKeyword);
  const crumbs = [
    { name: "Home", path: "/" },
    { name: "Buying Guides", path: "/blog" },
    { name: post.title, path: `/blog/${post.slug}` },
  ];

  return (
    <>
      <Breadcrumbs items={crumbs} />

      <article className="article-wrap">
        <header>
          <div className="meta">
            By {post.author} · Published{" "}
            <time dateTime={post.publishedAt}>{post.publishedAt.slice(0, 10)}</time> ·
            Updated{" "}
            <time dateTime={post.updatedAt}>{post.updatedAt.slice(0, 10)}</time> ·{" "}
            {post.readingMinutes} min read
          </div>
          <h1>{post.title}</h1>
          <p className="lead">{post.excerpt}</p>
        </header>

        {post.sections.map((section) => (
          <section key={section.heading}>
            <h2>{section.heading}</h2>
            <p>{section.body}</p>
          </section>
        ))}
        <ContentSources sources={post.sources} />
      </article>

      {recommendedProducts.length > 0 && (
        <section>
          <h2>Recommended Products in This Guide</h2>
          <ProductGrid items={recommendedProducts} />
        </section>
      )}

      <section className="two-col">
        <div className="panel">
          <h2>Shop Related Collections</h2>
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

        {relatedWiki.length > 0 && (
          <div className="panel">
            <h2>Background Tech Wiki</h2>
            <ul className="plain-list">
              {relatedWiki.map((term) => (
                <li key={term.slug}>
                  <Link href={`/wiki/${term.slug}`} className="list-link">
                    {term.term}
                  </Link>
                  <div className="meta">{term.shortDefinition}</div>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>

      <JsonLd
        data={articleLd({
          title: post.title,
          description: post.excerpt,
          path: `/blog/${post.slug}`,
          imagePath: "/img/blog.svg",
          author: post.author,
          publishedAt: post.publishedAt,
          updatedAt: post.updatedAt,
        })}
      />
    </>
  );
}
