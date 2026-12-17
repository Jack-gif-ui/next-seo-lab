import { useState } from "react";
import { History, Plus, RotateCcw, Trash2 } from "lucide-react";
import {
  anchors,
  copyNames,
  Editor,
  Field,
  Heading,
  keys,
  number,
  options,
  Select,
  vars,
  type Props,
} from "./ui";

export function Rendering({ data, save }: Props) {
  const render = data.settings.render;
  return (
    <>
      <Heading title="渲染策略" note="设置自动渲染规则与索引门槛。单页指定的渲染方式优先。" />
      <div className="columns">
        <Editor
          title="全局规则"
          note="适用于 /w/ 关键词页面"
          onSave={async (form) => {
            const next = structuredClone(data.settings);
            for (const k of keys(render)) next.render[k] = Number(form.get(k));
            await save(next, "调整渲染与索引门槛");
          }}
        >
          <Field
            label="构建时预生成页面上限"
            hint="达到月搜索量门槛后，按搜索量降序选择。设为 0 时只预生成单独指定 SSG 的页面。"
          >
            <input
              type="number"
              required
              name="ssgLimit"
              min="0"
              max="1000000"
              defaultValue={render.ssgLimit}
            />
          </Field>
          <Field label="预生成最低月搜索量" hint="未被预生成的自动模式页面，首次访问时按需生成。">
            <input
              type="number"
              required
              name="minMonthlySearchesForSsg"
              min="0"
              max="10000000000"
              defaultValue={render.minMonthlySearchesForSsg}
            />
          </Field>
          <Field
            label="允许索引的最低商品数"
            hint="按召回总数计算。低于门槛会自动 noindex，并从 Sitemap 和推荐内链移除。"
          >
            <input
              type="number"
              required
              name="minProducts"
              min="1"
              max="10000"
              defaultValue={render.minProducts}
            />
          </Field>
        </Editor>
        <div className="card sidecard">
          <h2>当前渲染分布</h2>
          {(
            [
              ["SSG", "构建时生成首版"],
              ["ISR", "首次访问生成首版"],
              ["SSR", "每次访问动态渲染"],
            ] as const
          ).map(([mode, label]) => (
            <div key={mode} className="line">
              <span className={"mode " + mode}>{mode}</span>
              {label}
              <strong>{data.rows.filter((r) => r.renderMode === mode).length} 页</strong>
            </div>
          ))}
          <p>
            统计 HTTP 200 页面。SSG 和 ISR 页面均设置 3,600 秒的再验证周期，周期由 Next.js 路由文件控制。
          </p>
          <h3>单独指定的页面</h3>
          {Object.entries(data.settings.modes).map(([slug, mode]) => (
            <div key={slug} className="line">
              {slug}
              <strong>{mode}</strong>
            </div>
          ))}
          <p>在「关键词页面」选择编辑或批量配置，可调整单页渲染方式。</p>
        </div>
      </div>
    </>
  );
}

