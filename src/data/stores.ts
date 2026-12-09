import type { Store } from "./types";

/**
 * 仿速卖通（AliExpress）卖家店铺实体
 * 注意：平台型站点大量低活/空壳店铺不能无脑放进索引，同样受 MIN_STORE_PRODUCTS_TO_INDEX 约束：
 *  - novagadget-outlet 仅有 1 个商品（< 2），因此输出 noindex 且不进入店铺 sitemap。
 */
export const stores: Store[] = [
  {
    slug: "voltcore-official",
    name: "VoltCore Official Store",
    tagline: "Factory-direct GaN fast chargers, Qi2 pads and certified USB-C cables.",
    verified: true,
    positiveFeedbackPct: 98.6,
    followers: 48200,
    country: "CN",
    updatedAt: "2026-12-03T08:00:00.000Z",
  },
  {
    slug: "deskcraft-direct",
    name: "DeskCraft Direct Store",
    tagline: "Precision aluminum stands, LED workspace lighting and ergonomic desk gear.",
    verified: true,
    positiveFeedbackPct: 97.4,
    followers: 19500,
    country: "CN",
    updatedAt: "2026-11-30T14:00:00.000Z",
  },
  {
    slug: "trailpeak-gear",
    name: "TrailPeak Outdoor Store",
    tagline: "Ultralight shelters, lanterns and packable hydration gear for campers.",
    verified: false,
    positiveFeedbackPct: 96.1,
    followers: 6400,
    country: "CN",
    updatedAt: "2026-11-21T10:00:00.000Z",
  },
  {
    slug: "novagadget-outlet",
    name: "NovaGadget Outlet",
    tagline: "New merchant clearance store (thin catalog demo: only 1 SKU).",
    verified: false,
    positiveFeedbackPct: 92.0,
    followers: 120,
    country: "CN",
    updatedAt: "2026-11-10T08:00:00.000Z",
  },
];
