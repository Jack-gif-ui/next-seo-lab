import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

/**
 * 【SEO owner ★★★★】robots.txt —— 爬取预算与内部调试路由防护
 * - Fail-Closed：仅 VERCEL_ENV=production 或 ALLOW_INDEXING=true 才放开爬取
 * - 内部运营台 (/seo-console) 和实验清单接口 (/api/) 直接 Disallow，不对外暴露爬取
 * - 注意：薄页和灰测 noindex 词页不放进 Disallow，
 *   保持爬虫可抓到页面的 <meta name="robots" content="noindex, follow"> 指令。
 */
export default function robots(): MetadataRoute.Robots {
  const isProd = process.env.VERCEL_ENV
    ? process.env.VERCEL_ENV === "production"
    : process.env.ALLOW_INDEXING === "true";

  if (!isProd) {
    return {
      rules: { userAgent: "*", disallow: "/" },
    };
  }

  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/api/", "/seo-console", "/cart", "/checkout", "/*?sort=", "/*?filter="],
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
