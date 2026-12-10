// node --test site/me/case-view.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import * as V from './case-view.mjs';

const TXT = `### 三個選擇
- **A. 叁酒弍沏（首推）**：創意台菜
  - 每人：約 1,000 元
- **B. 富錦樹**：一星
### 我的建議
走 A。
### 要先回答我
- 大概幾個人？
- 預算？
### 來源
- 食記：https://lordcat.net/x https://kaikk.tw/y`;

test('段落分類', () => {
  assert.deepEqual(V.sections(TXT).map((s) => s.kind), ['opts', 'rec', 'ask', 'src']);
  assert.equal(V.kindOf('給幫我排的人：三個選擇'), 'opts');
  assert.equal(V.kindOf('我會怎麼排序'), 'rec');
  assert.equal(V.kindOf('十間 CP 值高的'), 'opts');
});
test('方案卡解析', () => {
  assert.deepEqual(V.option('**A. 叁酒弍沏（首推）**：創意台菜'), { mark: 'A', title: '叁酒弍沏', tag: '首推', desc: '創意台菜' });
  assert.equal(V.option('**3. 老撈**｜麻辣鍋').mark, '3');
  assert.equal(V.option('沒有粗體'), null);
  const it = V.items(V.sections(TXT)[0].lines);
  assert.deepEqual(it[0].sub, ['每人：約 1,000 元']);
});
test('HTML：卡片、來源收起、金額', () => {
  const h = V.claudeHtml(TXT);
  assert.match(h, /cv-opt top/);
  assert.match(h, /<details class="cv-src">/);
  assert.match(h, /class="money">約 1,000 元|class="money">1,000 元/);
  assert.doesNotMatch(V.claudeHtml(TXT, { skipAsk: true }), /大概幾個人/);
  assert.doesNotMatch(V.claudeHtml('<script>x</script>'), /<script>/);
});
test('個案狀態', () => {
  assert.equal(V.caseState({}).step, 0);
  const t = { talk: [{ who: 'claude', at: 2, text: TXT }] };
  assert.equal(V.caseState(t).step, 2);
  assert.deepEqual(V.caseState(t).pending, ['大概幾個人？', '預算？']);
  t.talk.push({ who: 'me', at: 3, text: '6 人' });
  assert.equal(V.caseState(t).step, 3);
  assert.equal(V.caseState({ ...t, doneAt: 1 }).step, 4);
  assert.equal(V.caseState({ talk: [{ who: 'claude', at: 1, text: '### 建議\n好' }] }).step, 1);
});
