import data from './data.js'

const MAX = 5
const tree = document.querySelector('#tree')
const card = document.querySelector('#card')
const all = [data.root, ...data.branches.flatMap(b => b.nodes)]
const nodes = all.slice(1)
let when = 'level'
let picked = null

const el = (tag, cls, text) => {
  const x = document.createElement(tag)
  if (cls) x.className = cls
  if (text !== undefined) x.textContent = text
  return x
}

function gem(n, row) {
  const b = el('button', 'gem')
  b.dataset.id = n.id
  b.style.setProperty('--d', `${row * 70}ms`)
  const face = el('span', 'face')
  if (n.id === 'jack') {
    const img = el('img')
    img.src = '../assets/favicon.svg'
    img.alt = ''
    face.append(img)
  } else face.textContent = n.emoji
  face.append(el('i', 'lv'))
  b.append(face, el('span', 'name', n.name))
  b.addEventListener('click', () => pick(n.id, true))
  return b
}

const root = el('div', 'root')
root.append(gem(data.root, 0))
const cols = el('div', 'cols')
for (const br of data.branches) {
  const col = el('section', 'col')
  col.append(el('h2', '', br.name), ...br.nodes.map((n, i) => gem(n, i + 1)))
  cols.append(col)
}
tree.append(root, cols)

function light() {
  for (const n of all) {
    const b = tree.querySelector(`[data-id="${n.id}"]`)
    b.dataset.lv = n[when]
    b.querySelector('.lv').textContent = n[when]
    b.setAttribute('aria-label', `${n.name}，${n.job}，${n[when]} 級`)
  }
  document.querySelector('#sum').textContent = nodes.reduce((s, n) => s + n[when], 0)
  document.querySelector('#lit').textContent = `亮 ${nodes.filter(n => n[when] > 0).length}/${nodes.length} 顆`
  for (const b of document.querySelectorAll('[data-when]')) b.setAttribute('aria-pressed', String(b.dataset.when === when))
}

const bar = (label, ok, total) => {
  const r = el('div', 'bar-row')
  const track = el('span', 'track')
  const fill = el('span', 'fill')
  fill.style.width = `${total === 0 ? 0 : (ok / total) * 100}%`
  track.append(fill)
  r.append(el('span', '', label), track, el('span', 'num', `${ok}/${total}`))
  return r
}

function pick(id, open) {
  const n = all.find(x => x.id === id) ?? data.root
  picked = n.id
  for (const b of tree.querySelectorAll('.gem')) b.setAttribute('aria-pressed', String(b.dataset.id === picked))
  const close = el('button', 'close', '✕')
  close.setAttribute('aria-label', '關閉')
  close.addEventListener('click', () => {
    card.classList.remove('open')
    tree.querySelector(`[data-id="${picked}"]`).focus()
  })
  const stars = el('p', 'stars', '★'.repeat(n[when]) + '☆'.repeat(MAX - n[when]))
  stars.setAttribute('aria-label', `${n[when]} 級，滿級 ${MAX}`)
  const tips = el('ul')
  tips.append(...n.tips.map(t => el('li', '', t)))
  card.replaceChildren(close, el('h2', '', `${n.emoji} ${n.name}`), el('p', 'job', n.job), stars, el('p', 'short', `「${n.short}」`), bar('學之前', n.before, n.q), bar('學之後', n.ok, n.total), tips)
  card.scrollTop = 0
  if (open) {
    card.classList.add('open')
    history.replaceState(null, '', `#${n.id}`)
    // 手機的卡片從底下蓋上來：把點的那顆捲到上半部
    if (matchMedia('(max-width: 900px)').matches) {
      const top = tree.querySelector(`[data-id="${n.id}"]`).getBoundingClientRect().top
      if (top > innerHeight * 0.3 || top < 60) scrollBy({ top: top - innerHeight * 0.18, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
    }
  }
}

for (const b of document.querySelectorAll('[data-when]'))
  b.addEventListener('click', () => {
    when = b.dataset.when
    light()
    pick(picked, false)
  })
addEventListener('keydown', e => e.key === 'Escape' && card.classList.remove('open'))

light()
const wanted = location.hash.slice(1)
pick(all.some(n => n.id === wanted) ? wanted : 'jack', all.some(n => n.id === wanted))
