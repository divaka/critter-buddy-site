// 小怪獸夥伴官網：用跟終端機一模一樣的引擎畫，訪客可以直接跟牠玩。
import { drawScene, eyesOf, layoutOf, periodOf, type Face, type Pose, type Weather } from './engine/sprites'
import { STILL_ACTS, type Act, type Buddy } from './engine/acts'
import { EVENTS, eventByAsk, pickEvent, type EventDef } from './engine/events'
import { sceneOf, type Scene } from './engine/critter'
import type { Place } from './engine/places'
import { TAIPEI_PLACES } from './engine/places-taipei'
import { TAIPEI_PLACES_2 } from './engine/places-taipei2'
import { WORLD_PLACES } from './engine/places-world'

const TAIPEI: Place[] = [...TAIPEI_PLACES, ...TAIPEI_PLACES_2]
const ALL: Place[] = [...TAIPEI, ...WORLD_PLACES]
const HOME = TAIPEI[0]!
const $ = <T extends HTMLElement>(s: string, root: ParentNode = document) => root.querySelector(s) as T
const $$ = <T extends HTMLElement>(s: string, root: ParentNode = document) => [...root.querySelectorAll(s)] as T[]

// ---------- 小工具 ----------

const kindOf = (code: number): Weather =>
  code <= 1 ? 'clear' : code === 2 ? 'partly' : code === 3 || code === 45 || code === 48 ? 'cloudy' : (code >= 71 && code <= 77) || code === 85 || code === 86 ? 'snow' : code >= 95 ? 'storm' : 'rain'
const ICON: Record<Weather, string> = { clear: '☀️', partly: '⛅', cloudy: '☁️', rain: '🌧️', snow: '❄️', storm: '⛈️' }
const placeLine = (p: Place) => (p.area === 'world' ? `飛到${p.flag ?? ''}${p.name}了！` : `今天在${p.name}散步～`)
const placeByName = (q: string) => {
  const t = q.replace(/旅行|出國|飛去|飛到|帶我去|我想去|去|到|玩|看看/g, '').trim()
  if (t === '') return undefined
  return ALL.find(p => p.name === t) ?? ALL.find(p => t.includes(p.name) || p.name.includes(t))
}
const taipeiNow = () => {
  const d = new Date(Date.now() + 8 * 3_600_000)
  return { date: d.toISOString().slice(0, 10), h: d.getUTCHours() + d.getUTCMinutes() / 60 }
}

/** 一張畫布：引擎畫好的像素直接貼上去 */
function paint(cv: HTMLCanvasElement, px: number[][]) {
  const h = px.length
  const w = px[0]!.length
  if (cv.width !== w || cv.height !== h) {
    cv.width = w
    cv.height = h
  }
  const ctx = cv.getContext('2d')!
  const img = ctx.createImageData(w, h)
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const c = px[y]![x]!
      const o = (y * w + x) * 4
      img.data[o] = (c >> 16) & 255
      img.data[o + 1] = (c >> 8) & 255
      img.data[o + 2] = c & 255
      img.data[o + 3] = 255
    }
  ctx.putImageData(img, 0, 0)
}

// ---------- 聲音（預設關，按 🔇 打開）----------

let soundOn = false
const play = (name: string) => {
  if (!soundOn) return
  const a = new Audio(`assets/voice/${name}.wav`)
  a.volume = 0.8
  void a.play().catch(() => undefined)
}

// ---------- 真實天氣（Open-Meteo，免金鑰）----------

type Real = { kind: Weather; temp: number; min: number; max: number; pop: number; localHour: number }
const realCache = new Map<string, Real>()
async function realWeather(p: Place): Promise<Real | null> {
  const lat = p.lat ?? 25.033
  const lon = p.lon ?? 121.5654
  const key = `${lat},${lon}`
  if (realCache.has(key)) return realCache.get(key)!
  try {
    const r = await fetch(
      `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,weather_code&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max&forecast_days=1&timezone=auto`,
    )
    const j = await r.json()
    const t = String(j.current.time)
    const real: Real = {
      kind: kindOf(Number(j.current.weather_code)),
      temp: Math.round(Number(j.current.temperature_2m)),
      min: Math.round(Number(j.daily.temperature_2m_min[0])),
      max: Math.round(Number(j.daily.temperature_2m_max[0])),
      pop: Number(j.daily.precipitation_probability_max[0] ?? 0),
      localHour: Number(t.slice(11, 13)) + Number(t.slice(14, 16)) / 60,
    }
    realCache.set(key, real)
    return real
  } catch {
    return null
  }
}

