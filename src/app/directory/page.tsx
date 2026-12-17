import { keywordPath } from "@/lib/keyword-url";
import Link from "next/link";
import type { Metadata } from "next";
import { getCatalogIndex, isPromotableKeyword } from "@/data/catalog";
import { buildMetadata } from "@/lib/seo";
import { Breadcrumbs } from "@/components/Breadcrumbs";

/**
 * 【SEO owner ★★★★】A-Z 词库总目录（/directory）    ,A-Z 关键词目录页
 * 大站没有搜索框喂给爬虫，必须靠字母目录 / 分类索引页把千万级长尾词挂到两三跳可达的静态内链网上。
 */
export const revalidate = 3600;

export const metadata: Metadata = buildMetadata({
  title: "A-Z Wholesale & Keyword Directory",
  description:
    "Alphabetical index of all active, indexable keyword landing pages for crawler discovery.",
  path: "/directory",
  seoMeta: { pageType: "directory", lifecycle: "online" },
});

export default async function DirectoryIndexPage() {
  const { keywords } = await getCatalogIndex();
  const indexable = keywords.filter(isPromotableKeyword);

  const grouped = new Map<string, typeof indexable>();
  for (const kw of indexable) {
    const letter = kw.label.charAt(0).toUpperCase();
    const list = grouped.get(letter) ?? [];
    list.push(kw);
    grouped.set(letter, list);
  }
  const letters = [...grouped.keys()].sort();

  return (
    <>
      <Breadcrumbs
        items={[
          { name: "Home", path: "/" },
          { name: "A-Z Keyword Directory", path: "/directory" },
        ]}
      />
      <h1>A-Z Keyword Directory</h1>
      <p className="muted">
        Crawler-first alphabetical hub exposing all {indexable.length} online,
        indexable keyword landing pages without requiring search inputs.
      </p>

      <div className="az-strip">
        {letters.map((letter) => (
          <Link key={letter} href={`/directory/${letter.toLowerCase()}`}>
            {letter} ({grouped.get(letter)?.length ?? 0})
          </Link>
        ))}
      </div>

      <div className="two-col">
        {letters.map((letter) => (
          <section key={letter} className="panel">
            <h2>
              <Link href={`/directory/${letter.toLowerCase()}`}>
                Letter {letter}
              </Link>
            </h2>
            <ul className="chips">
              {(grouped.get(letter) ?? []).map((kw) => (
                <li key={kw.slug}>
                  <Link href={keywordPath(kw.slug)}>{kw.label}</Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </>
  );
}
