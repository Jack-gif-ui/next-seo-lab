// 后台与落地页共用同一份词库、策略和盘点逻辑。
import { z } from "zod";
import { defaults, settings, type Settings } from "@/data/seo-config-db";
import { keywords } from "@/data/keywords";
import { getKeywordExperiment, keywordBodyDefaults, keywordVariables } from "@/seo/engine";
import { SITE_NAME } from "@/lib/site";
import { products } from "@/data/products";
import { categories } from "@/data/categories";
import { blogPosts, wikiTerms } from "@/data/content";
import { keywordPath } from "@/lib/keyword-url";
import { readSeoInventoryReport } from "@/data/catalog-repository";
import { isDeepStrictEqual } from "node:util";

const slugs = new Set(keywords.map((k) => k.slug));
const urls = new Set(keywords.map((k) => keywordPath(k.slug)));
const targets = [
  ...keywords.map((k) => ({ url: keywordPath(k.slug), label: k.label })),
  ...categories.map((c) => ({ url: "/c/" + c.slug, label: "分类 · " + c.name })),
  ...blogPosts.map((p) => ({ url: "/blog/" + p.slug, label: "Blog · " + p.title })),
  ...wikiTerms.map((t) => ({ url: "/wiki/" + t.slug, label: "Wiki · " + t.term })),
];

const text = z.string().trim().min(1, "请填写内容").max(2000);
const slug = z.string().refine((s) => slugs.has(s), "词库中没有这个关键词");
const path = z.string().refine((s) => urls.has(s), "请选择有效的关键词页");
const target = z.string().refine((s) => targets.some((t) => t.url === s), "目标链接不在站内页面清单中");
const amount = z.int().min(0).max(100);
const style = z.enum(["exact", "with_count", "with_price"]);
const template = text.refine(
  (s) =>
    !/[{}]/.test(s.replace(/\{(label|labelLower|count|inStockCount|minPrice|intro|brandList|topDesc|bottomDesc)\}/g, "")),
  "模板变量无效，请使用页面上列出的变量",
);
const copy = z.strictObject({
  titleTemplate: template,
  descriptionTemplate: template,
  h1Template: template,
  leadIntroTemplate: template,
  bottomDescTemplate: template,
});
const variant = copy.partial().extend({
  maxRelatedKeywords: amount.optional(),
  anchorStyle: style.optional(),
  injectKeywordFaq: z.boolean().optional(),
});

const schema = z.strictObject({
  render: z.strictObject({
    ssgLimit: z.int().min(0).max(1000000),
    minMonthlySearchesForSsg: z.int().min(0).max(1e10),
    minProducts: z.int().min(1).max(10000),
  }),
  modes: z.record(slug, z.enum(["SSG", "ISR", "SSR"])),
  rules: z.array(
    z.strictObject({
      path,
      status: z.enum(["noindex", "redirect", "offline_404", "offline_410"]),
      redirectTo: path.optional(),
      reason: text,
      operator: text,
      updatedAt: z.iso.datetime(),
    }),
  ),
  // 仅给旧的全局配置和历史快照补字段。实验组缺省时必须继承全局模板。
  templates: copy.extend({ bottomDescTemplate: template.default(defaults.templates.bottomDescTemplate) }),
  pages: z.record(
    path,
    z.strictObject({
      customTitle: text.optional(),
      customDescription: text.optional(),
      customH1: text.optional(),
      customTopDesc: text.optional(),
      customBottomDesc: text.optional(),
      editorialNote: text.optional(),
      lockFromExperiments: z.boolean().optional(),
    }),
  ),
  links: z.strictObject({
    quotas: z.strictObject({
      homeMaxKeywords: amount,
      homeMaxProducts: amount,
      categoryMaxKeywords: amount,
      keywordMaxRelated: amount,
      productMaxFoundInKeywords: amount,
      productMaxSimilarProducts: amount,
    }),
    keywordRelatedStrategy: z.enum(["cooccurrence_then_category", "same_category_only"]),
    defaultAnchorStyle: style,
    pinnedLinks: z.array(
      z.strictObject({
        sourcePath: path,
        targetPath: target,
        anchorText: text,
        slot: z.enum(["related_boost", "editorial_callout"]),
      }),
    ),
    blockedTargets: z.array(target),
  }),
  experiments: z.array(
    z.strictObject({
      id: z
        .string()
        .regex(/^[a-zA-Z][\w-]{0,63}$/, "实验 ID 以字母开头，只允许字母、数字、下划线和短横线"),
      version: z.int().positive(),
      name: text,
      hypothesis: text,
      status: z.enum(["running", "paused", "concluded"]),
      targetPageType: z.literal("keyword"),
      includeSlugs: z.array(slug).min(1, "至少选择一个实验页面"),
      splitRatio: amount,
      startedAt: z.iso.datetime(),
      pinnedAssignments: z.record(slug, z.enum(["control", "treatment"])).optional(),
      control: variant,
      treatment: variant,
    }),
  ),
});

