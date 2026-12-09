import { getPrerenderedKeywordSlugs } from "@/seo/engine";
import { keywordSegment } from "@/lib/keyword-url";

export { default, generateMetadata } from "@/seo/keyword-page";

// Next.js 在编译时读取这两个字面量。每个词的预生成范围由配置选出。
export const revalidate = 3600;
export const dynamicParams = true;

export function generateStaticParams() {
  return getPrerenderedKeywordSlugs().map((slug) => ({ keyword: keywordSegment(slug) }));
}
