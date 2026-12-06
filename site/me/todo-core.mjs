// 待辦中心的規則（網頁 todo/index.html 用；小怪獸 board-critter-term 的 hooks/butler.ts 有同一套合併規則，兩邊一起改）
//
// 資料在 Firestore knowmad-ai-center（只准本人）：
//   fox_todos/mine  { items: Todo[], updatedAt }      我的待辦：網頁、小怪獸都會寫
//   fox_todos/done  { map: { 來源待辦id: 打勾時間 } }    各專案待辦按過「做了」（30 天）：網頁、小怪獸都會寫
//   fox_todos/feed  { at, platforms, items }          小怪獸巡回來的各專案待辦快照（唯讀；隱私類來源不放）
//
// Todo = { id, text, at 建立, u 最後修改, doneAt?, deleted?, star?, due? 'YYYY-MM-DD', note?, from? 'me'|'claude'|'web' }

export const DONE_KEEP_MS = 30 * 86_400_000;
export const TOMB_KEEP_MS = 30 * 86_400_000;

const stamp = (t) => Number(t?.u ?? t?.at ?? 0);

/** 兩邊的我的待辦合在一起：同一件取最後修改的；刪掉的留墓碑 30 天（不然另一邊會把它同步回來） */
export function mergeTodos(a = [], b = [], now = Date.now()) {
  const byId = new Map();
  for (const t of [...a, ...b]) {
    if (!t || typeof t.id !== 'string') continue;
    const old = byId.get(t.id);
    if (!old || stamp(t) > stamp(old)) byId.set(t.id, t);
  }
  return [...byId.values()]
    .filter((t) => !(t.deleted && now - stamp(t) > TOMB_KEEP_MS))
    // 做完超過 30 天的收掉
    .filter((t) => !(t.doneAt && now - t.doneAt > DONE_KEEP_MS))
    .sort((x, y) => x.at - y.at);
}

/** 打勾紀錄合在一起：取較晚的時間，過期的丟掉 */
export function mergeDone(a = {}, b = {}, now = Date.now()) {
  const out = {};
  for (const m of [a, b]) for (const [k, v] of Object.entries(m || {})) if (now - v < DONE_KEEP_MS && !(out[k] >= v)) out[k] = v;
  return out;
}

let seq = 0;
export function newTodo(text, now = Date.now(), extra = {}) {
  seq = (seq + 1) % 1000;
  return { id: `t${now.toString(36)}${seq.toString(36)}`, text: String(text).trim().slice(0, 120), at: now, u: now, from: 'web', ...extra };
}

/** 一行輸入 → 幾件（換行、「、」「；」分開；去掉開頭的「- 」「1.」） */
export function parseTodoText(text) {
  return String(text || '')
    .split(/\n|；|;|、/)
    .map((s) => s.replace(/^\s*(待辦|todo|TODO)\s*[:：]\s*/, '').replace(/^\s*([-*•・]|\d+[.、)])\s*/, '').trim())
    .filter(Boolean)
    .map((s) => s.slice(0, 120))
    .slice(0, 20);
}

export const ymd = (d) => {
  const x = new Date(d);
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;
};

/** 期限：剩幾天（負數＝過期） */
export function daysLeft(due, now = Date.now()) {
  if (!due) return null;
  const a = new Date(`${due}T00:00:00`);
  const b = new Date(`${ymd(now)}T00:00:00`);
  return Math.round((a - b) / 86_400_000);
}

export function dueLabel(due, now = Date.now()) {
  const n = daysLeft(due, now);
  if (n === null) return '';
  if (n < 0) return `過期 ${-n} 天`;
  if (n === 0) return '今天';
  if (n === 1) return '明天';
  if (n <= 6) return `${n} 天後`;
  return due.slice(5).replace('-', '/');
}

/** 我的待辦排序：重要 → 有期限（近的先）→ 新增順序 */
export function sortMine(list, now = Date.now()) {
  const key = (t) => [t.star ? 0 : 1, t.due ? daysLeft(t.due, now) : 9999, t.at];
  return [...list].sort((x, y) => {
    const a = key(x), b = key(y);
    for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return a[i] - b[i];
    return 0;
  });
}

/** 待辦型的來源排前面 */
const TODO_FIRST = ['projects', 'opsTodo', 'badminton', 'attention', 'okr', 'quotes'];

/** 網頁要的整理好的資料 */
export function model({ mine = [], done = {}, feed = null, now = Date.now() }) {
  const live = mine.filter((t) => !t.deleted);
  const open = sortMine(live.filter((t) => !t.doneAt), now);
  const star = open.filter((t) => t.star);
  const rest = open.filter((t) => !t.star);
  const items = (feed?.items || []).filter((i) => !(i.id in done));
  const urgent = items.filter((i) => i.urgency >= 2).sort((a, b) => b.urgency - a.urgency).slice(0, 5);
  const groups = [];
  for (const i of items) {
    if (urgent.includes(i)) continue;
    let g = groups.find((x) => x.id === i.platform);
    if (!g) {
      const p = feed?.platforms?.find((x) => x.id === i.platform);
      g = { id: i.platform, name: p?.name || i.platform, icon: i.icon || p?.icon || '•', items: [] };
      groups.push(g);
    }
    g.items.push(i);
  }
  const rank = (id) => { const r = TODO_FIRST.indexOf(id); return r < 0 ? 99 : r; };
  groups.sort((a, b) => rank(a.id) - rank(b.id) || b.items.length - a.items.length);
  const today = ymd(now);
  const doneMine = live.filter((t) => t.doneAt && ymd(t.doneAt) === today);
  const doneFeed = Object.entries(done).filter(([, at]) => ymd(at) === today);
  const doneN = doneMine.length + doneFeed.length;
  // 今天的焦點：我的待辦（重要＋今天到期以前的，沒有就全部）＋急事
  const dueSoon = open.filter((t) => t.star || (t.due && daysLeft(t.due, now) <= 0));
  const focusN = (dueSoon.length || open.length) + urgent.length;
  return { open, star, rest, urgent, groups, doneMine, doneN, focusN, total: doneN + focusN, streak: streakOf(live, done, now) };
}

/** 連續幾天有完成事情（今天還沒做也算延續昨天） */
export function streakOf(mine = [], done = {}, now = Date.now()) {
  const days = new Set([...mine.filter((t) => t.doneAt).map((t) => ymd(t.doneAt)), ...Object.values(done).map((at) => ymd(at))]);
  let d = new Date(`${ymd(now)}T12:00:00`);
  if (!days.has(ymd(d))) d = new Date(d - 86_400_000);
  let n = 0;
  while (days.has(ymd(d))) { n++; d = new Date(d - 86_400_000); }
  return n;
}
