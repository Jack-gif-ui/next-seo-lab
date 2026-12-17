import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { build } from "esbuild";

// 直接测试后台实际使用的模型，独立输出，不触碰配置或历史文件。
await build({
  entryPoints: ["admin/model.ts"],
  bundle: true,
  platform: "node",
  format: "cjs",
  external: ["zod"],
  outfile: ".data/admin/test-model.cjs",
});
const { validate, defaults, settings, snapshot } = createRequire(import.meta.url)(
  "../.data/admin/test-model.cjs",
);

test("读取站点真实盘点，保存默认值时不产生额外覆盖", async () => {
  const data = await snapshot();
  assert.equal(data.settings, settings);
  assert.ok(data.rows.some((row) => row.slug === "wireless-charger"));
  assert.deepEqual(validate(defaults), {});
  assert.deepEqual({ ...defaults, ...validate(data.settings) }, data.settings);
});

test("单分区变更只保存该分区", () => {
  const config = structuredClone(defaults);
  config.render.minProducts++;
  assert.deepEqual(validate(config), { render: config.render });
});

test("拒绝站外跳转、循环跳转和失效内链", () => {
  const config = structuredClone(defaults);
  const redirect = config.rules.find((rule) => rule.status === "redirect");
  redirect.redirectTo = "//other.example";
  assert.throws(() => validate(config));
  redirect.redirectTo = redirect.path;
  assert.throws(() => validate(config), /循环/);
  const links = structuredClone(defaults);
  links.links.pinnedLinks[0].targetPath = "https://other.example";
  assert.throws(() => validate(links));
});

test("同一个 URL 不能参加两个运行中的实验", () => {
  const config = structuredClone(defaults);
  config.experiments[1].includeSlugs.push(config.experiments[0].includeSlugs[0]);
  assert.throws(() => validate(config), /其他运行中的实验/);
  config.experiments[1].status = "paused";
  assert.doesNotThrow(() => validate(config));
});

test("拒绝未知模板变量及非法门槛", () => {
  const config = structuredClone(defaults);
  config.templates.titleTemplate = "{unknown}";
  assert.throws(() => validate(config), /模板变量/);
  assert.throws(() => validate({ ...defaults, render: { ...defaults.render, minProducts: 0 } }));
});

test("旧快照保留原顶部模板，并为缺少的底部字段补默认值", () => {
  const old = structuredClone(defaults);
  old.templates.leadIntroTemplate = "Earlier {intro}";
  delete old.templates.bottomDescTemplate;
  const saved = validate(old);
  assert.equal(saved.templates.leadIntroTemplate, "Earlier {intro}");
  assert.equal(saved.templates.bottomDescTemplate, defaults.templates.bottomDescTemplate);
  assert.equal(saved.experiments, undefined);
});

test("单页正文、默认模板和实验字段可独立保存，模板变量受校验", () => {
  const input = structuredClone(defaults);
  const url = "/w/wholesale-travel-adapter.html";
  input.pages[url] = { customTopDesc: "  Top copy  ", customBottomDesc: "First line\nSecond line" };
  input.templates.bottomDescTemplate = "{label} — {bottomDesc}";
  input.experiments[0].treatment.bottomDescTemplate = "{count} options. {bottomDesc}";
  const result = validate(input);
  assert.equal(result.pages[url].customTopDesc, "Top copy");
  assert.equal(result.pages[url].customBottomDesc, "First line\nSecond line");
  assert.equal(result.experiments[0].control.bottomDescTemplate, undefined);
  input.templates.bottomDescTemplate = "{wrongVariable}";
  assert.throws(() => validate(input), /模板变量/);
  input.templates.bottomDescTemplate = "{bottomDesc}";
  input.pages[url].customBottomDesc = "x".repeat(2001);
  assert.throws(() => validate(input), /customBottomDesc/);
});

test("盘点结果与各页实际生效的上下文案一致，跳转和下线页不输出正文", async () => {
  const { rows } = await snapshot();
  for (const row of rows) {
    const page = settings.pages[row.url];
    const top = page?.customTopDesc ?? row.bodyDefaults.topDesc;
    const bottom = page?.customBottomDesc ?? row.bodyDefaults.bottomDesc;
    assert.equal(row.renderedTopDesc, row.httpStatus === 200 ? top : null);
    assert.equal(row.renderedBottomDesc, row.httpStatus === 200 ? bottom : null);
  }
});
