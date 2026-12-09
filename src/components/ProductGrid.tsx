import Link from "next/link";
import Image from "next/image";
import type { CatalogProduct } from "@/data/catalog";
import { productPath } from "@/lib/site";

/**
 * 【SEO owner ★★】商品卡片网格 → 详情页内链核心载体
 * - 锚文本用完整商品标题（避免 "Click here" / "View details"）
 * - 仅首屏第一张图加 priority（LCP），其余图片懒加载
 * - 固定 width/height 防止 CLS
 */
export function ProductGrid({ items }: { items: CatalogProduct[] }) {
  if (items.length === 0) {
    return <p className="muted">No matching products found.</p>;
  }

  return (
    <ul className="grid">
      {items.map((p, i) => {
        const discountPct =
          p.originalPrice && p.originalPrice > p.price
            ? Math.round(((p.originalPrice - p.price) / p.originalPrice) * 100)
            : null;
        return (
          <li key={p.id} className="card">
            <Link href={productPath(p)}>
              <Image
                src={`/img/${p.rootCategory}.svg`}
                alt={p.title}
                width={400}
                height={300}
                priority={i === 0}
              />
            </Link>
            <div className="card-body">
              <div className="meta">{p.brand}</div>
              <Link href={productPath(p)} className="card-title">
                {p.title}
              </Link>
              <div className="price-row">
                <span className="price">${p.price.toFixed(2)}</span>
                {p.originalPrice && p.originalPrice > p.price && (
                  <span className="price-old">${p.originalPrice.toFixed(2)}</span>
                )}
                {discountPct !== null && (
                  <span className="badge-discount">-{discountPct}%</span>
                )}
              </div>
              <div className="meta">
                ★ {p.rating} ({p.reviews.toLocaleString()}) ·{" "}
                {p.ordersCount.toLocaleString()}+ sold
              </div>
              {!p.inStock && <span className="badge-oos">Out of stock</span>}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