// ---------- 主舞台 ----------

type HourMode = 'auto' | 'dawn' | 'day' | 'dusk' | 'night'
type SkyMode = 'auto' | 'clear' | 'rain' | 'snow'
const HOURS: Record<Exclude<HourMode, 'auto'>, number> = { dawn: 6, day: 12, dusk: 17.5, night: 21 }

const st = {
  place: Math.random() < 0.5 ? TAIPEI[Math.floor(Math.random() * TAIPEI.length)]! : WORLD_PLACES[Math.floor(Math.random() * WORLD_PLACES.length)]!,
  hourMode: 'auto' as HourMode,
  skyMode: 'auto' as SkyMode,
  real: null as Real | null,
  ev: null as EventDef | null,
  evUntil: 0,
  cheerUntil: 0,
  say: '',
  sayUntil: 0,
  chatting: false,
  talkUntil: 0,
  tick: 0,
}

const stageCv = $<HTMLCanvasElement>('#stage-canvas')
const stageBox = $<HTMLDivElement>('#stage')
const bubble = $<HTMLDivElement>('#bubble')
const eyeBtn = $<HTMLButtonElement>('#eye')
const chip = $<HTMLButtonElement>('#chip')
let COLS = 112
let ROWS = 40
const GROUND_ROWS = 1

function sizeStage() {
  const wpx = stageBox.clientWidth
  // 解析度拉高，小怪獸（最大 4 倍）就不會塞滿舞台，上面也有位置放泡泡
  COLS = wpx < 520 ? 120 : wpx < 900 ? 180 : 240
  ROWS = wpx < 520 ? 44 : wpx < 900 ? 50 : 60
}

function hourNow(): number {
  if (st.hourMode !== 'auto') return HOURS[st.hourMode]
  return st.real?.localHour ?? taipeiNow().h
}
function sceneNow(): Scene {
  const h = hourNow()
  const sc = sceneOf(taipeiNow().date, Math.floor(h))
  return { ...sc, night: h < 6 || h >= 18.5 }
}
function weatherNow(): Weather | undefined {
  if (st.skyMode === 'clear') return 'clear'
  if (st.skyMode === 'rain') return 'rain'
  if (st.skyMode === 'snow') return 'snow'
  return st.real?.kind
}

function speak(text: string, ms = 6000) {
  st.say = text
  st.sayUntil = Date.now() + ms
}

function stageInput() {
  const now = Date.now()
  const ev = st.ev !== null && now < st.evUntil ? st.ev : null
  const pose: Pose = now < st.cheerUntil ? 'jump' : 'bob'
  const face: Face = st.chatting && now < st.talkUntil ? (Math.floor(st.tick / 2) % 2 ? 'talk' : 'open') : pose === 'jump' ? 'happy' : st.tick % 28 === 0 ? 'blink' : 'open'
  const w = weatherNow()
  return {
    columns: COLS,
    rows: ROWS,
    scene: sceneNow(),
    pose,
    face,
    prop: pose === 'jump' ? ('heart' as const) : null,
    tick: st.tick,
    hour: hourNow(),
    place: st.place,
    groundRows: GROUND_ROWS,
    umbrella: w === 'rain' || w === 'storm',
    ...(w !== undefined ? { weather: w } : {}),
    ...(ev !== null && pose !== 'jump' ? { act: ev.act as Act } : {}),
    ...(ev?.buddy !== undefined && pose !== 'jump' ? { buddy: ev.buddy as Buddy } : {}),
  }
}

function drawStage() {
  const inp = stageInput()
  paint(stageCv, drawScene(inp).px)
  // 泡泡：在小怪獸頭上
  const lay = layoutOf(COLS, ROWS * 2, 'bob', 0, GROUND_ROWS)
  const now = Date.now()
  const text = st.chatting && now >= st.sayUntil ? '👂 我在聽～說吧' : now < st.sayUntil ? st.say : st.ev !== null && now < st.evUntil ? st.ev.line : placeLine(st.place)
  if (bubble.dataset.text !== text) {
    bubble.textContent = text
    bubble.dataset.text = text
  }
  bubble.style.left = `${((lay.baseX + lay.cw / 2) / COLS) * 100}%`
  bubble.style.top = `${(Math.max(14, lay.topY - 2) / (ROWS * 2)) * 100}%`
  // 眼睛：身體不動的時候才能點
  const still = inp.act === undefined || STILL_ACTS.has(inp.act)
  const ey = eyesOf(COLS, ROWS * 2, inp.pose, st.tick, GROUND_ROWS)
  eyeBtn.hidden = !still || inp.pose === 'jump'
  eyeBtn.style.left = `${(ey.x0 / COLS) * 100}%`
  eyeBtn.style.top = `${(ey.y0 / (ROWS * 2)) * 100}%`
  eyeBtn.style.width = `${((ey.x1 - ey.x0) / COLS) * 100}%`
  eyeBtn.style.height = `${((ey.y1 - ey.y0) / (ROWS * 2)) * 100}%`
  // 地上的天氣標籤
  const r = st.real
  chip.textContent = r !== null ? `📍${st.place.flag ?? ''}${st.place.name} ${r.temp}°（${r.min}–${r.max}°）${ICON[r.kind]} 降雨 ${r.pop}%` : `📍${st.place.flag ?? ''}${st.place.name}`
}

