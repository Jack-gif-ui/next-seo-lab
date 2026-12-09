import type { Keyword } from "./types";

/**
 * 【SEO owner ★★★】精选关键词需求表（10 个程序化落地页词）
 *  - 前 7 个词匹配商品数 >= 3（MIN_PRODUCTS_TO_INDEX），属于可索引达标页（进 sitemap + 获站内导流）
 *  - 后 3 个词（phone-stand: 1品、camping-tent: 1品、water-bottle: 2品）故意不达标：
 *    页面正常可访问，但输出 noindex, follow、被排除出 sitemap，且站内导航不给导流链接。
 */
export const keywords: Keyword[] = [
  {
    slug: "wireless-charger",
    label: "Wireless Charger",
    monthlySearches: 301000,
    intent: "transactional",
    category: "consumer-electronics/wireless-magsafe",
    intro: "Compare 15W Qi2 pads, magnetic pucks, 3-in-1 travel docks and wireless-charging desk lamps.",
    updatedAt: "2026-12-05T07:30:00.000Z",
  },
  {
    slug: "usb-c-cable",
    label: "USB-C Cable",
    monthlySearches: 201000,
    intent: "transactional",
    category: "consumer-electronics/chargers-cables",
    intro: "Shop braided 100W and 240W USB-C PD cables built for laptops, tablets and fast phone charging.",
    updatedAt: "2026-12-04T11:00:00.000Z",
  },
  {
    slug: "fast-charger",
    label: "Fast Charger",
    monthlySearches: 135000,
    intent: "transactional",
    category: "consumer-electronics/chargers-cables",
    intro: "Factory-direct USB-C PD and GaN wall chargers from compact 20W cubes to 100W multi-port hubs.",
    updatedAt: "2026-12-04T11:00:00.000Z",
  },
  {
    slug: "laptop-stand",
    label: "Laptop Stand",
    monthlySearches: 110000,
    intent: "transactional",
    category: "home-office/desk-setup",
    intro: "Raise your screen to eye level with CNC aluminum risers, adjustable stands and foldable lap trays.",
    updatedAt: "2026-12-01T14:00:00.000Z",
  },
  {
    slug: "magsafe",
    label: "MagSafe Accessories",
    monthlySearches: 90500,
    intent: "transactional",
    category: "consumer-electronics/wireless-magsafe",
    intro: "Snap-on N52 magnetic chargers, car vent mounts, card wallets and active-cooling pucks.",
    updatedAt: "2026-12-04T09:30:00.000Z",
  },
  {
    slug: "gan-charger",
    label: "GaN Charger",
    monthlySearches: 74000,
    intent: "commercial",
    category: "consumer-electronics/chargers-cables",
    intro: "High-efficiency Gallium Nitride power bricks delivering 45W to 100W in pocket-sized adapters.",
    updatedAt: "2026-12-04T11:00:00.000Z",
  },
  {
    slug: "desk-lamp",
    label: "LED Desk Lamp",
    monthlySearches: 60500,
    intent: "transactional",
    category: "home-office/lighting-accessories",
    intro: "Eye-care monitor light bars, wireless-charging base lamps and swing-arm architect clamp lamps.",
    updatedAt: "2026-12-02T17:00:00.000Z",
  },
  // ↓ 供给达标（3 个商品），但被 SEO 运营配置表人工设为 noindex（用于演示运营灰测/人工压索引）
  {
    slug: "travel-adapter",
    label: "Travel Adapter",
    monthlySearches: 88000,
    intent: "transactional",
    category: "consumer-electronics/chargers-cables",
    intro: "Compact foldable travel chargers and multi-port GaN adapters for international trips.",
    updatedAt: "2026-12-04T12:00:00.000Z",
  },
  // ↓ 已下线/合并演示词（具体 HTTP 308/404/410 行为由 seo-config-db.ts 的上下线配置表控制）
  {
    slug: "qi-charger",
    label: "Qi Wireless Charger",
    monthlySearches: 33100,
    intent: "transactional",
    category: "consumer-electronics/wireless-magsafe",
    intro: "Merged into Wireless Charger canonical landing page.",
    updatedAt: "2026-12-01T08:00:00.000Z",
  },
  {
    slug: "bluetooth-speaker",
    label: "Bluetooth Speaker",
    monthlySearches: 22000,
    intent: "transactional",
    category: "consumer-electronics/wireless-magsafe",
    intro: "Temporarily offline category keyword (demo 404).",
    updatedAt: "2026-11-25T08:00:00.000Z",
  },
  {
    slug: "micro-usb-cable",
    label: "Micro USB Cable",
    monthlySearches: 12000,
    intent: "transactional",
    category: "consumer-electronics/chargers-cables",
    intro: "Legacy obsolete keyword permanently retired (demo 410 Gone).",
    updatedAt: "2026-11-10T08:00:00.000Z",
  },
  // ↓ 故意设置的“薄页”样本（商品数 < 3），用于验证自动 noindex + sitemap 剔除 + 内链隔离
  {
    slug: "phone-stand",
    label: "Phone Stand",
    monthlySearches: 165000,
    intent: "transactional",
    category: "consumer-electronics/phone-mounts-stands",
    intro: "Foldable aluminum desktop phone holders (currently thin inventory: 1 SKU).",
    updatedAt: "2026-11-26T10:00:00.000Z",
  },
  {
    slug: "camping-tent",
    label: "Camping Tent",
    monthlySearches: 74000,
    intent: "transactional",
    category: "sports-outdoor/camping-hiking",
    intro: "Ultralight backpacking shelters (currently thin inventory: 1 SKU).",
    updatedAt: "2026-11-20T08:00:00.000Z",
  },
  {
    slug: "water-bottle",
    label: "Hiking Water Bottle",
    monthlySearches: 49500,
    intent: "transactional",
    category: "sports-outdoor/camping-hiking",
    intro: "Packable silicone and titanium trail bottles (currently thin inventory: 2 SKUs < 3).",
    updatedAt: "2026-11-16T11:00:00.000Z",
  },
];
