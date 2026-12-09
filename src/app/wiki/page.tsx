import Link from "next/link";
import type { Metadata } from "next";
import { getWikiIndex } from "@/data/catalog";
import { buildMetadata, itemListLd } from "@/lib/seo";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { JsonLd } from "@/components/JsonLd";

/**
 * 【SEO owner ★★★】Tech Wiki 百科索引页（TOFU 科普意图入口）
 */
export const revalidate = 86400;

export const metadata: Metadata = buildMetadata({
  title: "Hardware & Charging Tech Wiki",
  description:
    "Definitions and FAQs for USB-C charger power budgets, wireless charging alignment, USB Power Delivery, GaN and desk lighting.",
  path: "/wiki",
  image: "/img/wiki.svg",
});

export default async function WikiIndexPage() {
  const { terms } = await getWikiIndex();

  return (
    <>
      <Breadcrumbs
        items={[
          { name: "Home", path: "/" },
          { name: "Tech Wiki", path: "/wiki" },
        ]}
      />
      <h1>Hardware &amp; Charging Tech Wiki</h1>
      <p className="muted">
        Look up charging and hardware terms you encounter in product listings and buying guides.
      </p>

      <ul className="wiki-list">
        {terms.map((item) => (
          <li key={item.slug} className="panel">
            <div className="meta">{item.categoryObj.name}</div>
            <h2>
              <Link href={`/wiki/${item.slug}`}>{item.term}</Link>
            </h2>
            <p>{item.shortDefinition}</p>
          </li>
        ))}
      </ul>

      <JsonLd
        data={itemListLd(
          "Tech Wiki Glossary",
          terms.map((t) => ({ name: t.term, path: `/wiki/${t.slug}` })),
        )}
      />
    </>
  );
}
