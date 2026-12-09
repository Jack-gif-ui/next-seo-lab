import type { BlogPost, WikiTerm } from "./types";

/**
 * 【SEO owner ★★★★】内容漏斗（Blog 导购 + Wiki 百科）
 * 真实大站（含跨境平台站）并非只有商品页，而是通过：
 *   TOFU Wiki (/wiki/[slug])  ──▶ 承接术语与原理类搜索
 *   MOFU Blog (/blog/[slug])  ──▶ 承接 “best ... / vs ...” 评测对比流量
 *   商品集合页 (/w) 和详情页 (/p) ──▶ 承接浏览与比较需求
 */

export const blogPosts: BlogPost[] = [
  {
    slug: "best-65w-100w-gan-chargers-buying-guide",
    title: "Best 65W & 100W GaN Chargers in 2026: Buying Guide",
    excerpt:
      "How to pick the right Gallium Nitride USB-C charger for laptops and phones, avoid port-throttling traps and match E-Marker cables.",
    author: "VoltCore Lab Editorial",
    category: "consumer-electronics/chargers-cables",
    readingMinutes: 5,
    publishedAt: "2026-11-18T09:00:00.000Z",
    updatedAt: "2026-12-04T11:00:00.000Z",
    sections: [
      {
        heading: "Why GaN Replaced Traditional Silicon Bricks",
        body: "Gallium Nitride switches faster with lower heat dissipation than legacy silicon MOSFETs, shrinking a 65W laptop power brick into the footprint of an old 20W phone adapter.",
      },
      {
        heading: "Single-Port Peak vs Multi-Port Power Splitting",
        body: "Always check multi-port load tables before buying. A 65W 3-port brick typically drops its primary USB-C port to 45W when a phone is plugged into the second port, leaving 18W–20W for accessories.",
      },
      {
        heading: "Don't Bottleneck a 100W Charger with a 60W Cable",
        body: "Any USB-C charge above 60W (20V/3A) requires an E-Marker chip inside the cable. Pairing a 100W GaN brick with a generic 3A cord caps your laptop at 60W.",
      },
    ],
    recommendedProductIds: ["1005", "1012", "1003", "1009"],
    relatedKeywords: ["gan-charger", "fast-charger", "usb-c-cable"],
    relatedWikiSlugs: ["gan-technology", "usb-c-pd"],
  },
  {
    slug: "qi2-vs-magsafe-wireless-charging-explained",
    title: "Qi2 vs MagSafe: Which Wireless Charger Should You Buy?",
    excerpt:
      "Qi2 brings Apple-grade 15W magnetic alignment to the open ecosystem—here is when to pick Qi2 pads, cooling pucks or 3-in-1 travel stands.",
    author: "Hardware Review Desk",
    category: "consumer-electronics/wireless-magsafe",
    readingMinutes: 4,
    publishedAt: "2026-11-22T10:00:00.000Z",
    updatedAt: "2026-12-05T08:00:00.000Z",
    sections: [
      {
        heading: "Magnetic Alignment Fixes Wireless Efficiency Loss",
        body: "Misaligned coils waste up to 35% energy as heat. Both MagSafe and Qi2 use a Magnetic Power Profile ring to lock transmitting and receiving coils dead-center.",
      },
      {
        heading: "Thermal Throttling Matters More Than Peak Wattage",
        body: "Standard 15W pads slow down after 12 minutes once battery temperature crosses 38°C. Active Peltier cooling chargers maintain full speed during gaming or navigation.",
      },
    ],
    recommendedProductIds: ["1001", "1011", "1004", "1006"],
    relatedKeywords: ["wireless-charger", "magsafe"],
    relatedWikiSlugs: ["qi2-wireless-charging", "magsafe-magnetic-standard"],
  },
  {
    slug: "ergonomic-home-office-desk-setup-checklist",
    title: "Ergonomic Home Office Setup Checklist: Stands, Lighting & Glare",
    excerpt:
      "Three affordable upgrades—eye-level laptop risers, asymmetric monitor light bars and wrist alignment—that fix neck strain on a budget.",
    author: "Workspace Ergonomics Team",
    category: "home-office/desk-setup",
    readingMinutes: 4,
    publishedAt: "2026-11-25T14:00:00.000Z",
    updatedAt: "2026-12-02T17:15:00.000Z",
    sections: [
      {
        heading: "Eye-Level Top Bezel Rule",
        body: "Position the top third of your laptop display at eye height using a rigid aluminum riser, and pair it with an external keyboard so your wrists stay neutral.",
      },
      {
        heading: "Why Asymmetric Light Bars Beat Overhead Lamps",
        body: "Asymmetric optics project light forward onto your keyboard and notebook while keeping zero direct reflection off matte or glossy monitors.",
      },
    ],
    recommendedProductIds: ["2005", "2002", "2006", "2001"],
    relatedKeywords: ["laptop-stand", "desk-lamp"],
    relatedWikiSlugs: ["high-cri-desk-lighting"],
  },
  {
    slug: "usb-c-cable-wattage-guide-60w-100w-240w",
    title: "USB-C Cable Wattage Guide: 60W vs 100W vs 240W EPR",
    excerpt:
      "Why USB-C cables look identical on the outside yet charge at completely different speeds—and how to spot E-Marker PD 3.1 cables.",
    author: "VoltCore Lab Editorial",
    category: "consumer-electronics/chargers-cables",
    readingMinutes: 3,
    publishedAt: "2026-11-29T08:00:00.000Z",
    updatedAt: "2026-12-01T17:00:00.000Z",
    sections: [
      {
        heading: "The 3A vs 5A Current Divide",
        body: "Standard USB-C cords top out at 20V × 3A (60W). Reaching 100W (20V × 5A) or 240W PD 3.1 Extended Power Range (48V × 5A) requires thicker copper gauges and an E-Marker handshake chip.",
      },
    ],
    recommendedProductIds: ["1003", "1009", "1005"],
    relatedKeywords: ["usb-c-cable", "fast-charger", "gan-charger"],
    relatedWikiSlugs: ["usb-c-pd", "gan-technology"],
  },
  {
    slug: "wireless-charger-slow-troubleshooting",
    title: "Why Is My Wireless Charger Slow? A 5-Step Checklist",
    excerpt:
      "Check coil alignment, your case, the power adapter, device compatibility and temperature before replacing a slow wireless charger.",
    author: "AliLab Editorial",
    category: "consumer-electronics/wireless-magsafe",
    readingMinutes: 3,
    publishedAt: "2026-12-09T08:00:00.000Z",
    updatedAt: "2026-12-09T08:00:00.000Z",
    sections: [
      {
        heading: "1. Center the phone on the charging surface",
        body: "Set the phone flat on the pad or seat it against the stand and check for a steady charging indicator. If it starts and stops, reposition it before changing anything else. A compatible magnetic charger can make the position repeatable, especially on a stand or when you put the phone down in the dark.",
      },
      {
        heading: "2. Test once with the case and wallet removed",
        body: "Remove any wallet or detachable grip and test the phone without its case. A thick case can increase the gap between the coils, and some cases prevent the phone from sitting flat. If the bare phone charges consistently, try a case that the charger and phone makers identify as compatible.",
      },
      {
        heading: "3. Check the power adapter and cable feeding the pad",
        body: "Read the charger's input requirements and compare them with the adapter and cable in use. A multi-port adapter can offer less power to the pad while another device is connected. Test with the recommended adapter on its own, then connect the other devices one at a time.",
      },
      {
        heading: "4. Compare the rating for your exact phone",
        body: "Look up the phone and charger models together. The peak wattage printed on a charger describes a supported pairing under suitable conditions. If a listing gives different output ratings for different devices, use the rating for the phone you own when comparing chargers.",
      },
      {
        heading: "5. Repeat the test under similar conditions",
        body: "Compare two short charging sessions from a similar battery percentage with the screen off. Give a warm phone time to cool before repeating the test. If charging is steady in one position but repeatedly drops in your usual position, prioritize a pad or stand that holds the phone securely where you need it.",
      },
    ],
    recommendedProductIds: ["1001", "1004", "1011"],
    relatedKeywords: ["wireless-charger", "magsafe"],
    relatedWikiSlugs: ["wireless-charging-coil-alignment", "qi2-wireless-charging"],
    sources: [
      { label: "Apple Support: Wireless charging on iPhone", url: "https://support.apple.com/en-gb/108377" },
      { label: "Apple Support: MagSafe Charger setup and power requirements", url: "https://support.apple.com/en-us/105047" },
      { label: "Wireless Power Consortium: Qi wireless charging", url: "https://www.wirelesspowerconsortium.com/standards/qi-wireless-charging/" },
    ],
  },
  {
    slug: "usb-c-charger-wattage-sharing",
    title: "USB-C Charger Wattage Sharing: How to Read Port Ratings",
    excerpt:
      "Learn to read a USB-C charger's power allocation table and choose a port combination that meets the needs of your laptop, phone and accessories.",
    author: "AliLab Editorial",
    category: "consumer-electronics/chargers-cables",
    readingMinutes: 3,
    publishedAt: "2026-12-09T08:00:00.000Z",
    updatedAt: "2026-12-09T08:00:00.000Z",
    sections: [
      {
        heading: "Identify the power you need at the same time",
        body: "Start with the devices you usually charge together. Note the adapter your laptop maker recommends and which of your devices need fast charging. If you charge a laptop while working, check the allocation for the laptop with every port you expect to use occupied.",
      },
      {
        heading: "Read the row for your exact combination of ports",
        body: "Look for entries such as USB-C1 only, USB-C1 plus USB-C2, or USB-C1 plus USB-A. As an illustration, a 65W charger might advertise 65W on C1 alone and show 45W plus 20W with C1 and C2 in use. In that configuration, evaluate the laptop against the 45W figure.",
      },
      {
        heading: "Check which port gets priority",
        body: "Put the highest-demand device on the port with the larger allowance in the table. The distribution can depend on the devices as well as the occupied ports. Apple's 35W dual-port model, for example, can allocate 17.5W per device for certain pairings and 27.5W plus 7.5W for others.",
      },
      {
        heading: "Match the cable and charging protocol",
        body: "Check that the cable and the device support the mode shown for that port. USB Power Delivery negotiates an available power level between the source and the device, so a port's maximum rating is a starting point for comparison. Compare listings using the same device and port combination.",
      },
    ],
    recommendedProductIds: ["1005", "1012", "1013"],
    relatedKeywords: ["gan-charger", "fast-charger", "usb-c-cable"],
    relatedWikiSlugs: ["usb-c-charger-power-budget", "usb-c-pd"],
    sources: [
      { label: "USB-IF: USB Power Delivery overview", url: "https://usb.org/usb-charger-pd" },
      { label: "Apple Support: Power allocation on the 35W dual-port adapter", url: "https://support.apple.com/en-euro/111805" },
    ],
  },
];