async function goTo(p: Place, say = true) {
  st.place = p
  st.real = null
  st.ev = null
  st.cheerUntil = Date.now() + 2500
  if (say) speak(placeLine(p), 5000)
  drawStage()
  st.real = await realWeather(p)
  syncPlaceButtons()
}

function perform(ev: EventDef, secs = 30) {
  st.ev = ev
  st.evUntil = Date.now() + secs * 1000
  st.sayUntil = 0
}

function travel() {
  let next = st.place
  for (let k = 0; k < 8 && next.id === st.place.id; k++) next = Math.random() < 0.5 ? TAIPEI[Math.floor(Math.random() * TAIPEI.length)]! : WORLD_PLACES[Math.floor(Math.random() * WORLD_PLACES.length)]!
  void goTo(next)
}

// 閒著時隨機做事（一半時間發呆）
setInterval(() => {
  if (st.chatting || Date.now() < st.evUntil) return
  if (Math.random() < 0.45) {
    st.ev = null
    return
  }
  const w = weatherNow()
  const ev = pickEvent({ work: 'idle', period: periodOf(hourNow(), sceneNow().night), ...(w !== undefined ? { weather: w } : {}), ground: st.place.ground, area: st.place.area }, Math.random(), st.ev?.id)
  if (ev !== undefined) perform(ev, 14 + Math.random() * 12)
}, 9000)

// ---------- 聊天（網頁版：不連 AI，聽得懂表演、旅行、打招呼）----------

const chatBox = $<HTMLFormElement>('#chat')
const chatIn = $<HTMLInputElement>('#chat-input')
const HELLO = ['嗨嗨！今天過得好嗎？', '我在這裡陪你喔', '要不要叫我表演？說「跳舞」看看', '想去哪裡？說「去巴黎」我就飛過去', '嘿嘿，被你發現我在偷懶']
let helloN = 0

function openChat(on: boolean) {
  st.chatting = on
  chatBox.hidden = !on
  stageBox.classList.toggle('chatting', on)
  if (on) {
    st.ev = null
    st.evUntil = 0
    play('listen')
    chatIn.focus()
  } else play('bye')
}

function answer(q: string) {
  const text = q.trim()
  if (text === '') return
  let reply: string
  if (/回家|回台北/.test(text)) {
    void goTo(HOME, false)
    reply = '好～回台北囉！'
  } else if (placeByName(text) !== undefined && !/跳|打|玩電動/.test(text)) {
    const p = placeByName(text)!
    void goTo(p, false)
    reply = `出發！${placeLine(p)}`
  } else if (/旅行|出國|換個地方/.test(text)) {
    travel()
    reply = '我們去旅行吧！'
  } else {
    const ev = eventByAsk(text)
    if (ev !== undefined) {
      perform(ev)
      reply = `好呀！${ev.line}`
      st.chatting = false
      chatBox.hidden = true
      stageBox.classList.remove('chatting')
    } else reply = HELLO[helloN++ % HELLO.length]!
  }
  speak(reply, 7000)
  st.talkUntil = Date.now() + 2200
  st.cheerUntil = Date.now() + 1500
}

chatBox.addEventListener('submit', e => {
  e.preventDefault()
  answer(chatIn.value)
  chatIn.value = ''
})
$$('[data-say]').forEach(b => b.addEventListener('click', () => answer(b.dataset.say!)))
eyeBtn.addEventListener('click', () => openChat(!st.chatting))
$('#chat-close').addEventListener('click', () => openChat(false))
bubble.addEventListener('click', () => {
  const PET = ['嘿嘿，好癢～', '摸摸頭，好舒服。', '你找我嗎？', '我一直都在喔。', '今天的你也很棒。', '噗嚕嚕～', '抱一個！']
  speak(PET[Math.floor(Math.random() * PET.length)]!, 4000)
  st.cheerUntil = Date.now() + 1800
  play('pet')
})

