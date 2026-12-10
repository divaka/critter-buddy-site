// 個案視窗：把一件待辦的討論（talk）排成「個案」——等你回答、方案卡、我的建議、來源。
// 2026-12-10 使用者：「整列都可以點，點開來用 modal 看完整的回覆，排版漂亮一點」「每個當成討論的個案，內容可能會很多」。
//
// Claude 寫進 talk 的格式（照這個寫，視窗就會自動排成卡片）：
//   ### 標題            → 一段。標題含「要先回答／問你／想確認」＝等你回答；「建議／推薦／排序／結論」＝我的建議；
//                         「方案／選擇／選項／候選／清單」或「十間」之類＝方案卡；「來源／參考／出處」＝來源（收起來）
//   - **A. 名稱（首推）**：一句話   → 方案卡（A／1 變成圓章，括號短字變標籤）
//     - 每人：約 800 元             → 卡片裡的小事實（兩格縮排）
//   | 表格 | 也可以 |               → 表格
// 純函式、不碰 DOM，node 可以直接測（case-view.test.mjs）。

export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const host = (u) => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return u; } };

/** 行內：**粗體**、網址、金額（NT$ 1,200／800 元／25,000＋10%） */
export function inline(x) {
  return esc(x)
    .replace(/\*\*(.+?)\*\*/g, '<b>$1</b>')
    .replace(/(https?:\/\/[^\s<，。）)]+)/g, (u) => `<a href="${u}" target="_blank" rel="noopener">${host(u)} ↗</a>`)
    .replace(/((?:NT\$\s?)?\d[\d,]*(?:[–~-]\d[\d,]*)?\s?(?:元|萬)(?:[／/]\S{1,2})?(?:＋10%)?|NT\$\s?\d[\d,]*(?:[–~-]\d[\d,]*)?)/g, '<span class="money">$1</span>');
}

export function kindOf(h) {
  if (/要先回答|要你回答|問你|想確認|請你決定|等你|你決定/.test(h)) return 'ask';
  if (/來源|參考|出處/.test(h)) return 'src';
  if (/方案|選擇|選項|候選|清單|名單|\d+\s*[間個家種條]|十間|十個/.test(h) && !/建議/.test(h)) return 'opts';
  if (/建議|推薦|排序|結論|我會/.test(h)) return 'rec';
  return 'text';
}