export function Copy({ data, save }: Props) {
  const [draft, setDraft] = useState(data.settings.templates);
  const [slug, setSlug] = useState(data.rows[0]?.slug);
  const row = data.rows.find((r) => r.slug === slug)!;
  const format = (s: string) =>
    s.replace(/\{(\w+)\}/g, (token, k) =>
      String(row.variables[k as keyof typeof row.variables] ?? token),
    );
  return (
    <>
      <Heading
        title="文案模板"
        note="统一设置关键词页的默认文案。单页自定义文案优先，其次为实验版本。"
      />
      <div className="columns">
        <Editor
          title="默认模板"
          onSave={async () => save({ ...data.settings, templates: draft }, "更新关键词页默认模板")}
        >
          {keys(copyNames).map((k) => (
            <Field label={copyNames[k]} key={k}>
              <textarea
                required
                name={k}
                rows={k === "titleTemplate" || k === "h1Template" ? 2 : 3}
                value={draft[k]}
                onChange={(e) => setDraft({ ...draft, [k]: e.target.value })}
              />
            </Field>
          ))}
          <div>
            <strong>可用变量</strong>
            <p className="muted">用 <code>{"{topDesc}"}</code> 和 <code>{"{bottomDesc}"}</code> 读取每个词独有的正文。直接填固定文字会让所有使用该模板的页面显示相同内容。</p>
            <div className="tokens">
              {vars.map((v) => (
                <code key={v}>{"{" + v + "}"}</code>
              ))}
            </div>
          </div>
        </Editor>
        <div className="card sidecard">
          <h2>模板预览</h2>
          <Select
            name="preview"
            aria-label="选择示例关键词"
            value={slug}
            onChange={(e) => setSlug(e.target.value)}
          >
            {data.rows.map((r) => (
              <option key={r.slug} value={r.slug}>
                {r.label}
              </option>
            ))}
          </Select>
          <p>
            {row.productCount} 件商品 · {row.inStockCount} 件有货 · 月搜索量{" "}
            {number(row.monthlySearches)}
          </p>
          <div className="preview">
            <small>{row.url}</small>
            <h3>
              {format(draft.titleTemplate)} | {data.siteName}
            </h3>
            <p>{format(draft.descriptionTemplate)}</p>
          </div>
          <h3>{format(draft.h1Template)}</h3>
          <div className="body-preview">
            <small>顶部描述 · Top Desc</small>
            <p>{format(draft.leadIntroTemplate)}</p>
            <div className="product-marker">商品列表 · {row.productCount} 件</div>
            <small>底部描述 · Bottom Desc</small>
            <p>{format(draft.bottomDescTemplate)}</p>
          </div>
          <p className="info">
            这里只预览默认模板，不叠加单页和实验配置。实际结果可在关键词页面的编辑面板查看。
          </p>
        </div>
      </div>
    </>
  );
}

