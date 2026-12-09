import { keywordPath } from "@/lib/keyword-url";
import { notFound } from "next/navigation";
import Link from "next/link";
import type { Metadata } from "next";
import { getCatalogIndex, isPromotableKeyword } from "@/data/catalog";
import { buildMetadata, itemListLd } from "@/lib/seo";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { JsonLd } from "@/components/JsonLd";

/**
 * 【SEO owner ★★★★】字母切片目录页 /directory/[letter]
 * 只有存在达标词的字母才在 generateStaticParams 中预生成；dynamicParams = false 防止空字母软 404。
 */
export const revalidate = 3600;
export const dynamicParams = false;

export async function generateStaticParams() {
  const { keywords } = await getCatalogIndex();
  const letters = [
    ...new Set(
      keywords
        .filter(isPromotableKeyword)
        .map((kw) => kw.label.charAt(0).toLowerCase()),
    ),
  ];
  return letters.map((letter) => ({ letter }));
}

type Props = { params: Promise<{ letter: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { letter } = await params;
  const upper = letter.toUpperCase();
  return buildMetadata({
    title: `Keywords Starting With "${upper}" – Directory`,
    description: `Browse verified wholesale and product keyword collections starting with ${upper}.`,
    path: `/directory/${letter.toLowerCase()}`,
    seoMeta: { pageType: "directory", lifecycle: "online" },
  });
}

export default async function DirectoryLetterPage({ params }: Props) {
  const { letter } = await params;
  const target = letter.toLowerCase();
  const { keywords } = await getCatalogIndex();

  const matches = keywords
    .filter(
      (kw) =>
        isPromotableKeyword(kw) && kw.label.charAt(0).toLowerCase() === target,
    )
    .sort((a, b) => b.monthlySearches - a.monthlySearches);

  if (matches.length === 0) notFound();

  const upper = target.toUpperCase();
  return (
    <>
      <Breadcrumbs
        items={[
          { name: "Home", path: "/" },
          { name: "A-Z Directory", path: "/directory" },
          { name: `Letter ${upper}`, path: `/directory/${target}` },
        ]}
      />
      <h1>Keywords Starting With &ldquo;{upper}&rdquo;</h1>
      <p className="muted">
        {matches.length} online indexable keyword pages in bucket {upper}.
      </p>

      <ul className="chips">
        {matches.map((kw) => (
          <li key={kw.slug}>
            <Link href={keywordPath(kw.slug)}>
              {kw.label} ({kw.productCount} items · from ${kw.minPrice})
            </Link>
          </li>
        ))}
      </ul>

      <JsonLd
        data={itemListLd(
          `Keywords Starting With ${upper}`,
          matches.map((kw) => ({ name: kw.label, path: keywordPath(kw.slug) })),
        )}
      />
    </>
  );
}
