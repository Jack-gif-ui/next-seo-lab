import { useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Check,
  ChevronLeft,
  ChevronRight,
  CircleCheck,
  CircleMinus,
  Download,
  Files,
  ListFilter,
  Search,
  Settings2,
  Split,
  X,
} from "lucide-react";
import type { LifecycleStatus, KeywordRenderMode } from "@/data/seo-config-db";
import {
  Editor,
  External,
  Heading,
  Field,
  Select,
  download,
  keys,
  modes,
  number,
  options,
  statusNames,
  type Close,
  type Props,
} from "./ui";
import type { Row } from "./model";

const groups = {
  all: { title: "全部页面", icon: Files, test: (_: Row) => true },
  index: { title: "可索引", icon: CircleCheck, test: (r: Row) => r.effectiveIndexable },
  noindex: {
    title: "禁止索引",
    icon: CircleMinus,
    test: (r: Row) => r.httpStatus === 200 && !r.effectiveIndexable,
  },
  offline: { title: "下线 / 重定向", icon: Split, test: (r: Row) => r.httpStatus !== 200 },
};
const label = (r: Row) =>
  r.effectiveIndexable
    ? "可索引"
    : r.httpStatus === 200
      ? "禁止索引"
      : r.httpStatus + (r.httpStatus === 308 ? " 跳转" : " 下线");

function editState(data: Props["data"], rows: Row[], form: FormData) {
  const next = structuredClone(data.settings);
  const status = form.get("status") as LifecycleStatus | "";
  const mode = form.get("mode") as KeywordRenderMode | "auto" | "";
  const overrides = { ...next.modes };
  for (const row of rows) {
    const old = data.settings.rules.find((r) => r.path === row.url);
    const changed =
      status !== row.lifecycleStatus ||
      (status === "redirect" && form.get("target") !== old?.redirectTo) ||
      (form.has("reason") && form.get("reason") !== old?.reason);
    if (status && changed) {
      next.rules = next.rules.filter((r) => r.path !== row.url);
      if (status !== "online")
        next.rules.push({
          path: row.url,
          status,
          operator: "SEO Lab",
          updatedAt: new Date().toISOString(),
          reason: String(form.get("reason") || statusNames[status]),
          ...(status === "redirect" ? { redirectTo: String(form.get("target") || "") } : {}),
        });
    }
    if (mode === "auto") delete overrides[row.slug];
    else if (mode) overrides[row.slug] = mode;
  }
  next.modes = overrides;
  return next;
}

