import type { Metadata } from "next";
import Link from "next/link";
import { seoCopyConfig } from "@/data/seo-config-db";
import { SITE_NAME, SITE_URL } from "@/lib/site";
import "./globals.css";

/**
 * 【SEO owner ★★★】纯爬虫向 SEO Service 根布局
 * - 移除给真人用的搜索框 <form>：爬虫不输框，全站通过静态导航、A-Z 词库目录与内链发现页面
 * - metadataBase + title.template 保证全站 canonical 与标题规范统一
 */
export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: seoCopyConfig.templates.home.title.replace("{siteName}", SITE_NAME),
    template: `%s | ${SITE_NAME}`,
  },
  description: seoCopyConfig.templates.home.description,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>
        <header className="site-header">
          <div className="container header-inner">
            <Link href="/" className="logo">
              {SITE_NAME}
            </Link>
            <nav className="nav" aria-label="main">
              <Link href="/c/consumer-electronics">Electronics</Link>
              <Link href="/c/home-office">Home &amp; Office</Link>
              <Link href="/c/sports-outdoor">Outdoor</Link>
              <Link href="/directory">A-Z Keywords</Link>
              <Link href="/blog">Buying Guides</Link>
              <Link href="/wiki">Tech Wiki</Link>
            </nav>
          </div>
        </header>

        <main className="container">{children}</main>

        <footer className="site-footer">
          <div className="container footer-grid">
            <div>
              <div className="footer-title">{SITE_NAME}</div>
              <p className="meta">
                Crawler-First Programmatic SEO Service (Static / ISR HTML, Zero Consumer App Noise).
              </p>
            </div>
            <div>
              <div className="footer-title">Categories</div>
              <ul className="footer-links">
                <li><Link href="/c/consumer-electronics">Consumer Electronics</Link></li>
                <li><Link href="/c/home-office">Home &amp; Office</Link></li>
                <li><Link href="/c/sports-outdoor">Sports &amp; Outdoor</Link></li>
              </ul>
            </div>
            <div>
              <div className="footer-title">Crawl &amp; Discovery Hubs</div>
              <ul className="footer-links">
                <li><Link href="/directory">A-Z Keyword Directory</Link></li>
                <li><Link href="/blog">Buying Guides</Link></li>
                <li><Link href="/wiki">Tech Glossary</Link></li>
                <li><Link href="/site-map">HTML Sitemap</Link></li>
                <li><a href="/sitemap.xml">XML Sitemap Index</a></li>
              </ul>
            </div>
          </div>
        </footer>
      </body>
    </html>
  );
}
