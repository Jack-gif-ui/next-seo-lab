import type { Category } from "./types";

/**
 * 仿速卖通（AliExpress）两级类目树：L1 一级大类 + L2 二级子类
 * - L1 承接行业大词（如 Consumer Electronics），并向下分发权重给 L2 子类
 * - L2 承接细分品类词（如 Chargers & Cables），同时通过面包屑回传权重给 L1
 */
export const categories: Category[] = [
  // L1 大类
  {
    slug: "consumer-electronics",
    name: "Consumer Electronics",
    description: "Chargers, cables, MagSafe docks and everyday mobile power gear at factory-direct prices.",
    imageSlug: "consumer-electronics",
    updatedAt: "2026-11-28T08:00:00.000Z",
  },
  {
    slug: "home-office",
    name: "Home & Office",
    description: "Ergonomic laptop stands, LED desk lamps and workspace organizers built for productivity.",
    imageSlug: "home-office",
    updatedAt: "2026-11-25T10:30:00.000Z",
  },
  {
    slug: "sports-outdoor",
    name: "Sports & Outdoor",
    description: "Ultralight camping tents, lanterns and hydration gear for trail and travel.",
    imageSlug: "sports-outdoor",
    updatedAt: "2026-11-20T09:15:00.000Z",
  },

  // L2 子类
  {
    slug: "consumer-electronics/chargers-cables",
    name: "Chargers & Cables",
    description: "65W–100W GaN wall chargers, PD adapters and braided USB-C fast charging cables.",
    parentSlug: "consumer-electronics",
    imageSlug: "phone-accessories",
    updatedAt: "2026-12-01T12:00:00.000Z",
  },
  {
    slug: "consumer-electronics/wireless-magsafe",
    name: "Wireless & MagSafe",
    description: "Qi2 wireless pads, 3-in-1 magnetic charging stations and MagSafe car mounts.",
    parentSlug: "consumer-electronics",
    imageSlug: "phone-accessories",
    updatedAt: "2026-12-02T09:00:00.000Z",
  },
  {
    slug: "consumer-electronics/phone-mounts-stands",
    name: "Phone Mounts & Stands",
    description: "Foldable desktop phone stands and magnetic travel holders.",
    parentSlug: "consumer-electronics",
    imageSlug: "phone-accessories",
    updatedAt: "2026-11-18T14:20:00.000Z",
  },
  {
    slug: "home-office/desk-setup",
    name: "Desk Setup & Stands",
    description: "Aluminum laptop risers, adjustable stands and ergonomic wrist-rest accessories.",
    parentSlug: "home-office",
    imageSlug: "home-office",
    updatedAt: "2026-11-29T16:40:00.000Z",
  },
  {
    slug: "home-office/lighting-accessories",
    name: "Lighting & Accessories",
    description: "Smart LED desk lamps with integrated wireless charging and USB hubs.",
    parentSlug: "home-office",
    imageSlug: "home-office",
    updatedAt: "2026-11-22T11:10:00.000Z",
  },
  {
    slug: "sports-outdoor/camping-hiking",
    name: "Camping & Hiking",
    description: "Compact tents, rechargeable camping lanterns and collapsible bottles.",
    parentSlug: "sports-outdoor",
    imageSlug: "outdoor",
    updatedAt: "2026-11-15T07:45:00.000Z",
  },
];