function PageEditor({ data, row, save, close }: Props & Close & { row: Row }) {
  const [status, setStatus] = useState(row.lifecycleStatus);
  const rule = data.settings.rules.find((r) => r.path === row.url);
  const page = data.settings.pages[row.url] || {};
  // undefined 表示继承。输入框展示最终内容，但没编辑过的文案不会写成单页覆盖。
  const [body, setBody] = useState({
    customTopDesc: page.customTopDesc,
    customBottomDesc: page.customBottomDesc,
  });
  const descriptions = {
    customTopDesc: { label: "顶部描述 Top Desc", fallback: row.bodyDefaults.topDesc, experiment: row.topFromExperiment },
    customBottomDesc: { label: "底部描述 Bottom Desc", fallback: row.bodyDefaults.bottomDesc, experiment: row.bottomFromExperiment },
  };
  const fields = {
    customTitle: "标题 Title",
    customDescription: "搜索摘要 Meta Description",
    customH1: "主标题 H1",
    editorialNote: "编辑推荐文案",
  };
  return (
    <Editor
      drawer
      title={row.label}
      note={row.url}
      close={close}
      onSave={async (form) => {
        const next = editState(data, [row], form);
        const edits = Object.fromEntries(
          keys(fields)
            .map((k) => [k, String(form.get(k)).trim()])
            .filter(([, v]) => v),
        );
        for (const key of keys(body)) {
          const value = body[key]?.trim();
          if (value) edits[key] = value;
        }
        if (form.has("lock") || page.lockFromExperiments === false) {
          edits.lockFromExperiments = form.has("lock");
        }
        if (Object.keys(edits).length) next.pages[row.url] = edits;
        else delete next.pages[row.url];
        await save(next, "编辑页面 · " + row.label);
      }}
    >
      <div className="preview">
        <div className="between">
          <strong>当前生效结果</strong>
          <span className="muted">
            {row.productCount} 件商品 · HTTP {row.httpStatus}
          </span>
        </div>
        <h3>{row.renderedTitle || row.redirectTo || label(row)}</h3>
        <p>
          {row.renderedH1 && "H1 · " + row.renderedH1 + "　"}
          {label(row)} · {row.inSitemap ? "进入" : "不进"} Sitemap
        </p>
        {row.experimentTag !== "none" && (
          <small>
            {row.experimentTag === "locked_by_override" ? "已锁定，不参与实验" : row.experimentTag}
          </small>
        )}
        <External href={data.site + row.url}>打开落地页</External>
      </div>
      <div className="pair">
        <Field label="发布状态">
          <Select
            name="status"
            value={status}
            onChange={(e) => setStatus(e.target.value as LifecycleStatus)}
          >
            {options(statusNames)}
          </Select>
        </Field>
        <Field label="渲染方式">
          <Select name="mode" defaultValue={data.settings.modes[row.slug] || "auto"}>
            {options(modes)}
          </Select>
        </Field>
      </div>
      {status === "redirect" && (
        <Field label="重定向目标">
          <Select required name="target" defaultValue={rule?.redirectTo || ""}>
            <option value="">请选择目标页面</option>
            {data.rows
              .filter((r) => r !== row && r.httpStatus === 200)
              .map((r) => (
                <option key={r.slug} value={r.url}>
                  {r.label}
                </option>
              ))}
          </Select>
        </Field>
      )}
      {status !== "online" && (
        <Field label="操作原因">
          <input
            name="reason"
            defaultValue={status === rule?.status ? rule.reason : ""}
            placeholder="可选，便于后续查阅"
          />
        </Field>
      )}
      {row.productCount < data.settings.render.minProducts && status === "online" && (
        <p className="info">
          商品不足 {data.settings.render.minProducts} 件，上线后仍自动输出 noindex。
        </p>
      )}
      <div className="section">
        <h3>商品列表文案</h3>
        <p id="body-help">上方介绍商品，下方提供选购建议。只改当前页面，清空并保存可恢复自动生成。</p>
      </div>
      {keys(descriptions).map((key) => {
        const { label, fallback, experiment } = descriptions[key];
        const value = body[key] ?? fallback;
        const custom = body[key] !== undefined;
        return (
          <div className="body-field" key={key}>
            <div className="between">
              <label htmlFor={key}>{label}</label>
              <span className={"badge " + (custom ? "purple" : "grey")}>
                {custom ? (value.trim() ? "单页自定义" : "保存后恢复") : experiment ? "实验模板" : "默认模板"}
              </span>
            </div>
            <textarea
              id={key}
              name={key}
              aria-describedby="body-help"
              maxLength={2000}
              rows={key === "customTopDesc" ? 3 : 5}
              value={value}
              onChange={(e) => setBody({ ...body, [key]: e.target.value })}
              placeholder="留空后使用自动生成的文案"
            />
            <div className="between">
              <small>{value.length} / 2000</small>
              <button type="button" className="text" disabled={!custom}
                aria-label={label + "恢复自动生成"}
                onClick={() => setBody({ ...body, [key]: undefined })}>
                恢复自动生成
              </button>
            </div>
          </div>
        );
      })}
      <div className="section">
        <h3>标题、摘要与推荐文案</h3>
        <p>填写内容会覆盖实验和默认模板。留空恢复自动生成。</p>
      </div>
      {keys(fields).map((k) => (
        <Field key={k} label={fields[k]}>
          {k === "customDescription" || k === "editorialNote" ? (
            <textarea name={k} rows={3} defaultValue={page[k]} placeholder="使用默认配置" />
          ) : (
            <input name={k} defaultValue={page[k]} placeholder="使用默认配置" />
          )}
        </Field>
      ))}
      <label className="check">
        <input name="lock" type="checkbox" defaultChecked={page.lockFromExperiments} />
        锁定该页，不参与 SEO 实验
      </label>
    </Editor>
  );
}