// ---------- 工具列 ----------

$('#go').addEventListener('click', travel)
$('#home').addEventListener('click', () => void goTo(HOME))
$('#sound').addEventListener('click', e => {
  soundOn = !soundOn
  ;(e.currentTarget as HTMLElement).textContent = soundOn ? '🔊 聲音開' : '🔇 聲音關'
  if (soundOn) play('listen')
})
function seg(name: string, set: (v: string) => void) {
  $$<HTMLButtonElement>(`[data-${name}]`).forEach(b =>
    b.addEventListener('click', () => {
      $$(`[data-${name}]`).forEach(x => x.setAttribute('aria-pressed', 'false'))
      b.setAttribute('aria-pressed', 'true')
      set(b.dataset[name]!)
    }),
  )
}
seg('hour', v => (st.hourMode = v as HourMode))
seg('sky', v => (st.skyMode = v as SkyMode))
chip.addEventListener('click', () => {
  const r = st.real
  if (r !== null) speak(`${st.place.name}現在 ${r.temp} 度，今天 ${r.min} 到 ${r.max} 度`, 5000)
})

// ---------- 小舞台：功能卡、說明圖解、事件圖鑑用 ----------

type Mini = { cv: HTMLCanvasElement; input: () => Parameters<typeof drawScene>[0]; live: boolean }
const minis: Mini[] = []

function mini(cv: HTMLCanvasElement, o: { place?: Place; act?: Act; buddy?: Buddy; hour?: number; weather?: Weather; face?: Face; pose?: Pose; cols?: number; rows?: number }) {
  const m: Mini = {
    cv,
    live: false,
    input: () => {
      const h = o.hour ?? 12
      return {
        columns: o.cols ?? 56,
        rows: o.rows ?? 22,
        scene: { ...sceneOf(taipeiNow().date, Math.floor(h)), night: h < 6 || h >= 18.5 },
        pose: o.pose ?? 'bob',
        face: o.face === 'talk' ? (Math.floor(st.tick / 2) % 2 ? 'talk' : 'open') : o.face ?? 'open',
        prop: null,
        tick: st.tick,
        hour: h,
        place: o.place ?? HOME,
        groundRows: 0,
        umbrella: o.weather === 'rain',
        ...(o.weather !== undefined ? { weather: o.weather } : {}),
        ...(o.act !== undefined ? { act: o.act } : {}),
        ...(o.buddy !== undefined ? { buddy: o.buddy } : {}),
      }
    },
  }
  paint(cv, drawScene(m.input()).px)
  minis.push(m)
  return m
}

const io = new IntersectionObserver(es => es.forEach(e => {
  const m = minis.find(x => x.cv === e.target)
  if (m !== undefined) m.live = e.isIntersecting
}))

function placeOf(id: string) {
  return ALL.find(p => p.id === id) ?? HOME
}

// 有 data-act 的畫布：功能卡、說明圖解
$$<HTMLCanvasElement>('canvas[data-act], canvas[data-face], canvas[data-place], canvas[data-hour], canvas[data-weather]').forEach(cv => {
  const d = cv.dataset
  mini(cv, {
    ...(d.place ? { place: placeOf(d.place) } : {}),
    ...(d.act ? { act: d.act as Act } : {}),
    ...(d.buddy ? { buddy: d.buddy as Buddy } : {}),
    ...(d.hour ? { hour: Number(d.hour) } : {}),
    ...(d.weather ? { weather: d.weather as Weather } : {}),
    ...(d.face ? { face: d.face as Face } : {}),
    ...(d.pose ? { pose: d.pose as Pose } : {}),
    ...(d.cols ? { cols: Number(d.cols) } : {}),
    ...(d.rows ? { rows: Number(d.rows) } : {}),
  })
  io.observe(cv)
})

// ---------- 地點圖鑑（90 個）----------