/** 一則訊息 → 段落 [{h, kind, lines}] */
export function sections(text) {
  const out = []; let cur = { h: '', kind: 'text', lines: [] };
  for (const raw of String(text || '').split('\n')) {
    const m = raw.match(/^\s*#{2,4}\s+(.*)$/);
    if (m) { if (cur.h || cur.lines.some((l) => l.trim())) out.push(cur); cur = { h: m[1].trim(), kind: kindOf(m[1]), lines: [] }; continue; }
    cur.lines.push(raw);
  }
  if (cur.h || cur.lines.some((l) => l.trim())) out.push(cur);
  return out;
}

/** 條列（含兩格縮排的子項）→ [{text, sub:[]}]；不是條列的行放 {para} */
export function items(lines) {
  const out = [];
  for (const raw of lines) {
    if (!raw.trim()) continue;
    const sub = raw.match(/^\s{2,}[-•]\s+(.*)$/);
    if (sub && out.length && !out.at(-1).para) { out.at(-1).sub.push(sub[1]); continue; }
    const li = raw.match(/^\s*(?:[-•]|\d+[.、])\s+(.*)$/);
    if (li) out.push({ text: li[1], sub: [] });
    else out.push({ para: raw.trim() });
  }
  return out;
}

/** 「**A. 名稱（首推）**：說明」→ {mark, title, tag, desc} */
export function option(text) {
  const m = text.match(/^\*\*(.+?)\*\*\s*[:：｜|]?\s*(.*)$/);
  if (!m) return null;
  let title = m[1].trim(), mark = '', tag = '';
  const mk = title.match(/^([A-Za-z]|\d{1,2})[.、．:：]\s*/);
  if (mk) { mark = mk[1].toUpperCase(); title = title.slice(mk[0].length); }
  const tg = title.match(/[（(]([^（）()]{1,8})[）)]\s*$/);
  if (tg) { tag = tg[1]; title = title.slice(0, tg.index).trim(); }
  return { mark, title, tag, desc: m[2].trim() };
}

function table(lines) {
  const rows = lines.filter((l) => /^\s*\|/.test(l) && !/^\s*\|[\s:|-]+\|\s*$/.test(l))
    .map((l) => l.trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim()));
  if (!rows.length) return '';
  const [head, ...body] = rows;
  return `<div class="cv-tbl"><table><thead><tr>${head.map((c) => `<th>${inline(c)}</th>`).join('')}</tr></thead><tbody>${body.map((r) => `<tr>${r.map((c) => `<td>${inline(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
}

/** 一般文字段：段落＋條列＋表格 */
export function prose(lines) {
  const out = []; let tbl = [];
  const flushT = () => { if (tbl.length) { out.push(table(tbl)); tbl = []; } };
  let list = [];
  const flushL = () => {
    if (!list.length) return;
    out.push(`<ul>${list.map((i) => `<li>${inline(i.text)}${i.sub.length ? `<ul>${i.sub.map((s) => `<li>${inline(s)}</li>`).join('')}</ul>` : ''}</li>`).join('')}</ul>`);
    list = [];
  };
  for (const raw of lines) {
    if (/^\s*\|/.test(raw)) { flushL(); tbl.push(raw); continue; }
    flushT();
    const [it] = items([raw]);
    if (!it) continue;
    if (it.para) { flushL(); out.push(`<p>${inline(it.para)}</p>`); continue; }
    const sub = raw.match(/^\s{2,}[-•]\s+(.*)$/);
    if (sub && list.length) list.at(-1).sub.push(sub[1]); else list.push(it);
  }
  flushL(); flushT();
  return out.join('');
}

const fact = (s) => {
  const m = s.match(/^([^：:]{1,8})[：:]\s*(.+)$/);
  return m ? `<li><span class="k">${esc(m[1])}</span><span class="v">${inline(m[2])}</span></li>` : `<li><span class="v">${inline(s)}</span></li>`;
};

function optsHtml(sec) {
  const its = items(sec.lines);
  const cards = [], rest = [];
  for (const it of its) {
    const o = !it.para && option(it.text);
    if (o) cards.push({ ...o, sub: it.sub }); else rest.push(it);
  }
  if (!cards.length) return prose(sec.lines);
  const head = rest.filter((r) => r.para).map((r) => `<p>${inline(r.para)}</p>`).join('');
  return `${head}<div class="cv-opts ${cards.length > 4 ? 'many' : ''}">${cards.map((c, i) => `
    <article class="cv-opt ${/首推|推薦|最划算|最推/.test(c.tag) ? 'top' : ''}" style="--i:${i}">
      <div class="oh"><span class="mk">${esc(c.mark || i + 1)}</span><h5>${inline(c.title)}</h5>${c.tag ? `<span class="otag">${esc(c.tag)}</span>` : ''}</div>
      ${c.desc ? `<p>${inline(c.desc)}</p>` : ''}
      ${c.sub.length ? `<ul class="facts">${c.sub.map(fact).join('')}</ul>` : ''}
    </article>`).join('')}</div>`;
}

function srcHtml(sec) {
  const links = [];
  for (const it of items(sec.lines)) {
    const t = it.para || it.text;
    const urls = t.match(/https?:\/\/[^\s，。）)]+/g) || [];
    const label = t.split(/https?:\/\//)[0].replace(/[：:、,，\s]+$/, '').trim();
    urls.forEach((u, i) => links.push({ u, label: i === 0 && label ? label : host(u) }));
    for (const s of it.sub || []) (s.match(/https?:\/\/[^\s，。）)]+/g) || []).forEach((u) => links.push({ u, label: host(u) }));
  }
  if (!links.length) return prose(sec.lines);
  return `<details class="cv-src"><summary>📚 ${esc(sec.h || '來源')} <span class="n">${links.length}</span></summary>
    <div class="links">${links.map((l) => `<a href="${esc(l.u)}" target="_blank" rel="noopener"><b>${esc(l.label)}</b><small>${esc(host(l.u))}</small></a>`).join('')}</div></details>`;
}

/** 等你回答的題目（從段落取條列，沒有條列就整段一題） */
export function asks(sec) {
  const its = items(sec.lines);
  const qs = its.filter((i) => !i.para).map((i) => i.text);
  return qs.length ? qs : its.map((i) => i.para).filter(Boolean);
}

const ICON = { rec: '💡', opts: '🧭', text: '📝', ask: '🙋' };

/** Claude 的一則回覆 → 卡片 HTML（skipAsk：等你回答已經釘在最上面就不重複） */
export function claudeHtml(text, { skipAsk = false } = {}) {
  return sections(text).map((s) => {
    if (s.kind === 'src') return srcHtml(s);
    if (s.kind === 'ask') {
      if (skipAsk) return '';
      return `<section class="cv-sec ask"><h4><i>🙋</i>${inline(s.h)}</h4><ol>${asks(s).map((q) => `<li>${inline(q)}</li>`).join('')}</ol></section>`;
    }
    const body = s.kind === 'opts' ? optsHtml(s) : prose(s.lines);
    return `<section class="cv-sec ${s.kind}">${s.h ? `<h4><i>${ICON[s.kind]}</i>${inline(s.h)}</h4>` : ''}${body}</section>`;
  }).join('');
}

/** 個案狀態：記下 → 有建議 → 等你回答 → 等 Claude 接手 → 完成 */
export function caseState(t) {
  const talk = Array.isArray(t?.talk) ? t.talk : [];
  const last = talk.at(-1);
  const lastC = [...talk].reverse().find((m) => m.who === 'claude');
  const pending = lastC && last === lastC ? sections(lastC.text).filter((s) => s.kind === 'ask').flatMap(asks) : [];
  let step, label;
  if (t?.doneAt) { step = 4; label = '完成了'; }
  else if (!talk.length) { step = 0; label = '還沒討論'; }
  else if (last.who === 'me') { step = 3; label = '等 Claude 接手'; }
  else if (pending.length) { step = 2; label = '等你回答'; }
  else { step = 1; label = '有建議了'; }
  return { step, label, pending, lastC, count: talk.length, lastAt: last?.at || 0, lastClaudeAt: lastC?.at || 0 };
}
