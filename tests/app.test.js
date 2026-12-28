'use strict';
/**
 * 《纸间》静态断言 · 12 条（与 docs/03-测试报告.md AT-01…AT-12 对应）
 * 承诺类需求用源码结构守着，零依赖、离线可跑。
 */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');

test('AT-01 无外部请求', () => {
  for (const p of [/<script\s+src=/i, /<link\s+/i, /@import/i, /\bfetch\s*\(/, /XMLHttpRequest/]) {
    assert.equal(p.test(html), false, '命中外部请求: ' + p);
  }
});

test('AT-02 存储键唯一且带前缀', () => {
  const keys = [...html.matchAll(/localStorage\.(?:getItem|setItem|removeItem)\(\s*([A-Za-z_$][\w$]*|'[^']+'|"[^"]+")/g)]
    .map(m => m[1].trim());
  assert.ok(keys.length > 0);
  assert.ok(keys.every(k => k === 'KEY' || k === "'zhijian.v1'"), '出现非唯一键: ' + keys);
  assert.match(html, /const KEY = 'zhijian\.v1'/);
});

test('AT-03 10 个默认分区以 builtin: true 写入', () => {
  const a = html.indexOf('const DEFAULT_PARTS');
  assert.ok(a > 0);
  const seg = html.slice(a, html.indexOf('];', a));
  assert.equal((seg.match(/'/g) || []).length / 2, 10);
  assert.match(html, /DEFAULT_PARTS\.map\([\s\S]*?builtin:\s*true/);
});

test('AT-04 5 套字体与 data-font 选择器一一对应', () => {
  const a = html.indexOf('const FONTS');
  assert.ok(a > 0);
  const seg = html.slice(a, html.indexOf('];', a));
  const ids = [...seg.matchAll(/id:\s*'([^']+)'/g)].map(m => m[1]);
  assert.deepEqual(ids, ['song', 'kai', 'hei', 'yuan', 'mono']);
  for (const id of ids) assert.ok(html.includes(`data-font="${id}"`), id + ' 缺少选择器');
});

test('AT-05 44px 热区规则存在', () => {
  assert.ok((html.match(/min-height:44px/g) || []).length >= 10);
  assert.match(html, /\.swatch[^}]*44px/);
});

test('AT-06 安全区与软键盘处理存在', () => {
  assert.ok((html.match(/env\(safe-area-inset-/g) || []).length >= 8);
  assert.match(html, /visualViewport/);
  assert.match(html, /function fitSheet/);
});

test('AT-07 导出 Markdown 函数存在', () => {
  assert.match(html, /function exportMd/);
  assert.match(html, /text\/markdown/);
  assert.match(html, /##\s/);
});

test('AT-08 导入解析与归一化存在', () => {
  assert.match(html, /JSON\.parse/);
  assert.match(html, /normalizeEntry/);
  assert.match(html, /#fileIn/);
  assert.match(html, /Array\.isArray/);
});

test('AT-09 对比度变量成对存在', () => {
  const a = html.indexOf('function palette');
  assert.ok(a > 0, '缺少 palette');
  const seg = html.slice(a, a + 800);
  for (const k of ['bg', 'ink', 'bg2', 'ink2', 'ink3']) assert.ok(seg.includes(k), k + ' 缺失');
});

test('AT-10 时间轴渲染函数存在', () => {
  assert.match(html, /function renderWeek/);
  assert.match(html, /function weekDates/);
  assert.match(html, /class="wrow|'wrow'/);
  assert.match(html, /'band'|class="band/);
});

test('AT-11 无 eval', () => {
  assert.equal(/\beval\s*\(/.test(html), false);
  assert.equal(/new Function/.test(html), false);
});

test('AT-12 单文件自包含', () => {
  assert.equal(/<script\s+src=/i.test(html), false);
  assert.equal(/url\(['"]?(?!data:)/.test(html), false);
  assert.ok(Buffer.byteLength(html, 'utf8') < 100000, '体积超出单文件合理上限');
});
