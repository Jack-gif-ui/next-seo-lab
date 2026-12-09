import Link from "next/link";

/** 【SEO owner ★★】真 404 页面：自动返回 HTTP 404 状态码，引导爬虫回核心目录页 */
export default function NotFound() {
  return (
    <section className="panel">
      <h1>Page not found (404)</h1>
      <p className="muted">
        This SEO URL is offline (404) or does not exist in the active catalog.
      </p>
      <ul className="chips">
        <li><Link href="/">SEO Home Hub</Link></li>
        <li><Link href="/directory">A-Z Keyword Directory</Link></li>
        <li><Link href="/c/consumer-electronics">Consumer Electronics</Link></li>
        <li><Link href="/site-map">HTML Sitemap</Link></li>
      </ul>
    </section>
  );
}
