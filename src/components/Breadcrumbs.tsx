import Link from "next/link";
import { JsonLd } from "./JsonLd";
import { breadcrumbLd } from "@/lib/seo";

/** 【SEO owner ★★】面包屑 = 层级内链 + 面包屑富结果。用真正的 <a>（next/link 会渲染成 <a href>）。 */
export function Breadcrumbs({ items }: { items: { name: string; path: string }[] }) {
  return (
    <nav aria-label="breadcrumb" className="breadcrumb">
      {items.map((it, i) => (
        <span key={it.path}>
          {i > 0 && " › "}
          {i === items.length - 1 ? <span>{it.name}</span> : <Link href={it.path}>{it.name}</Link>}
        </span>
      ))}
      <JsonLd data={breadcrumbLd(items)} />
    </nav>
  );
}
