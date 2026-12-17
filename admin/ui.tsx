import { useEffect, useRef, useState, type ReactNode } from "react";
import { ArrowUpRight, Check, ChevronDown, LoaderCircle, X } from "lucide-react";
import type { Settings } from "@/data/seo-config-db";
import type { Workspace } from "./model";

export type Save = (settings: Settings, summary: string, restore?: string) => Promise<void>;
export type Props = { data: Workspace; save: Save };
export type Close = { close: () => void };
export const statusNames = {
  online: "正常上线",
  noindex: "禁止索引",
  redirect: "308 重定向",
  offline_404: "404 下线",
  offline_410: "410 下线",
};
export const modes = {
  auto: "自动匹配",
  SSG: "SSG · 构建时生成",
  ISR: "ISR · 首次访问生成",
  SSR: "SSR · 每次请求生成",
};
export const anchors = { exact: "关键词", with_count: "关键词 + 商品数", with_price: "关键词 + 最低价" };
export const copyNames = {
  titleTemplate: "标题 Title",
  descriptionTemplate: "搜索摘要 Meta Description",
  h1Template: "主标题 H1",
  leadIntroTemplate: "顶部描述 Top Desc",
  bottomDescTemplate: "底部描述 Bottom Desc",
};
export const vars = ["label", "labelLower", "count", "inStockCount", "minPrice", "intro", "brandList", "topDesc", "bottomDesc"];
export const keys = <T extends object>(obj: T) => Object.keys(obj) as (keyof T & string)[];
export const options = (obj: Record<string, string>) =>
  Object.entries(obj).map(([key, value]) => (
    <option value={key} key={key}>
      {value}
    </option>
  ));
export const number = (n: number) => n.toLocaleString("en-US");

export function Heading({
  title,
  note,
  children,
}: {
  title: string;
  note: string;
  children?: ReactNode;
}) {
  return (
    <div className="heading">
      <div>
        <h1>{title}</h1>
        <p>{note}</p>
      </div>
      <div className="actions">{children}</div>
    </div>
  );
}

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="field">
      <span>{label}</span>
      {children}
      {hint && <small>{hint}</small>}
    </label>
  );
}

export function Select({ children, ...props }: React.ComponentProps<"select">) {
  return (
    <span className="select">
      <select {...props}>{children}</select>
      <ChevronDown size={15} />
    </span>
  );
}

export function External({
  href,
  children,
  label,
}: {
  href: string;
  children?: ReactNode;
  label?: string;
}) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" aria-label={label} title={label}>
      {children}
      <ArrowUpRight size={16} />
    </a>
  );
}

export function Editor({
  title,
  note,
  onSave,
  close,
  submit = "保存配置",
  children,
  drawer = false,
}: {
  title: string;
  note?: string;
  onSave: (form: FormData) => Promise<void>;
  close?: () => void;
  submit?: string;
  children: ReactNode;
  drawer?: boolean;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);
  const warning = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = dialog.current;
    el?.showModal();
    return () => el?.close();
  }, []);
  const form = (
    <form
      aria-label={title}
      method="post"
      action="/api/config"
      onSubmit={async (e) => {
        e.preventDefault();
        if (busy) return;
        setBusy(true);
        setError("");
        try {
          await onSave(new FormData(e.currentTarget));
          close?.();
        } catch (err) {
          setError((err as Error).message);
          requestAnimationFrame(() => warning.current?.focus());
        } finally {
          setBusy(false);
        }
      }}
    >
      <header>
        <div>
          <h2 id="editor-title">{title}</h2>
          {note && <p>{note}</p>}
        </div>
        {close && (
          <button type="button" className="icon" aria-label="关闭" disabled={busy} onClick={close}>
            <X />
          </button>
        )}
      </header>
      <div className="form-content">{children}</div>
      {error && (
        <div className="warning" role="alert" tabIndex={-1} ref={warning}>
          {error}
        </div>
      )}
      <footer>
        {close && (
          <button type="button" onClick={close} disabled={busy}>
            取消
          </button>
        )}
        <button type="submit" className="primary" disabled={busy}>
          {busy ? <LoaderCircle className="spin" /> : <Check />} {busy ? "保存中…" : submit}
        </button>
      </footer>
    </form>
  );
  return close ? (
    <dialog
      className={drawer ? "drawer" : ""}
      ref={dialog}
      aria-labelledby="editor-title"
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) close();
      }}
    >
      {form}
    </dialog>
  ) : (
    <div className="card editor">{form}</div>
  );
}

export function download(content: string, name: string, type: string) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([content], { type }));
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 5000);
}
