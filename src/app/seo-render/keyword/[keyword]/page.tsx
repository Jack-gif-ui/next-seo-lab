export { default, generateMetadata } from "@/seo/keyword-page";

// Next.js rewrite 只把配置为 SSR 的公开词页请求改写到这个入口。
export const dynamic = "force-dynamic";
