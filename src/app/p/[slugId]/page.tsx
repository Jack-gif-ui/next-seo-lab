import { keywordPath } from "@/lib/keyword-url";
import { notFound, permanentRedirect } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import type { Metadata } from "next";
import { getCatalogIndex, getProductPage } from "@/data/catalog";
import { seoRenderConfig } from "@/data/seo-config-db";
import { buildMetadata, productLd } from "@/lib/seo";
import {
  mainSiteProductUrl,
  productPath,
  productSlugId,
} from "@/lib/site";
import { resolveProductCopy } from "@/seo/engine";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { JsonLd } from "@/components/JsonLd";
import { ProductGrid } from "@/components/ProductGrid";

/**
 * 【SEO owner ★★★★】SEO 专用商品详情页（SEO PDP）
 * 架构定位：
 *  - 本页只服务搜索爬虫与自然落地，输出静态规格、评价摘要、Product JSON-LD 与向词库反哺的内链
 *  - 加购、多规格算价与下单交给独立交易主站，通过主 CTA 跳出到 MAIN_SITE_URL
 *  - generateStaticParams 读取 seoRenderConfig.product.ssgLimit 限制预生成上限
 */
export const revalidate = 3600;
export const dynamicParams = true;

export async function generateStaticParams() {
  const { products } = await getCatalogIndex();
  const limit = seoRenderConfig.product.ssgLimit ?? 100;
  return [...products]
    .sort((a, b) => b.ordersCount - a.ordersCount)
    .slice(0, limit)
    .map((p) => ({ slugId: productSlugId(p) }));
}

type Props = { params: Promise<{ slugId: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slugId } = await params;
  const data = await getProductPage(slugId);
  if (!data) return { title: "Product not found", robots: { index: false } };

  const { product: p } = data;
  const copy = resolveProductCopy({ product: p });

  return buildMetadata({
    title: copy.title,
    description: copy.description,
    path: productPath(p),
    image: `/img/${p.rootCategory}.svg`,
    seoMeta: { pageType: "product", lifecycle: "online" },
  });
}

export default async function ProductPage({ params }: Props) {
  const { slugId } = await params;
  const data = await getProductPage(slugId);
  if (!data) notFound();

  const {
    product: p,
    category,
    parentCategory,
    store,
    keywords,
    relatedBlogs,
    relatedWiki,
    similarProducts,
  } = data;

  const canonicalSlugId = productSlugId(p);
  if (slugId !== canonicalSlugId) {
    permanentRedirect(productPath(p));
  }

  const copy = resolveProductCopy({ product: p });
  const storeIndexable = store.seoState.effectiveIndexable;
  const crumbs = [
    { name: "Home", path: "/" },
    ...(parentCategory
      ? [{ name: parentCategory.name, path: `/c/${parentCategory.slug}` }]
      : []),
    { name: category.name, path: `/c/${category.slug}` },
    { name: p.title, path: productPath(p) },
  ];

  return (
    <>
      <Breadcrumbs items={crumbs} />

      <div className="product-hero">
        <Image
          src={`/img/${p.rootCategory}.svg`}
          alt={p.title}
          width={400}
          height={300}
          priority
          style={{ borderRadius: 12, maxWidth: "100%", height: "auto" }}
        />
        <div>
          <div className="meta">
            SEO PDP · Brand: {p.brand} · SKU: {p.id}
          </div>
          <h1>{copy.h1}</h1>
          <div className="price-row">
            <span className="price">${p.price.toFixed(2)}</span>
            {p.originalPrice && p.originalPrice > p.price && (
              <span className="price-old">${p.originalPrice.toFixed(2)}</span>
            )}
          </div>
          <p className="meta">
            ★ {p.rating} ({p.reviews.toLocaleString()} reviews) ·{" "}
            {p.ordersCount.toLocaleString()}+ orders ·{" "}
            <strong>{p.inStock ? "In stock" : "Out of stock"}</strong>
          </p>

          <ul className="specs-list">
            {p.specs.map((spec) => (
              <li key={spec}>{spec}</li>
            ))}
          </ul>

          <div className="cta-row">
            <a
              href={mainSiteProductUrl(p.id)}
              className="cta-primary"
              rel="nofollow"
            >
              {copy.ctaLabel} →
            </a>
          </div>

          <div className="store-box">
            Sold by:{" "}
            {storeIndexable ? (
              <Link href={`/store/${store.slug}`}>{store.name}</Link>
            ) : (
              <span>{store.name}</span>
            )}{" "}
            <span className="meta">
              ({store.positiveFeedbackPct}% positive feedback)
            </span>
          </div>
        </div>
      </div>

      {keywords.length > 0 && (
        <section>
          <h2>Found in Keyword Collections (Internal Link Backflow)</h2>
          <ul className="chips">
            {keywords.map((kw) => (
              <li key={kw.slug}>
                <Link href={keywordPath(kw.slug)}>{kw.label}</Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {(relatedBlogs.length > 0 || relatedWiki.length > 0) && (
        <section className="two-col">
          {relatedBlogs.length > 0 && (
            <div className="panel">
              <h2>Featured in Buying Guides</h2>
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
              <h2>Learn the Tech Behind This Product</h2>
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

      {similarProducts.length > 0 && (
        <section>
          <h2>More in {category.name}</h2>
          <ProductGrid items={similarProducts} />
        </section>
      )}

      <JsonLd
        data={productLd({
          id: p.id,
          title: p.title,
          brand: p.brand,
          description: `${p.title} - ${p.specs.join(", ")}`,
          path: productPath(p),
          imagePath: `/img/${p.rootCategory}.svg`,
          price: p.price,
          currency: p.currency,
          inStock: p.inStock,
          rating: p.rating,
          reviews: p.reviews,
          sellerName: store.name,
          sellerPath: `/store/${store.slug}`,
        })}
      />
    </>
  );
}
