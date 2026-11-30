'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

const html = fs.readFileSync(path.join(__dirname, '../public/remote/index.html'), 'utf8');

test('遥控器内联脚本语法有效', () => {
  const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(match => match[1]);
  assert.ok(scripts.length > 0);
  for (const script of scripts) assert.doesNotThrow(() => new Function(script));
});

test('合集已选内容固定在本地影片库之前', () => {
  const items = html.indexOf('id="colItems"');
  const library = html.indexOf('id="colPickLocal"');
  assert.ok(items >= 0 && library >= 0);
  assert.ok(items < library, '导入再多网站剧集，也不应把已选内容挤到完整片库后面');
  assert.match(html, /已选内容（\$\{c\.items\.length\}）/);
});

test('本地选择器显示可取消的已选清单，完整片库始终随后渲染', () => {
  const selected = html.indexOf("selectedPanel.className = 'tree-selected'");
  const library = html.indexOf("libraryTitle.textContent = '本地影片库'");
  const tree = html.indexOf('container.appendChild(wrapper)');
  assert.ok(selected >= 0 && library >= 0 && tree >= 0);
  assert.ok(selected < library && library < tree);
  assert.match(html, /remove\.onclick = \(\) => \{ selected\.delete\(String\(item\.id\)\); refreshChecks\(\); \}/);
});

test('新建合集可取消创建，已有合集仍只放弃未确认选择', () => {
  assert.match(html, /openColModal\(r\.collection\.id, \{ isNew: true \}\)/);
  assert.match(html, /newCollectionId = isNew \? id : null/);
  assert.match(html, /\$\('colCancel'\)\.textContent = isNew \? '取消创建' : '放弃未确认选择'/);
  const cancel = html.indexOf("$('colCancel').onclick");
  const cancelBody = html.slice(cancel);
  assert.match(cancelBody, /if \(!newCollectionId\)[\s\S]*?classList\.remove\('show'\)[\s\S]*?return;/);
  assert.match(cancelBody, /api\('\/collections\/' \+ newCollectionId, \{ method: 'DELETE' \}\)/);
});