const quotas = {
  homeMaxKeywords: "首页推荐关键词",
  homeMaxProducts: "首页推荐商品",
  categoryMaxKeywords: "类目页推荐关键词",
  keywordMaxRelated: "词页相关关键词",
  productMaxFoundInKeywords: "商品页关联关键词",
  productMaxSimilarProducts: "商品页相似商品",
};
export function Links({ data, save }: Props) {
  const [links, setLinks] = useState(data.settings.links);
  const [block, setBlock] = useState("");
  const targets = data.targets.map((t) => (
    <option key={t.url} value={t.url}>
      {t.label}
    </option>
  ));
  const pins = links.pinnedLinks;
  const update = (idx: number, field: string, val: string) =>
    setLinks({ ...links, pinnedLinks: pins.map((r, i) => (i === idx ? { ...r, [field]: val } : r)) });
  return (
    <>
      <Heading title="内链配置" note="控制自动推荐数量、锚文本和人工指定的站内链接。" />
      <Editor
        title="自动推荐"
        onSave={async (form) => {
          const next = structuredClone(links);
          for (const key of keys(quotas)) next.quotas[key] = Number(form.get(key));
          await save({ ...data.settings, links: next }, "调整内链配置");
        }}
      >
        <div className="pair">
          <Field label="相关词推荐策略">
            <Select
              name="strategy"
              value={links.keywordRelatedStrategy}
              onChange={(e) =>
                setLinks({
                  ...links,
                  keywordRelatedStrategy: e.target.value as typeof links.keywordRelatedStrategy,
                })
              }
            >
              <option value="cooccurrence_then_category">商品重合优先，同大类补充</option>
              <option value="same_category_only">仅同一类目</option>
            </Select>
          </Field>
          <Field label="默认锚文本">
            <Select
              name="anchor"
              value={links.defaultAnchorStyle}
              onChange={(e) =>
                setLinks({
                  ...links,
                  defaultAnchorStyle: e.target.value as typeof links.defaultAnchorStyle,
                })
              }
            >
              {options(anchors)}
            </Select>
          </Field>
        </div>
        <div className="triple">
          {keys(quotas).map((k) => (
            <Field key={k} label={quotas[k]}>
              <input name={k} type="number" min="0" max="100" required defaultValue={links.quotas[k]} />
            </Field>
          ))}
        </div>
        <div className="section between">
          <div>
            <h3>指定推荐内链</h3>
            <p>关键词目标必须满足索引条件，屏蔽清单优先于人工推荐。</p>
          </div>
          <button
            type="button"
            onClick={() =>
              setLinks({
                ...links,
                pinnedLinks: [
                  ...pins,
                  { sourcePath: "", targetPath: "", anchorText: "", slot: "related_boost" },
                ],
              })
            }
          >
            <Plus />
            新增内链
          </button>
        </div>
        {pins.map((r, i) => (
          <div className="pin" key={i}>
            <Field label="来源页">
              <Select
                required
                name="source"
                value={r.sourcePath}
                onChange={(e) => update(i, "sourcePath", e.target.value)}
              >
                <option value="">选择来源</option>
                {data.rows.map((k) => (
                  <option key={k.slug} value={k.url}>
                    {k.label}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="目标页">
              <Select
                required
                name="target"
                value={r.targetPath}
                onChange={(e) => update(i, "targetPath", e.target.value)}
              >
                <option value="">选择目标</option>
                {targets}
              </Select>
            </Field>
            <Field label="锚文本">
              <input
                required
                name="anchorText"
                value={r.anchorText}
                onChange={(e) => update(i, "anchorText", e.target.value)}
              />
            </Field>
            <button
              type="button"
              className="icon"
              aria-label={"删除内链 " + (i + 1)}
              onClick={() => setLinks({ ...links, pinnedLinks: pins.filter((_, j) => i !== j) })}
            >
              <Trash2 />
            </button>
          </div>
        ))}
        <div className="section">
          <h3>屏蔽推荐目标</h3>
          <p>暂停推荐指定页面，不改变页面本身的索引状态。</p>
        </div>
        <div className="between">
          <Select
            name="blocked"
            aria-label="屏蔽目标"
            value={block}
            onChange={(e) => setBlock(e.target.value)}
          >
            <option value="">选择站内目标</option>
            {targets}
          </Select>
          <button
            type="button"
            disabled={!block || links.blockedTargets.includes(block)}
            onClick={() => {
              setLinks({ ...links, blockedTargets: [...links.blockedTargets, block] });
              setBlock("");
            }}
          >
            加入屏蔽
          </button>
        </div>
        {links.blockedTargets.map((t) => (
          <div key={t} className="between">
            <small>{t}</small>
            <button
              type="button"
              className="text"
              onClick={() =>
                setLinks({ ...links, blockedTargets: links.blockedTargets.filter((v) => v !== t) })
              }
            >
              移除
            </button>
          </div>
        ))}
      </Editor>
    </>
  );
}

export function Changes({ data, save }: Props) {
  const [item, setItem] = useState<(typeof data.history)[number]>();
  return (
    <>
      <Heading title="变更记录" note="本机保留最近 30 次保存记录，可恢复至任意一次变更前的完整配置。" />
      <div className="card sidecard">
        {!data.history.length && (
          <div className="empty">
            <History />
            尚无配置变更
          </div>
        )}
        {data.history.map((h) => (
          <div className="history-row" key={h.id}>
            <History />
            <div>
              <strong>{h.summary}</strong>
              <small>{new Date(h.date).toLocaleString("zh-CN", { hour12: false })}</small>
            </div>
            <button onClick={() => setItem(h)}>
              <RotateCcw />
              恢复到变更前
            </button>
          </div>
        ))}
      </div>
      {item && (
        <Editor
          title="恢复历史配置"
          close={() => setItem(undefined)}
          submit="确认恢复"
          onSave={() => save(data.settings, "", item.id)}
        >
          <p>
            将所有配置恢复到「{item.summary}
            」之前，包括页面状态、渲染、模板、内链和实验。恢复操作也会生成一条记录。
          </p>
        </Editor>
      )}
    </>
  );
}