function unique(entries: string[], message: string) {
  if (entries.length !== new Set(entries).size) throw Error(message);
}

export function validate(input: unknown) {
  const result = schema.safeParse(input);
  if (!result.success) {
    const issue = result.error.issues[0];
    throw Error(issue.path.join(".") + " · " + issue.message);
  }
  const data = result.data;
  unique(
    data.rules.map((r) => r.path),
    "同一页面只能有一条状态规则",
  );
  const redirects = new Map<string, string>();
  for (const rule of data.rules) {
    if (rule.status === "redirect") {
      if (!rule.redirectTo) throw Error("请选择重定向目标");
      redirects.set(rule.path, rule.redirectTo);
    } else if (rule.redirectTo) throw Error("只有重定向规则可以指定目标");
  }
  for (const [from, to] of redirects) {
    if (redirects.has(to)) throw Error(from + " 会产生重定向链或循环，请直接选择最终页面");
    if (data.rules.some((r) => r.path === to && r.status.startsWith("offline"))) {
      throw Error(from + " 的目标已下线，请先更换重定向目标");
    }
  }
  unique(
    data.links.pinnedLinks.map((r) => r.sourcePath + ">" + r.targetPath),
    "同一来源和目标只能配置一条推荐内链",
  );
  if (data.links.pinnedLinks.some((r) => r.sourcePath === r.targetPath))
    throw Error("内链不能指向当前页面");
  unique(
    data.experiments.map((e) => e.id),
    "实验 ID 重复",
  );
  const inUse = new Set<string>();
  for (const exp of data.experiments) {
    unique(exp.includeSlugs, "实验包含重复页面");
    if (Object.keys(exp.pinnedAssignments ?? {}).some((key) => !exp.includeSlugs.includes(key))) {
      throw Error("固定分组的关键词必须在实验范围内");
    }
    if (exp.status !== "running") continue;
    for (const key of exp.includeSlugs) {
      if (inUse.has(key)) throw Error(key + " 已在其他运行中的实验中，请先移除或暂停冲突实验");
      inUse.add(key);
    }
  }
  // 只保存与代码默认值不同的分区。
  const valid: Settings = data;
  return Object.fromEntries(
    Object.entries(valid).filter(([k, v]) => !isDeepStrictEqual(defaults[k as keyof Settings], v)),
  );
}

export { settings, defaults };

export async function snapshot() {
  const report = await readSeoInventoryReport();
  return {
    settings,
    targets,
    siteName: SITE_NAME,
    rows: report.keywords.map((row) => {
      const keyword = keywords.find((k) => k.slug === row.slug)!;
      const variables = keywordVariables(
        keyword,
        products.filter((p) => p.tags.includes(row.slug)),
      );
      const { mergedVariant } = getKeywordExperiment(row.slug);
      return {
        ...row, variables, label: keyword.label,
        bodyDefaults: keywordBodyDefaults(variables, mergedVariant),
        topFromExperiment: Boolean(mergedVariant.leadIntroTemplate),
        bottomFromExperiment: Boolean(mergedVariant.bottomDescTemplate),
      };
    }),
    experiments: report.experiments,
  };
}

export type Workspace = Awaited<ReturnType<typeof snapshot>> & {
  revision: string;
  site: string;
  mode: "dev" | "start" | "admin";
  history: { id: string; date: string; summary: string }[];
};
export type Row = Workspace["rows"][number];