export const wikiTerms: WikiTerm[] = [
  {
    slug: "gan-technology",
    term: "GaN (Gallium Nitride) Charging",
    shortDefinition:
      "Gallium Nitride (GaN) is a wide-bandgap semiconductor material used in modern power adapters that conducts higher voltages with less heat and smaller transformers than silicon.",
    category: "consumer-electronics/chargers-cables",
    updatedAt: "2026-12-03T12:00:00.000Z",
    details: [
      "Compared with traditional silicon chargers, GaN transistors switch at higher frequencies, allowing engineers to shrink inductors and capacitors inside the power brick.",
      "This higher electrical efficiency (often 92%+) makes 65W and 100W multi-port travel chargers practical without overheating.",
    ],
    faqs: [
      {
        question: "Is a GaN charger safe for phones that only need 20W?",
        answer:
          "Yes. Through USB Power Delivery negotiation, a 65W or 100W GaN charger only supplies the voltage and current requested by your phone.",
      },
      {
        question: "Why do multi-port GaN chargers briefly disconnect when plugging in a second cable?",
        answer:
          "The controller resets power negotiation across ports for ~1 second to safely reallocate wattage profiles (e.g., shifting 65W single-port to 45W + 20W).",
      },
    ],
    relatedKeywords: ["gan-charger", "fast-charger"],
    relatedBlogSlugs: ["best-65w-100w-gan-chargers-buying-guide"],
    relatedProductIds: ["1005", "1012", "1013"],
  },
  {
    slug: "usb-c-pd",
    term: "USB-C Power Delivery (USB PD & PPS)",
    shortDefinition:
      "USB Power Delivery (USB PD) is a universal fast-charging protocol over USB-C that dynamically negotiates voltages from 5V up to 48V (240W under PD 3.1 EPR).",
    category: "consumer-electronics/chargers-cables",
    updatedAt: "2026-12-01T16:00:00.000Z",
    details: [
      "PD 3.0 handles up to 100W (20V/5A), while PD 3.1 Extended Power Range (EPR) scales to 140W, 180W and 240W for gaming laptops and workstations.",
      "Programmable Power Supply (PPS) lets the phone adjust voltage in fine 20mV steps to minimize conversion heat inside the handset.",
    ],
    faqs: [
      {
        question: "What is an E-Marker chip in a USB-C cable?",
        answer:
          "An electronically marked chip embedded in the connector that tells the charger the cable safely supports 5A current (100W or 240W).",
      },
    ],
    relatedKeywords: ["usb-c-cable", "fast-charger", "gan-charger"],
    relatedBlogSlugs: [
      "usb-c-cable-wattage-guide-60w-100w-240w",
      "best-65w-100w-gan-chargers-buying-guide",
    ],
    relatedProductIds: ["1003", "1009", "1010"],
  },
  {
    slug: "qi2-wireless-charging",
    term: "Qi2 Wireless Charging Standard",
    shortDefinition:
      "Qi2 is the Wireless Power Consortium's next-generation inductive standard featuring Magnetic Power Profile (MPP) alignment for 15W fast charging across iOS and Android devices.",
    category: "consumer-electronics/wireless-magsafe",
    updatedAt: "2026-12-05T07:30:00.000Z",
    details: [
      "Developed with Apple's MagSafe coil geometry as its baseline, Qi2 solves coil-alignment heat loss that plagued 5W–7.5W legacy Qi pads.",
      "Certified Qi2 transmitters include mandatory foreign-object detection and thermal safety cutoffs.",
    ],
    faqs: [
      {
        question: "Does Qi2 work with MagSafe iPhones?",
        answer:
          "Yes, iPhone 12 through iPhone 16 series with iOS 17.4+ support 15W magnetic charging on Qi2 certified chargers.",
      },
    ],
    relatedKeywords: ["wireless-charger", "magsafe"],
    relatedBlogSlugs: ["qi2-vs-magsafe-wireless-charging-explained"],
    relatedProductIds: ["1001", "1006", "1011"],
  },
  {
    slug: "magsafe-magnetic-standard",
    term: "MagSafe Magnetic Accessory Ecosystem",
    shortDefinition:
      "MagSafe integrates an N52 magnet ring around the wireless charging coil to snap chargers, wallets, battery packs and car mounts precisely onto the back of a smartphone.",
    category: "consumer-electronics/wireless-magsafe",
    updatedAt: "2026-11-30T09:10:00.000Z",
    details: [
      "Beyond wireless power alignment, the standardized magnetic ring supports mechanical accessories such as car vent mounts and slim card wallets.",
    ],
    faqs: [
      {
        question: "Do I need a MagSafe case for magnetic car mounts?",
        answer:
          "Standard thick non-magnetic cases weaken magnetic pull; using a bare phone or a case with an embedded magnet ring is recommended for bumpy roads.",
      },
    ],
    relatedKeywords: ["magsafe", "wireless-charger"],
    relatedBlogSlugs: ["qi2-vs-magsafe-wireless-charging-explained"],
    relatedProductIds: ["1001", "1004", "1007", "1008"],
  },
  {
    slug: "high-cri-desk-lighting",
    term: "High CRI (Ra>95) & Asymmetric Optics",
    shortDefinition:
      "Color Rendering Index (CRI / Ra) measures how accurately a light source reveals object colors compared with natural sunlight, while asymmetric optics keep desk light off computer monitors.",
    category: "home-office/lighting-accessories",
    updatedAt: "2026-12-02T17:00:00.000Z",
    details: [
      "Office lamps rated Ra>95 reduce eye fatigue during long reading and color-sensitive design sessions.",
    ],
    faqs: [
      {
        question: "What color temperature is best for focused work?",
        answer:
          "4000K–5000K neutral white supports daytime focus, while 2700K–3000K warm light helps wind down in the evening.",
      },
    ],
    relatedKeywords: ["desk-lamp", "laptop-stand"],
    relatedBlogSlugs: ["ergonomic-home-office-desk-setup-checklist"],
    relatedProductIds: ["2001", "2006", "2007"],
  },
  {
    slug: "wireless-charging-coil-alignment",
    term: "Wireless Charging Coil Alignment",
    shortDefinition:
      "Wireless charging coil alignment is the positioning of a charger's transmitting coil relative to the receiving coil inside a device. Proper alignment helps transfer power reliably and efficiently.",
    category: "consumer-electronics/wireless-magsafe",
    updatedAt: "2026-12-09T08:00:00.000Z",
    details: [
      "A wireless charger creates a magnetic field through its transmitting coil. The receiving coil in the phone draws power from that field. The best position can differ between phones and chargers, so use the placement guide or charging marks provided by the manufacturer.",
      "Compatible magnetic systems use magnets to hold the charging coils in position. On a flat pad, placement depends on how you set down the phone. On a stand, the ledge height also matters because it determines how high the phone sits against the charging surface.",
    ],
    faqs: [
      {
        question: "How can I tell if the phone is aligned?",
        answer: "Look for a steady charging indicator. If charging repeatedly starts and stops as you move the phone, reposition it using the charger maker's placement guide and test again.",
      },
      {
        question: "Can a phone case affect coil alignment?",
        answer: "A case can change how the phone sits on the charger or increase the distance between the coils. Test without the case to see whether the case is contributing to the problem.",
      },
    ],
    relatedKeywords: ["wireless-charger", "magsafe"],
    relatedBlogSlugs: ["wireless-charger-slow-troubleshooting", "qi2-vs-magsafe-wireless-charging-explained"],
    relatedProductIds: ["1001", "1004", "1011"],
    sources: [
      { label: "Wireless Power Consortium: Qi wireless charging", url: "https://www.wirelesspowerconsortium.com/standards/qi-wireless-charging/" },
      { label: "Apple Support: Positioning an iPhone on a wireless charger", url: "https://support.apple.com/en-gb/108377" },
    ],
  },
  {
    slug: "usb-c-charger-power-budget",
    term: "USB-C Charger Power Budget",
    shortDefinition:
      "A USB-C charger's power budget is the output power it can distribute across its ports. A power allocation table shows the maximum available to each port for supported combinations of devices.",
    category: "consumer-electronics/chargers-cables",
    updatedAt: "2026-12-09T08:00:00.000Z",
    details: [
      "Product specifications may state a total output, a maximum for one port, and separate allocations for several ports in use. Compare the allocation row that matches the devices you will charge together. For example, a table entry of 45W plus 20W describes two separate port allowances.",
      "When using USB Power Delivery, each connected device negotiates with its source port. The available allocation, cable capability and device support all affect the power a device can receive.",
    ],
    faqs: [
      {
        question: "Is power always shared equally between two USB-C ports?",
        answer: "The split depends on the charger model and, on some chargers, the connected devices. Use the manufacturer's simultaneous charging table to check the port combination you plan to use.",
      },
      {
        question: "Can the same port offer different power when a second device is connected?",
        answer: "Yes. Look up the maximum for that port in both single-port and multi-port operation. The charger may give the second port part of the available output.",
      },
    ],
    relatedKeywords: ["gan-charger", "fast-charger", "usb-c-cable"],
    relatedBlogSlugs: ["usb-c-charger-wattage-sharing", "best-65w-100w-gan-chargers-buying-guide"],
    relatedProductIds: ["1005", "1012", "1013"],
    sources: [
      { label: "USB-IF: USB Power Delivery overview", url: "https://usb.org/usb-charger-pd" },
      { label: "Apple Support: Example of dual-port power allocation", url: "https://support.apple.com/en-euro/111805" },
    ],
  },
];