const placeGrid = $<HTMLDivElement>('#places')
let galleryNight = false
function placeCard(p: Place) {
  const b = document.createElement('button')
  b.className = 'place'
  b.dataset.id = p.id
  b.innerHTML = `<canvas width="48" height="32"></canvas><span>${p.flag ?? ''}${p.name}</span>`
  b.addEventListener('click', () => {
    void goTo(p)
    stageBox.scrollIntoView({ behavior: 'smooth', block: 'center' })
  })
  return b
}
function drawPlaces() {
  $$<HTMLButtonElement>('.place', placeGrid).forEach(b => {
    const p = placeOf(b.dataset.id!)
    const h = galleryNight ? 21 : 12
    paint(b.querySelector('canvas')!, drawScene({ columns: 48, rows: 16, scene: { ...sceneOf(taipeiNow().date, h), night: galleryNight }, pose: 'bob', face: 'open', prop: null, tick: 3, hour: h, place: p, groundRows: 0 }).px)
  })
}
function fillPlaces(area: 'taipei' | 'world') {
  placeGrid.replaceChildren(...(area === 'taipei' ? TAIPEI : WORLD_PLACES).map(placeCard))
  drawPlaces()
  syncPlaceButtons()
}
function syncPlaceButtons() {
  $$<HTMLButtonElement>('.place').forEach(b => b.classList.toggle('here', b.dataset.id === st.place.id))
}
seg('area', v => fillPlaces(v as 'taipei' | 'world'))
seg('gnight', v => {
  galleryNight = v === 'night'
  drawPlaces()
})
fillPlaces('taipei')

// ---------- 事件圖鑑（100 個）----------

const CATS: [string, string, (e: EventDef) => boolean][] = [
  ['work', '陪你工作', e => e.work !== undefined],
  ['sport', '運動', e => e.work === undefined && ['pushup', 'jumpjack', 'rope', 'dribble', 'kick', 'badminton', 'run', 'stretch', 'yoga', 'lift', 'hoop', 'skate', 'meditate'].includes(e.act) && !e.ground && !e.period],
  ['play', '玩', e => e.work === undefined && ['game', 'handheld', 'dance', 'music', 'paint', 'photo', 'balloon', 'kite', 'spin', 'cheer'].includes(e.act) && !e.ground && !e.period && !e.weather],
  ['life', '生活', e => e.work === undefined && ['eat', 'drink', 'coffee', 'icecream', 'nap', 'wave', 'sweep', 'water', 'think', 'call'].includes(e.act) && !e.ground && !e.weather && !(e.period?.includes('night') && e.act === 'wave')],
]
const catOf = (e: EventDef) => CATS.find(c => c[2](e))?.[0] ?? 'world'
const evGrid = $<HTMLDivElement>('#events')
const BASE_PLACE: Partial<Record<string, string>> = { sand: 'world-bali', snow: 'world-sapporo', temple: 'longshan', river: 'riverside' }
function evPlace(e: EventDef): Place {
  const g = e.ground?.[0]
  if (g !== undefined) return ALL.find(p => p.ground === g) ?? HOME
  return HOME
}
function fillEvents(cat: string) {
  const list = EVENTS.filter(e => catOf(e) === cat)
  evGrid.replaceChildren(
    ...list.map(e => {
      const b = document.createElement('button')
      b.className = 'event'
      b.innerHTML = `<canvas></canvas><span>${e.line}</span>`
      const cv = b.querySelector('canvas')!
      const m = mini(cv, { act: e.act, ...(e.buddy ? { buddy: e.buddy } : {}), place: evPlace(e), hour: e.period?.includes('night') ? 21 : e.period?.includes('dusk') ? 17.5 : e.period?.includes('dawn') ? 6 : 12, ...(e.weather ? { weather: e.weather[0] } : {}), cols: 44, rows: 18 })
      b.addEventListener('mouseenter', () => (m.live = true))
      b.addEventListener('mouseleave', () => (m.live = false))
      b.addEventListener('click', () => {
        if (e.ground !== undefined && !e.ground.includes(st.place.ground)) void goTo(evPlace(e), false)
        perform(e)
        stageBox.scrollIntoView({ behavior: 'smooth', block: 'center' })
      })
      return b
    }),
  )
  $('#event-count').textContent = `${list.length} 個`
}
void BASE_PLACE
seg('cat', fillEvents)
fillEvents('work')
$('#event-total').textContent = String(EVENTS.length)
$('#place-total').textContent = String(ALL.length)

// ---------- 開跑 ----------

sizeStage()
window.addEventListener('resize', sizeStage)
void goTo(st.place, false).then(() => speak('嗨！點我的眼睛可以跟我說話喔', 7000))
setInterval(() => {
  st.tick++
  drawStage()
  for (const m of minis) if (m.live) paint(m.cv, drawScene(m.input()).px)
}, 180)