function Batch({ data, rows, save, close }: Props & Close & { rows: Row[] }) {
  const [picked, setPicked] = useState(rows.map((r) => r.slug));
  const [status, setStatus] = useState("");
  const [mode, setMode] = useState("");
  return (
    <Editor
      title="批量配置"
      note="统一修改所选关键词的发布状态和渲染方式。"
      close={close}
      submit={"保存 " + picked.length + " 个页面"}
      onSave={async (form) => {
        if (!picked.length) throw Error("请先选择页面");
        if (!status && !mode) throw Error("请至少修改一项配置");
        const selected = data.rows.filter((r) => picked.includes(r.slug));
        await save(
          editState(data, selected, form),
          "批量配置 · " +
            selected.length +
            " 个页面 " +
            (statusNames[status as LifecycleStatus] || "") +
            " " +
            mode,
        );
      }}
    >
      <div className="between">
        <strong>
          已选 {picked.length} / {data.rows.length}
        </strong>
        <button
          type="button"
          className="text"
          onClick={() =>
            setPicked(picked.length === data.rows.length ? [] : data.rows.map((r) => r.slug))
          }
        >
          {picked.length === data.rows.length ? "清空" : "全选"}
        </button>
      </div>
      <div className="choices">
        {data.rows.map((r) => (
          <label className="check" key={r.slug}>
            <input
              type="checkbox"
              name="keyword"
              checked={picked.includes(r.slug)}
              onChange={(e) =>
                setPicked(e.target.checked ? [...picked, r.slug] : picked.filter((k) => k !== r.slug))
              }
            />
            {r.label}
          </label>
        ))}
      </div>
      <div className="pair">
        <Field label="发布状态">
          <Select name="status" value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="">保持不变</option>
            {keys(statusNames)
              .filter((k) => k !== "redirect")
              .map((k) => (
                <option value={k} key={k}>
                  {statusNames[k]}
                </option>
              ))}
          </Select>
        </Field>
        <Field label="渲染方式">
          <Select name="mode" value={mode} onChange={(e) => setMode(e.target.value)}>
            <option value="">保持不变</option>
            {options(modes)}
          </Select>
        </Field>
      </div>
      {status && status !== "online" && (
        <Field label="操作原因">
          <input name="reason" placeholder="可选" />
        </Field>
      )}
      {status && <p className="info">将覆盖所选页面原有的状态与重定向配置。上线后仍会检查商品数。</p>}
    </Editor>
  );
}

function exportCsv(rows: Row[], site: string) {
  const values = [
    [
      "关键词",
      "URL",
      "月搜索量",
      "商品数",
      "发布配置",
      "HTTP",
      "索引结果",
      "渲染",
      "Sitemap",
      "实验",
      "标题",
      "H1",
      "Top Desc",
      "Bottom Desc",
    ],
    ...rows.map((r) => [
      r.label,
      site + r.url,
      r.monthlySearches,
      r.productCount,
      r.lifecycleStatus,
      r.httpStatus,
      label(r),
      r.renderMode,
      r.inSitemap,
      r.experimentTag,
      r.renderedTitle,
      r.renderedH1,
      r.renderedTopDesc,
      r.renderedBottomDesc,
    ]),
  ];
  const csv = values
    .map((arr) =>
      arr
        .map((value) => {
          const s = String(value ?? "");
          return '"' + (/^[\s]*[=+@-]/.test(s) ? "'" : "") + s.replaceAll('"', '""') + '"';
        })
        .join(","),
    )
    .join("\r\n");
  download("\uFEFF" + csv, "seo-pages.csv", "text/csv;charset=utf-8;");
}

