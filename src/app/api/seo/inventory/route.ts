import { NextResponse } from "next/server";
import { getSeoInventoryReport } from "@/data/catalog";

/**
 * 【SEO owner ★★★★★】全站 SEO 资产状态盘点 API (/api/seo/inventory)
 * 用于对比预期配置与线上爬虫抓到的真实 HTML（状态码、是否进 Sitemap、实验组、输出 Title/H1）。
 */
export async function GET() {
  const report = await getSeoInventoryReport();
  return NextResponse.json(report, {
    headers: {
      "X-Robots-Tag": "noindex, nofollow",
    },
  });
}
