import { useState } from "react";
import { Download, FlaskConical, Plus } from "lucide-react";
import type { SeoExperiment, SeoExperimentVariant } from "@/data/seo-config-db";
import {
  anchors,
  copyNames,
  download,
  Editor,
  Field,
  Heading,
  keys,
  options,
  Select,
  type Close,
  type Props,
  vars,
} from "./ui";

const states = { running: "运行中", paused: "已暂停", concluded: "已结束" };
const groups = { control: "A · 对照组", treatment: "B · 实验组" };

function variant(form: FormData, prefix: string): SeoExperimentVariant {
  const read = (k: string) => String(form.get(prefix + k) || "").trim();
  const faq = read("faq");
  return {
    ...Object.fromEntries(
      keys(copyNames)
        .filter((k) => read(k))
        .map((k) => [k, read(k)]),
    ),
    maxRelatedKeywords: read("max") ? Number(read("max")) : undefined,
    anchorStyle: (read("anchor") || undefined) as SeoExperimentVariant["anchorStyle"],
    injectKeywordFaq: faq ? faq === "yes" : undefined,
  };
}

function ExperimentEditor({ data, save, close, index }: Props & Close & { index: number }) {
  const prev = data.settings.experiments[index];
  const [selected, setSelected] = useState(prev?.includeSlugs || []);
  return (
    <Editor
      title={prev ? "编辑实验" : "新建实验"}
      close={close}
      drawer
      onSave={async (form) => {
        const next = structuredClone(data.settings);
        const exp: SeoExperiment = {
          id: String(form.get("id")).trim(),
          name: String(form.get("name")),
          hypothesis: String(form.get("hypothesis")),
          status: form.get("state") as SeoExperiment["status"],
          targetPageType: "keyword",
          startedAt: prev?.startedAt ?? new Date().toISOString(),
          version: prev ? prev.version + 1 : 1,
          splitRatio: Number(form.get("ratio")),
          includeSlugs: selected,
          pinnedAssignments: Object.fromEntries(
            selected.flatMap((s) => {
              const val = form.get("bucket-" + s);
              return val === "control" || val === "treatment" ? [[s, val]] : [];
            }),
          ),
          control: variant(form, "control"),
          treatment: variant(form, "treatment"),
        };
        if (prev) next.experiments[index] = exp;
        else next.experiments.push(exp);
        await save(next, (prev ? "更新实验 · " : "新建实验 · ") + exp.id);
      }}
    >
      <Field label="实验名称">
        <input name="name" required defaultValue={prev?.name} />
      </Field>
      <Field label="实验 ID" hint="以字母开头，可使用数字、下划线和短横线。创建后固定。">
        <input
          name="id"
          required
          readOnly={!!prev}
          defaultValue={prev?.id}
          placeholder="exp_kw_title_v2"
        />
      </Field>
      <Field label="实验假设">
        <textarea name="hypothesis" required rows={3} defaultValue={prev?.hypothesis} />
      </Field>
      <div className="pair">
        <Field label="状态">
          <Select name="state" defaultValue={prev?.status ?? "running"}>
            {options(states)}
          </Select>
        </Field>
        <Field label="自动分入实验组的比例 (%)">
          <input
            type="number"
            name="ratio"
            required
            min="0"
            max="100"
            defaultValue={prev?.splitRatio ?? 50}
          />
        </Field>
      </div>
      <div className="section">
        <h3>实验页面 · 已选 {selected.length}</h3>
        <p>按 URL 稳定分组，也可手动固定。仅可索引且未锁定的页面实际参与。</p>
      </div>
      <div className="checklist">
        {data.rows.map((r) => (
          <div className="between" key={r.slug}>
            <label className="check">
              <input
                type="checkbox"
                name="slug"
                checked={selected.includes(r.slug)}
                onChange={(e) =>
                  setSelected(
                    e.target.checked ? [...selected, r.slug] : selected.filter((s) => s !== r.slug),
                  )
                }
              />
              {r.label}
              {(!r.effectiveIndexable || data.settings.pages[r.url]?.lockFromExperiments) && (
                <small>不参与</small>
              )}
            </label>
            {selected.includes(r.slug) && (
              <Select
                name={"bucket-" + r.slug}
                aria-label={r.label + " 分组"}
                defaultValue={prev?.pinnedAssignments?.[r.slug] || ""}
              >
                <option value="">自动分组</option>
                {options(groups)}
              </Select>
            )}
          </div>
        ))}
      </div>
      <small>留空的项沿用默认设置。模板变量可用 {vars.map((k) => "{" + k + "}").join(" ")}</small>
      {keys(groups).map((k) => {
        const v = prev?.[k];
        return (
          <fieldset key={k}>
            <legend>{groups[k]}</legend>
            {keys(copyNames).map((key) => (
              <Field key={key} label={copyNames[key]}>
                <textarea rows={2} name={k + key} defaultValue={v?.[key]} />
              </Field>
            ))}
            <div className="pair">
              <Field label="相关词数量">
                <input
                  type="number"
                  min="0"
                  max="100"
                  name={k + "max"}
                  defaultValue={v?.maxRelatedKeywords}
                />
              </Field>
              <Field label="锚文本">
                <Select name={k + "anchor"} defaultValue={v?.anchorStyle || ""}>
                  <option value="">默认</option>
                  {options(anchors)}
                </Select>
              </Field>
            </div>
            <Field label="FAQ 模块及结构化数据">
              <Select
                name={k + "faq"}
                defaultValue={v?.injectKeywordFaq == null ? "" : v.injectKeywordFaq ? "yes" : "no"}
              >
                <option value="">默认</option>
                <option value="yes">开启</option>
                <option value="no">关闭</option>
              </Select>
            </Field>
          </fieldset>
        );
      })}
    </Editor>
  );
}

export function Experiments({ data, save }: Props) {
  const [edit, setEdit] = useState<number>();
  return (
    <>
      <Heading title="SEO 实验" note="按关键词页面分组，比较两套文案、内链与 FAQ 配置。">
        <button
          onClick={() =>
            download(
              JSON.stringify(
                { generatedAt: new Date().toISOString(), experiments: data.experiments },
                null,
                2,
              ),
              "assignments.json",
              "application/json",
            )
          }
        >
          <Download />
          导出分组
        </button>
        <button className="primary" onClick={() => setEdit(-1)}>
          <Plus />
          新建实验
        </button>
      </Heading>
      {data.experiments.map((exp, i) => (
        <section className="card sidecard exp" key={exp.id}>
          <div className="between">
            <h2>
              <FlaskConical />
              {exp.name}
            </h2>
            <button onClick={() => setEdit(i)}>编辑实验</button>
          </div>
          <div className="actions">
            <span className={"badge " + (exp.status === "running" ? "green" : "grey")}>
              <i />
              {states[exp.status]}
            </span>
            <small>
              {exp.id} · v{exp.version}
            </small>
          </div>
          <p>{exp.hypothesis}</p>
          <div className="pair">
            {keys(groups).map((k) => (
              <div className="preview" key={k}>
                <strong>{groups[k]}</strong>
                {exp.assignments
                  .filter((a) => a.bucket === k)
                  .map((a) => (
                    <small key={a.url}>{a.path}</small>
                  ))}
                {!exp.assignments.some((a) => a.bucket === k) && <small>暂无参与页面</small>}
              </div>
            ))}
          </div>
        </section>
      ))}
      {edit !== undefined && (
        <ExperimentEditor index={edit} data={data} save={save} close={() => setEdit(undefined)} />
      )}
    </>
  );
}
