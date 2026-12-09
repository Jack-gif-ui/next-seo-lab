import { NextResponse } from "next/server";
import { getSeoInventoryReport } from "@/data/catalog";

/**
 * 【SEO owner ★★★★★】实验分组清单导出 API (/api/seo/experiments)
 * 供 Search Console API / BigQuery / CausalImpact 归因脚本拉取：
 * 直接拿到每个实验的开始时间、Control URL 列表、Treatment URL 列表，做 Pre/Post 对比分析。
 */
export async function GET() {
  const report = await getSeoInventoryReport();
  return NextResponse.json(
    {
      generatedAt: report.generatedAt,
      experiments: report.experiments,
    },
    {
      headers: {
        "Cache-Control": "no-store",
        "X-Robots-Tag": "noindex, nofollow",
      },
    },
  );
}
