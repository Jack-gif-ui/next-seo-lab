import type { NextConfig } from "next";
/**
 * 【SEO owner ★★★】站点级 URL 规则总开关
 * - trailingSlash: false 统一无尾斜杠
 * - redirects(): 历史站点地图、分类和商品路径迁移至规范路径（308）
 * - headers(): 为内部诊断台与 API 附加 X-Robots-Tag: noindex, nofollow
 */
const nextConfig: NextConfig = {
  trailingSlash: false,
  poweredByHeader: false,

  async redirects() {
    return [
      { source: "/s/sitemap/:id", destination: "/w/sitemap/:id", permanent: true },
      { source: "/category/:slug*", destination: "/c/:slug*", permanent: true },
      {
        source: "/c/phone-accessories",
        destination: "/c/consumer-electronics/wireless-magsafe",
        permanent: true,
      },
      {
        source: "/c/outdoor",
        destination: "/c/sports-outdoor",
        permanent: true,
      },
      { source: "/item/:id", destination: "/p/:id", permanent: true },
    ];
  },

  async headers() {
    return [
      {
        source: "/seo-console/:path*",
        headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
      },
      {
        source: "/api/:path*",
        headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
      },
    ];
  },
};

export default nextConfig;
