import { notFound } from "next/navigation";
import Link from "next/link";
import type { Metadata } from "next";
import { getCatalogIndex, getStorePage } from "@/data/catalog";
import { abs, buildMetadata } from "@/lib/seo";
import { resolveStoreCopy } from "@/seo/engine";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { JsonLd } from "@/components/JsonLd";
import { ProductGrid } from "@/components/ProductGrid";

/**
 * 【SEO owner ★★★★】卖家店铺页 /store/[slug]（纯服务端静态输出 + 生命周期准入治理）
 */
export const revalidate = 3600;
export const dynamicParams = true;

export async function generateStaticParams() {
  const { stores } = await getCatalogIndex();
  return stores
    .filter((s) => s.seoState.httpStatus === 200)
    .map((s) => ({ slug: s.slug }));
}

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const data = await getStorePage(slug);
  if (!data) return { title: "Store not found", robots: { index: false } };

  const { store } = data;
  const copy = resolveStoreCopy({
    store,
    productCount: store.productCount,
  });

  return buildMetadata({
    title: copy.title,
    description: copy.description,
    path: `/store/${store.slug}`,
    noindex: !store.seoState.effectiveIndexable,
    seoMeta: {
      pageType: "store",
      lifecycle: `${store.seoState.configuredStatus}:${store.seoState.effectiveIndexable ? "index" : "noindex"}`,
    },
  });
}

export default async function StorePage({ params }: Props) {
  const { slug } = await params;
  const data = await getStorePage(slug);
  if (!data) notFound();

  const { store, products, categories } = data;

  return (
    <>
      <Breadcrumbs
        items={[
          { name: "Home", path: "/" },
          { name: store.name, path: `/store/${store.slug}` },
        ]}
      />

      <section className="panel">
        <h1>{store.name}</h1>
        <p className="muted">{store.tagline}</p>
        <p className="meta">
          {store.verified ? "Verified Brand Store · " : "Standard Merchant · "}
          {store.positiveFeedbackPct}% Positive Feedback ·{" "}
          {store.followers.toLocaleString()} Followers · Ships from {store.country}
        </p>
      </section>

      {!store.seoState.effectiveIndexable && (
        <div className="notice-thin">
          <strong>SEO Lifecycle Notice (noindex, follow):</strong> Reason:{" "}
          <code>{store.seoState.reason}</code>. Excluded from store sitemap.
        </div>
      )}

      {categories.length > 0 && (
        <section>
          <h2>Store Categories</h2>
          <ul className="chips">
            {categories.map((cat) => (
              <li key={cat.slug}>
                <Link href={`/c/${cat.slug}`}>{cat.name}</Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section>
        <h2>All Products from {store.name} ({products.length})</h2>
        <ProductGrid items={products} />
      </section>

      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Store",
          name: store.name,
          description: store.tagline,
          url: abs(`/store/${store.slug}`),
        }}
      />
    </>
  );
}
