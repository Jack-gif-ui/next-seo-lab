import { useState, useEffect } from "react";
import { createRoot } from "react-dom/client";
import {
  ArrowUpRight,
  ChevronRight,
  CircleCheck,
  Cloud,
  FileText,
  Files,
  FlaskConical,
  History,
  Link2,
  Map,
  PanelLeft,
  PanelsTopLeft,
  RefreshCw,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { External, type Save, keys } from "./ui";
import { Pages } from "./pages";
import { Copy, Rendering, Links, Changes } from "./policies";
import { Experiments } from "./experiments";
import type { Workspace } from "./model";

const nav = {
  pages: { name: "关键词页面", icon: Files, view: Pages },
  render: { name: "渲染策略", icon: SlidersHorizontal, view: Rendering },
  copy: { name: "文案模板", icon: FileText, view: Copy },
  links: { name: "内链配置", icon: Link2, view: Links },
  experiments: { name: "SEO 实验", icon: FlaskConical, view: Experiments },
  history: { name: "变更记录", icon: History, view: Changes },
};

async function request(body?: unknown): Promise<Workspace> {
  const response = await fetch(
    "/api/config",
    body
      ? {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        }
      : {},
  );
  const json = await response.json();
  if (!response.ok) throw Error(json.error || "无法加载配置");
  return json;
}

function App() {
  const [data, setData] = useState<Workspace>();
  const [failure, setFailure] = useState("");
  const [active, setActive] = useState<keyof typeof nav>("pages");
  const [menu, setMenu] = useState(false);
  const [notice, setNotice] = useState("");
  useEffect(() => {
    request()
      .then(setData)
      .catch((e) => setFailure(e.message));
  }, []);
  useEffect(() => {
    if (!notice) return;
    const id = setTimeout(() => setNotice(""), 3500);
    return () => clearTimeout(id);
  }, [notice]);

  if (!data)
    return (
      <main className="startup">
        {failure || "正在读取配置…"}
        {failure && (
          <button onClick={() => location.reload()}>
            <RefreshCw />
            重试
          </button>
        )}
      </main>
    );
  const save: Save = async (settings, summary, restore) => {
    const next = await request({ revision: data.revision, settings, summary, restore });
    setData(next);
    setNotice(
      next.revision === data.revision
        ? "配置没有变化"
        : data.mode === "dev"
          ? "配置已保存，可刷新网站验证"
          : "配置已保存，生产站点请重新构建并启动",
    );
  };
  const View = nav[active].view;
  return (
    <div
      className={"shell" + (menu ? " toggled" : "")}
      onKeyDown={(e) => {
        if (e.key === "Escape") setMenu(false);
      }}
    >
      <a className="skip" href="#content">
        跳至主要内容
      </a>
      {menu && <button className="shade" aria-label="关闭侧栏" onClick={() => setMenu(false)} />}
      <aside>
        <div className="brand">
          <svg viewBox="0 0 36 36" width="34" height="34" fill="none" aria-hidden="true">
            <rect x="1" y="1" width="34" height="34" rx="10" fill="#315EFA" />
            <path d="M7 22 17 16 27 22 17 28Z" fill="#9EB6FF" />
            <path d="M8 17 18 11 28 17 18 23Z" fill="#CADDFF" />
            <path d="M9 12 19 6 29 12 19 18Z" fill="white" />
          </svg>
          SEO Lab
          <button className="icon mobile" aria-label="关闭菜单" onClick={() => setMenu(false)}>
            <X />
          </button>
        </div>
        <nav aria-label="配置中心">
          <h3>页面管理</h3>
          {keys(nav).map((k) => {
            const { name, icon: Icon } = nav[k];
            return (
              <div key={k}>
                {k === "experiments" && <h3>实验与记录</h3>}
                <button
                  aria-current={active === k ? "page" : undefined}
                  onClick={() => {
                    setActive(k);
                    setMenu(false);
                    window.scrollTo(0, 0);
                  }}
                >
                  <Icon />
                  {name}
                  {k === "experiments" && (
                    <b>{data.experiments.filter((e) => e.status === "running").length}</b>
                  )}
                </button>
              </div>
            );
          })}
          <h3>快捷访问</h3>
          <External href={data.site + "/seo-console"}>
            <PanelsTopLeft />
            SEO 观测台
          </External>
          <External href={data.site + "/sitemap.xml"}>
            <Map />
            Sitemap
          </External>
        </nav>
        <div className="workspace">
          <span>
            <Cloud />
          </span>
          <div>
            <strong>本地工作区</strong>
            <small>{location.host}</small>
          </div>
        </div>
      </aside>
      <div className="workspace-main">
        <div className="bar">
          <button className="icon" onClick={() => setMenu(!menu)} aria-label="切换侧栏">
            <PanelLeft />
          </button>
          <span className="divider" />
          <span className="crumb">配置中心</span>
          <ChevronRight className="crumb" size={14} />
          <strong>{nav[active].name}</strong>
          <div className="right">
            <span className="env">
              <i />
              {data.mode === "dev" ? "开发环境" : data.mode === "start" ? "生产构建" : "独立后台"}
            </span>
            <span className="divider" />
            <a href={data.site} target="_blank" rel="noopener noreferrer">
              访问网站
              <ArrowUpRight size={16} />
            </a>
          </div>
        </div>
        <main id="content">
          {data.mode !== "dev" && (
            <p className="info">当前仅保存本地配置。要更新生产站点，请重新构建并启动。</p>
          )}
          <View data={data} save={save} />
        </main>
      </div>
      <div role="status" className={notice ? "toast" : ""}>
        {notice && (
          <>
            <CircleCheck />
            {notice}
          </>
        )}
      </div>
    </div>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
