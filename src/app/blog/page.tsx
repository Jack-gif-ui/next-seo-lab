import Link from "next/link";
import Image from "next/image";
import type { Metadata } from "next";
import { getBlogIndex } from "@/data/catalog";
import { buildMetadata, itemListLd } from "@/lib/seo";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { JsonLd } from "@/components/JsonLd";

/**
 * 【SEO owner ★★★】Blog / 评测导购频道首页（MOFU 商业调查意图枢纽）
 * 渲染策略：静态/长周期 ISR（revalidate = 86400）
 */
export const revalidate = 86400;

export const metadata: Metadata = buildMetadata({
  title: "Buying Guides & Product Comparisons",
  description:
    "Buying guides and troubleshooting checklists for wireless chargers, USB-C power sharing, GaN chargers and desk accessories.",
  path: "/blog",
  image: "/img/blog.svg",
});

export default async function BlogIndexPage() {
  const { posts } = await getBlogIndex();

  return (
    <>
      <Breadcrumbs
        items={[
          { name: "Home", path: "/" },
          { name: "Buying Guides", path: "/blog" },
        ]}
      />
      <h1>Buying Guides &amp; Product Comparisons</h1>
      <p className="muted">
        Compare specs, check device compatibility and get help choosing chargers, cables and desk accessories.
      </p>

      <ul className="cat-grid">
        {posts.map((post, i) => (
          <li key={post.slug} className="card">
            <Link href={`/blog/${post.slug}`}>
              <Image
                src="/img/blog.svg"
                alt={post.title}
                width={400}
                height={300}
                priority={i === 0}
              />
            </Link>
            <div className="card-body">
              <div className="meta">
                {post.categoryObj.name} · {post.readingMinutes} min read
              </div>
              <Link href={`/blog/${post.slug}`} className="card-title">
                {post.title}
              </Link>
              <p className="meta">{post.excerpt}</p>
            </div>
          </li>
        ))}
      </ul>

      <JsonLd
        data={itemListLd(
          "Buying Guides",
          posts.map((p) => ({ name: p.title, path: `/blog/${p.slug}` })),
        )}
      />
    </>
  );
}
