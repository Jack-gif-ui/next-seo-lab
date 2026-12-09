import { keywordPath } from "@/lib/keyword-url";
import { notFound } from "next/navigation";
import Link from "next/link";
import type { Metadata } from "next";
import {
  getCatalogIndex,
  getCategoryPage,
  isPromotableKeyword,
} from "@/data/catalog";
import { seoLinkingConfig } from "@/data/seo-config-db";
import { buildMetadata, itemListLd } from "@/lib/seo";
import { productPath } from "@/lib/site";
import { resolveCategoryCopy } from "@/seo/engine";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { JsonLd } from "@/components/JsonLd";
import { ProductGrid } from "@/components/ProductGrid";

/**
 * 【SEO owner ★★★★】L1/L2 多级类目 Hub（纯服务端静态输出，无客户端筛选 JS）
 * 渲染控制：dynamicParams = false（有限类目树）+ revalidate = 3600（ISR）
 */
export const dynamicParams = false;
export const revalidate = 3600;

export async function generateStaticParams() {
  const { categories } = await getCatalogIndex();
  return categories.map((c) => ({ slug: c.slug.split("/") }));
}

type Props = { params: Promise<{ slug: string[] }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const data = await getCategoryPage(slug.join("/"));
  if (!data) return { title: "Category not found", robots: { index: false } };

  const { category, products } = data;
  const copy = resolveCategoryCopy({
    category,
    productCount: products.length,
  });

  return buildMetadata({
    title: copy.title,
    description: copy.description,
    path: `/c/${category.slug}`,
    image: `/img/${category.imageSlug}.svg`,
    seoMeta: { pageType: "category", lifecycle: "online" },
  });
}

export default async function CategoryPage({ params }: Props) {
  const { slug } = await params;
  const data = await getCategoryPage(slug.join("/"));
  if (!data) notFound();

  const {
    category,
    parentCategory,
    subcategories,
    siblings,
    products,
    keywords,
    relatedBlogs,
  } = data;

  const copy = resolveCategoryCopy({ category, productCount: products.length });
  const indexableKeywords = keywords
    .filter(isPromotableKeyword)
    .slice(0, seoLinkingConfig.quotas.categoryMaxKeywords);

  const crumbs = [
    { name: "Home", path: "/" },
    ...(parentCategory
      ? [{ name: parentCategory.name, path: `/c/${parentCategory.slug}` }]
      : []),
    { name: category.name, path: `/c/${category.slug}` },
  ];

  return (
    <>
      <Breadcrumbs items={crumbs} />
      <h1>{copy.h1}</h1>
      <p className="muted">{category.description}</p>

      {subcategories.length > 0 && (
        <section>
          <h2>Subcategories</h2>
          <ul className="chips">
            {subcategories.map((sub) => (
              <li key={sub.slug}>
                <Link href={`/c/${sub.slug}`}>{sub.name}</Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {siblings.length > 0 && (
        <section>
          <h2>Related Categories</h2>
          <ul className="chips">
            {siblings.map((sib) => (
              <li key={sib.slug}>
                <Link href={`/c/${sib.slug}`}>{sib.name}</Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {indexableKeywords.length > 0 && (
        <section>
          <h2>Popular Searches in {category.name}</h2>
          <ul className="chips">
            {indexableKeywords.map((kw) => (
              <li key={kw.slug}>
                <Link href={keywordPath(kw.slug)}>
                  {kw.label} ({kw.productCount})
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section>
        <h2>Products ({products.length})</h2>
        <ProductGrid items={products} />
      </section>

      {relatedBlogs.length > 0 && (
        <section>
          <h2>Buying Guides for {category.name}</h2>
          <ul className="plain-list">
            {relatedBlogs.map((post) => (
              <li key={post.slug}>
                <Link href={`/blog/${post.slug}`} className="list-link">
                  {post.title}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <JsonLd
        data={itemListLd(
          category.name,
          products.map((p) => ({ name: p.title, path: productPath(p) })),
        )}
      />
    </>
  );
}
