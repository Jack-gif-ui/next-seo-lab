export { default, generateMetadata } from "@/seo/keyword-page";

// src/proxy.ts 只把配置为 SSR 的公开词页请求改写到这个入口。
export const dynamic = "force-dynamic";


//★ SSR 内部渲染入口