import { NextResponse, type NextRequest } from "next/server";
import { getKeywordSlug } from "@/lib/keyword-url";
import {
  getKeywordExperiment,
  getKeywordRenderMode,
  getLifecycleRule,
  inferRoutePolicy,
  normalizeSeoPath,
} from "@/seo/engine";

/**
 * 【SEO owner ★★★★★】src/proxy.ts —— SEO 流量与生命周期守门员,请求拦截及上下线控制
 * 在页面渲染前统一处理：
 *  1) URL 规范化 308，关键词页保留 /w/wholesale-*.html
 *  2) 数据驱动上下线动作：
 *     - redirect     → 直接 308 合并到目标词页
 *     - offline_410  → 直接返回 HTTP 410 Gone + X-Robots-Tag: noindex（彻底退场清索引）
 *  3) 注入观测诊断响应头（X-SEO-Route-Policy / X-SEO-Lifecycle / X-SEO-Experiment）：
 *     方便爬虫日志、CDN 日志与 curl 验收直接关联页面渲染方式与实验分桶。
 */
export function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const normalized = normalizeSeoPath(pathname);

  if (normalized === "/seo-render" || normalized.startsWith("/seo-render/")) {
    return new NextResponse("404 Not Found", { status: 404 });
  }

  const lifecycle = getLifecycleRule(normalized);
  if (lifecycle?.status === "redirect" && lifecycle.redirectTo) {
    const targetUrl = req.nextUrl.clone();
    targetUrl.pathname = lifecycle.redirectTo;
    return NextResponse.redirect(targetUrl, 308);
  }

  if (normalized !== pathname) {
    const url = req.nextUrl.clone();
    url.pathname = normalized;
    return NextResponse.redirect(url, 308);
  }

  if (lifecycle?.status === "offline_404" || lifecycle?.status === "offline_410") {
    const status = lifecycle.status === "offline_410" ? 410 : 404;
    return new NextResponse(
      status === 410 ? "410 Gone" : "404 Not Found",
      {
        status,
        headers: {
          "Content-Type": "text/plain; charset=utf-8",
          "X-Robots-Tag": "noindex",
          "X-SEO-Lifecycle": lifecycle.status,
        },
      },
    );
  }

  const keywordSlug = getKeywordSlug(normalized);
  const keywordMode = keywordSlug ? getKeywordRenderMode(keywordSlug) : undefined;
  // 用当前词的策略分流。直接请求内部 URL 仍由上面的 404 规则拦截。
  const dest = req.nextUrl.clone();
  dest.pathname = normalized.replace(/^\/w\//, "/seo-render/keyword/");
  const res = keywordMode === "SSR" ? NextResponse.rewrite(dest) : NextResponse.next();
  res.headers.set("X-SEO-Lifecycle", lifecycle?.status ?? "online");

  const policy = inferRoutePolicy(normalized);
  if (policy) {
    res.headers.set("X-SEO-Render-Mode", policy.config.mode);
    res.headers.set("X-SEO-Cdn-Policy", policy.config.cdnCacheControl);
  }

  if (keywordSlug && keywordMode) {
    const exp = getKeywordExperiment(keywordSlug);
    res.headers.set("X-SEO-Render-Mode", keywordMode);
    if (keywordMode === "SSR") res.headers.set("X-SEO-Cdn-Policy", "private, no-store");
    res.headers.set("X-SEO-Experiment", exp.headerTag);
  }

  return res;
}

export const config = {
  matcher: [
    "/",
    "/s/:path*",
    "/w/:path*",
    "/wholesale/:path*",
    "/seo-render/:path*",
    "/c/:path*",
    "/p/:path*",
    "/store/:path*",
    "/blog/:path*",
    "/wiki/:path*",
    "/directory/:path*",
  ],
};
