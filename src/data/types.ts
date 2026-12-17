/**
 * 【SEO owner ★★★】全站核心领域模型
 * 模拟跨境平台型电商（速卖通 AliExpress）的实体关系：
 *   L1/L2 类目树 (Category) ──▶ 承接宽泛词与层级面包屑
 *   店铺 (Store)            ──▶ 卖家页面（同样受质量门槛控制，防空店铺垃圾索引）
 *   商品 (Product)          ──▶ 供给侧核心（含 id-slug 规范化、库存、折扣与真实 updatedAt）
 *   关键词 (Keyword)        ──▶ 需求侧精选表（搜索集合页 /w/wholesale-关键词.html）
 *   内容漏斗 (Blog / Wiki)  ──▶ TOFU 科普百科 & MOFU 评测导购，向 BOFU 落地页导流权重
 */

export type Category = {
  /** URL 路径片段，支持 L1（"consumer-electronics"）与 L2（"consumer-electronics/chargers-cables"） */
  slug: string;
  name: string;
  description: string;
  /** 仅 L2 类目存在 parentSlug */
  parentSlug?: string;
  /** 对应 public/img/{imageSlug}.svg */
  imageSlug: string;
  updatedAt: string;
};

export type Store = {
  slug: string;
  name: string;
  tagline: string;
  verified: boolean;
  positiveFeedbackPct: number;
  followers: number;
  country: string;
  updatedAt: string;
};

export type Product = {
  id: string;
  /** 语义化短路径，最终商品规范 URL 为 /p/${id}-${slug} */
  slug: string;
  title: string;
  brand: string;
  price: number;
  originalPrice?: number;
  currency: "USD";
  /** 归属 L2 类目 slug（如 "consumer-electronics/wireless-magsafe"） */
  category: string;
  /** 归属 L1 大类 slug，用于图片与顶层归类 */
  rootCategory: string;
  storeSlug: string;
  tags: string[];
  rating: number;
  reviews: number;
  ordersCount: number;
  inStock: boolean;
  specs: string[];
  updatedAt: string;
};

export type Keyword = {
  slug: string;
  label: string;
  monthlySearches: number;
  intent: "transactional" | "commercial";
  /** 主归属类目（用于面包屑与主类目页汇总），实际商品召回允许跨类目通过 tags 聚合 */
  category: string;
  intro: string;
  /** 商品列表上下的正文。旧词没有这两个字段时，顶部沿用 intro，底部留空。 */
  topDesc?: string;
  bottomDesc?: string;
  updatedAt: string;
};

export type BlogSection = {
  heading: string;
  body: string;
};

export type ContentSource = {
  label: string;
  url: string;
};

export type BlogPost = {
  slug: string;
  title: string;
  excerpt: string;
  author: string;
  category: string;
  readingMinutes: number;
  publishedAt: string;
  updatedAt: string;
  sections: BlogSection[];
  recommendedProductIds: string[];
  relatedKeywords: string[];
  relatedWikiSlugs: string[];
  sources?: ContentSource[];
};

export type WikiFaq = {
  question: string;
  answer: string;
};

export type WikiTerm = {
  slug: string;
  term: string;
  shortDefinition: string;
  category: string;
  updatedAt: string;
  details: string[];
  faqs: WikiFaq[];
  relatedKeywords: string[];
  relatedBlogSlugs: string[];
  relatedProductIds: string[];
  sources?: ContentSource[];
};