export function Pages({ data, save }: Props) {
  const [group, setGroup] = useState<keyof typeof groups>("all");
  const [query, setQuery] = useState("");
  const [mode, setMode] = useState("");
  const [state, setState] = useState("");
  const [sort, setSort] = useState<"monthlySearches" | "productCount">();
  const [ascending, setAscending] = useState(false);
  const [picked, setPicked] = useState<string[]>([]);
  const [page, setPage] = useState(1);
  const [size, setSize] = useState(10);
  const [dialog, setDialog] = useState<Row | "batch">();
  function resetPage() {
    setPage(1);
    setPicked([]);
  }
  function clear() {
    setQuery("");
    setMode("");
    setGroup("all");
    setState("");
    resetPage();
  }
  const filtered = data.rows.filter(
    (r) =>
      groups[group].test(r) &&
      (!mode || r.renderMode === mode) &&
      (!state || r.lifecycleStatus === state) &&
      (r.url + " " + r.label).toLowerCase().includes(query.toLowerCase().trim()),
  );
  if (sort) filtered.sort((a, b) => (a[sort] - b[sort]) * (ascending ? 1 : -1));
  const total = Math.max(1, Math.ceil(filtered.length / size));
  const current = Math.min(page, total);
  const visible = filtered.slice((current - 1) * size, current * size);
  const selected = filtered.filter((r) => picked.includes(r.slug));
  const all = visible.length > 0 && visible.every((r) => picked.includes(r.slug));
  const some = visible.some((r) => picked.includes(r.slug));
  const close = () => setDialog(undefined);
  const sortHeading = (key: NonNullable<typeof sort>, title: string) => {
    const Icon = sort !== key ? ArrowUpDown : ascending ? ArrowUp : ArrowDown;
    return (
      <th scope="col" aria-sort={sort === key ? (ascending ? "ascending" : "descending") : "none"}>
        <button
          className="sort"
          onClick={() => {
            setSort(key);
            setAscending(sort === key ? !ascending : false);
            setPage(1);
          }}
        >
          {title}
          <Icon size={13} />
        </button>
      </th>
    );
  };
  return (
    <>
      <Heading title="关键词页面" note="管理 /w/ 搜索结果页的发布状态、索引资格与渲染方式">
        <button
          disabled={!filtered.length}
          onClick={() => exportCsv(selected.length ? selected : filtered, data.site)}
        >
          <Download />
          导出 CSV
        </button>
        <button className="primary" onClick={() => setDialog("batch")}>
          <Settings2 />
          批量配置{selected.length ? " (" + selected.length + ")" : ""}
        </button>
      </Heading>
      <div className="stats">
        {keys(groups).map((k) => {
          const { title, icon: Icon, test } = groups[k];
          const n = data.rows.filter(test).length;
          return (
            <button
              className={"metric " + k}
              key={k}
              aria-pressed={group === k}
              onClick={() => {
                clear();
                if (group !== k) setGroup(k);
              }}
            >
              <span className="stat-name">{title}</span>
              <span className="stat-value">
                {n}
                {k !== "all" && <small>{Math.round((n / Math.max(data.rows.length, 1)) * 100)}%</small>}
              </span>
              <span className="stat-icon">
                <Icon />
              </span>
            </button>
          );
        })}
      </div>
      <div className="card list">
        <search className="filters">
          <label className="search">
            <Search />
            <input
              type="search"
              name="search"
              value={query}
              placeholder="搜索关键词或 URL"
              aria-label="搜索关键词或 URL"
              onChange={(e) => {
                setQuery(e.target.value);
                resetPage();
              }}
            />
          </label>
          <Select
            name="state"
            aria-label="发布状态筛选"
            value={state}
            onChange={(e) => {
              setState(e.target.value);
              resetPage();
            }}
          >
            <option value="">全部发布状态</option>
            {options(statusNames)}
          </Select>
          <Select
            name="mode"
            aria-label="渲染方式筛选"
            value={mode}
            onChange={(e) => {
              setMode(e.target.value);
              resetPage();
            }}
          >
            <option value="">全部渲染方式</option>
            {["SSG", "ISR", "SSR"].map((v) => (
              <option key={v}>{v}</option>
            ))}
          </Select>
          {(query || state || mode || group !== "all") && (
            <button className="text" onClick={clear}>
              <X size={15} />
              清除筛选
            </button>
          )}
          <span className="matches">
            {selected.length ? "已选择 " + selected.length + " 项" : "共 " + filtered.length + " 个页面"}
          </span>
        </search>
        <div className="table-wrap" role="region" tabIndex={0} aria-label="关键词列表">
          <table>
            <thead>
              <tr>
                <th scope="col" className="box">
                  <input
                    type="checkbox"
                    aria-label="全选本页"
                    checked={all}
                    ref={(node) => {
                      if (node) node.indeterminate = some && !all;
                    }}
                    onChange={() =>
                      setPicked(
                        all
                          ? picked.filter((k) => !visible.some((r) => r.slug === k))
                          : [...new Set([...picked, ...visible.map((r) => r.slug)])],
                      )
                    }
                  />
                </th>
                <th scope="col">关键词 / URL</th>
                {sortHeading("monthlySearches", "月搜索量")}
                {sortHeading("productCount", "商品数")}
                <th scope="col">索引状态</th>
                <th scope="col">渲染方式</th>
                <th scope="col">Sitemap</th>
                <th scope="col">实验分组</th>
                <th scope="col">操作</th>
              </tr>
            </thead>
            <tbody>
              {visible.map((r) => {
                const bucket = Object.values(r.experiments)[0];
                return (
                  <tr key={r.slug} className={picked.includes(r.slug) ? "chosen" : ""}>
                    <td className="box">
                      <input
                        type="checkbox"
                        aria-label={"选择 " + r.label}
                        checked={picked.includes(r.slug)}
                        onChange={(e) =>
                          setPicked(
                            e.target.checked ? [...picked, r.slug] : picked.filter((k) => k !== r.slug),
                          )
                        }
                      />
                    </td>
                    <th scope="row">
                      <button className="name" onClick={() => setDialog(r)}>
                        {r.label}
                      </button>
                      <small>{r.url}</small>
                    </th>
                    <td data-title="月搜索量">{number(r.monthlySearches)}</td>
                    <td data-title="商品数">{r.productCount}</td>
                    <td data-title="索引状态">
                      <span
                        className={
                          "badge " +
                          (r.effectiveIndexable
                            ? "green"
                            : r.httpStatus === 200
                              ? "amber"
                              : r.httpStatus === 308
                                ? "purple"
                                : "grey")
                        }
                        title={r.reason}
                      >
                        <i />
                        {label(r)}
                      </span>
                    </td>
                    <td data-title="渲染方式">
                      {r.renderMode ? (
                        <span className={"mode " + r.renderMode}>{r.renderMode}</span>
                      ) : (
                        "—"
                      )}
                    </td>
                    <td data-title="Sitemap" className="sitemap">
                      {r.inSitemap ? <Check aria-label="已加入" /> : <span aria-label="未加入">—</span>}
                    </td>
                    <td data-title="实验分组">
                      <span className="bucket" title={r.experimentTag}>
                        {bucket && <b className={bucket}>{bucket === "treatment" ? "B" : "A"}</b>}
                        {bucket ? (bucket === "treatment" ? "实验组" : "对照组") : "—"}
                      </span>
                    </td>
                    <td className="row-actions">
                      <div>
                        <button
                          className="text"
                          aria-label={"编辑 " + r.label}
                          onClick={() => setDialog(r)}
                        >
                          编辑
                        </button>
                        <External href={data.site + r.url} label={"访问 " + r.label} />
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {!filtered.length && (
            <div className="empty">
              <ListFilter />
              没有符合条件的页面<button onClick={clear}>重置筛选</button>
            </div>
          )}
        </div>
        <div className="pagination">
          <span>共 {filtered.length} 条</span>
          <Select
            name="size"
            value={size}
            aria-label="每页数量"
            onChange={(e) => {
              setSize(Number(e.target.value));
              setPage(1);
            }}
          >
            {[10, 20, 50].map((n) => (
              <option value={n} key={n}>
                {n} 条 / 页
              </option>
            ))}
          </Select>
          <button
            className="icon"
            aria-label="上一页"
            disabled={current === 1}
            onClick={() => setPage(current - 1)}
          >
            <ChevronLeft />
          </button>
          {Array.from({ length: total }, (_, i) => (
            <button
              key={i}
              className="icon"
              aria-current={i + 1 === current ? "page" : undefined}
              onClick={() => setPage(i + 1)}
            >
              {i + 1}
            </button>
          ))}
          <button
            className="icon"
            aria-label="下一页"
            disabled={current === total}
            onClick={() => setPage(current + 1)}
          >
            <ChevronRight />
          </button>
        </div>
      </div>
      {dialog === "batch" ? (
        <Batch
          data={data}
          save={save}
          rows={selected}
          close={() => {
            close();
            setPicked([]);
          }}
        />
      ) : (
        dialog && <PageEditor data={data} save={save} row={dialog} close={close} />
      )}
    </>
  );
}
