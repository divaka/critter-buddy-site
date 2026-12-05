// 終端機版的畫面：小怪獸、手上的道具、天空與地面。
// 終端機一格寬:高 ≈ 1:2，用「▀」把一格切成上下兩個像素，剛好是正方形。
// 這裡所有座標都是「螢幕像素」：寬＝欄數、高＝列數 × 2。
import { skyOf } from './critter'
import type { Scene } from './critter'

/** 道具：每種提醒拿一樣東西 */
import { COLORS, GROUND, type Place } from './places'
import { ACOL, actFrame, BUDDY, OBJ, type Act, type Buddy } from './acts'

export type Prop =
  | 'flag' | 'heart' | 'chart' | 'dumbbell' | 'gamepad' | 'note' | 'book'
  | 'mail' | 'shield' | 'coin' | 'leaf' | 'shuttle' | 'code' | 'ballot'

/** 表情 */
export type Face = 'open' | 'happy' | 'closed' | 'alert' | 'blink' | 'talk'

/** 動作 */
export type Pose = 'walk' | 'jump' | 'bob' | 'sleep'

/** 真實天氣（有抓到才有） */
export type Weather = 'clear' | 'partly' | 'cloudy' | 'rain' | 'snow' | 'storm'

const PALETTE: Record<string, number> = {
  O: 0xd97757, // 身體
  H: 0xf0a283, // 身體亮面
  D: 0xb85c3e, // 身體暗面（腳）
  E: 0x2a2a2a, // 眼睛
  W: 0xffffff, // 白
  P: 0xff8fa3, // 臉紅
  M: 0x7a3426, // 嘴
  S: 0x7fc4e8, // 汗
  R: 0xe5484d, // 紅
  r: 0xff5c7a, // 粉紅
  G: 0x46a758, // 綠
  g: 0x8fd18a, // 淺綠
  B: 0x3e7bd9, // 藍
  b: 0x8a5a3b, // 咖啡
  K: 0x55565c, // 灰
  k: 0x2f3036, // 深灰
  Y: 0xf5c542, // 金
  y: 0xc9971f, // 暗金
  U: 0x8e6bd8, // 紫
  C: 0x9fe3ff, // 螢幕藍
}

// 身體 16 × 9，腳另外畫
const BODY = [
  '....OOOOOOOO....',
  '..OOOHOOOOOOOO..',
  '.OOHOOOOOOOOOOO.',
  '.OOOOOOOOOOOOOO.',
  'OOOOOOOOOOOOOOOO',
  'OOOOOOOOOOOOOOOO',
  '.OOOOOOOOOOOOOO.',
  '.OOOOOOOOOOOOOO.',
  '..OOOOOOOOOOOO..',
]
export const CRITTER_W = 16
export const CRITTER_H = 11
const LEGS = [3, 5, 10, 12]

/** 臉：[x, y, 色碼] */
function faceCells(face: Face): [number, number, string][] {
  const out: [number, number, string][] = []
  const eyes = [4, 10]
  for (const x of eyes) {
    if (face === 'open' || face === 'alert' || face === 'talk') {
      out.push([x, 3, 'W'], [x + 1, 3, 'E'], [x, 4, 'E'], [x + 1, 4, 'E'])
    } else if (face === 'happy') {
      out.push([x, 3, 'E'], [x + 1, 3, 'E'], [x - 1, 4, 'E'], [x + 2, 4, 'E'])
    } else {
      // closed、blink：一條線
      out.push([x, 4, 'E'], [x + 1, 4, 'E'])
    }
  }
  // 臉紅
  if (face !== 'alert') out.push([2, 5, 'P'], [3, 5, 'P'], [12, 5, 'P'], [13, 5, 'P'])
  // 嘴
  if (face === 'happy') out.push([7, 5, 'M'], [8, 5, 'M'], [7, 6, 'r'], [8, 6, 'r'])
  // 說話：嘴巴張大（計時器跟 open 輪流，看起來在講話）
  else if (face === 'talk') out.push([6, 5, 'M'], [7, 5, 'M'], [8, 5, 'M'], [9, 5, 'M'], [7, 6, 'r'], [8, 6, 'r'], [6, 6, 'M'], [9, 6, 'M'])
  else if (face === 'alert') out.push([7, 6, 'M'], [8, 6, 'M'])
  else if (face !== 'closed') out.push([7, 6, 'M'], [8, 6, 'M'])

  return out
}

const PROPS: Record<Prop, string[]> = {
  flag: ['bRRR.', 'bRRRR', 'bRR..', 'b....', 'b....'],
  heart: ['.r.r.', 'rrrrr', 'rrrrr', '.rrr.', '..r..'],
  chart: ['....G', '..B.G', '..B.G', 'Y.B.G', 'Y.B.G'],
  dumbbell: ['.....', 'k...k', 'kKKKk', 'k...k', '.....'],
  gamepad: ['.....', 'UUUUU', 'UWUYU', 'UUUUU', 'U...U'],
  note: ['..kk.', '..k.k', '..k..', 'kkk..', 'kk...'],
  book: ['BBBBB', 'BWWWB', 'BWWWB', 'BWWWB', 'BBBBB'],
  mail: ['WWWWW', 'WKWKW', 'WWKWW', 'WWWWW', '.....'],
  shield: ['GGGGG', 'GGWGG', 'GWWWG', '.GWG.', '..G..'],
  coin: ['.YYY.', 'YYyYY', 'YYyYY', 'YYyYY', '.YYY.'],
  leaf: ['...gg', '..ggG', '.ggG.', 'gGG..', 'b....'],
  shuttle: ['W.W.W', 'WWWWW', '.WWW.', '..R..', '..R..'],
  code: ['kkkkk', 'kCCCk', 'kCkCk', 'kkkkk', 'KKKKK'],
  ballot: ['..W..', '.kWk.', 'kkkkk', 'kBBBk', 'kkkkk'],
}
export const PROP_W = 5

/** 一張畫布（螢幕像素） */
export type Canvas = { w: number; h: number; px: number[][] }

const mix = (a: number, b: number, t: number) => {
  const ch = (s: number) => Math.round(((a >> s) & 255) * (1 - t) + ((b >> s) & 255) * t)
  return (ch(16) << 16) | (ch(8) << 8) | ch(0)
}

const rnd = (i: number, seed: number) => {
  const r = Math.sin((i + 1) * 12.9898 + seed * 78.233) * 43758.5453
  return r - Math.floor(r)
}

function groundOf(sc: Scene, weather?: Weather): [number, number] {
  const winter = weather !== undefined ? weather === 'snow' : sc.stage === 'deepWinter' || sc.stage === 'earlyWinter'
  const autumn = sc.stage === 'lateAutumn' || sc.stage === 'autumnHeat'
  const top = winter ? 0xf4f8fc : autumn ? 0xd99a55 : 0x7cbf6a
  const under = winter ? 0xc9d8e6 : autumn ? 0xa8693a : 0x4f9a4a
  return sc.night ? [mix(top, 0x101830, 0.45), mix(under, 0x101830, 0.45)] : [top, under]
}

function fallOf(sc: Scene, weather?: Weather): number | null {
  if (weather === 'rain' || weather === 'storm') return 0x6f93bd
  if (weather === 'snow') return 0xffffff
  if (weather !== undefined && (sc.stage === 'earlyWinter' || sc.stage === 'deepWinter' || sc.stage === 'plumRain')) return null
  if (sc.holiday !== null) return null
  if (sc.stage === 'earlyWinter' || sc.stage === 'deepWinter') return 0xffffff
  if (sc.stage === 'plumRain') return 0x6f93bd
  if (sc.stage === 'earlySpring') return 0xffa3bb
  if (sc.stage === 'lateAutumn') return 0xd9763a
  return null
}

export type SceneInput = {
  columns: number
  rows: number
  scene: Scene
  pose: Pose
  face: Face
  prop: Prop | null
  tick: number
  /** 現在幾點（可帶小數），分清晨／白天／黃昏／晚上 */
  hour?: number
  /** 會下雨：撐傘、穿雨靴 */
  umbrella?: boolean
  /** 真實天氣：下雨就下雨、陰天藏太陽；沒有就照季節 */
  weather?: Weather
  /** 小怪獸今天在哪裡（背景地標）；沒有就畫台北 101 */
  place?: Place
  /** 地面上要放幾行字（天氣）：地面會加高 */
  groundRows?: number
  /** 正在做的事（隨機事件）：伏地挺身、打字、看報告… */
  act?: Act
  /** 旁邊來的朋友 */
  buddy?: Buddy
  /** 對話泡泡的尾巴：從泡泡底下（螢幕像素 y）往下指到小怪獸頭上；x＝泡泡中間那欄 */
  bubble?: { x: number; y: number }
}

/** 一天四段 */
export type Period = 'dawn' | 'day' | 'dusk' | 'night'

export function periodOf(hour: number | undefined, night: boolean): Period {
  if (hour !== undefined && hour >= 5 && hour < 7) return 'dawn'
  if (night) return 'night'
  if (hour !== undefined && hour >= 16.5 && hour < 18.5) return 'dusk'
  return 'day'
}

/** 小怪獸在畫布上的位置與大小（畫面和泡泡都照這個算） */
/** 地面高度（螢幕像素）：要放幾行字就加高 */
export const groundPadOf = (groundRows = 0) => Math.max(4, groundRows * 2 + 3)

export function layoutOf(w: number, h: number, pose: Pose, tick: number, groundRows = 0) {
  const pad = groundPadOf(groundRows)
  // 可以是小數（例如 2.6 倍）：小怪獸約佔四成半寬，兩邊留給地標，上面留空間給泡泡
  const S = Math.max(1, Math.min(4, (w * 0.45) / CRITTER_W, (h - pad - 26) / CRITTER_H))
  const cw = Math.round(CRITTER_W * S)
  const groundY = h - pad
  const walkSpan = Math.max(0, w - cw - 4)
  const phase = pose === 'walk' ? Math.floor(tick / 2) % (walkSpan * 2 || 1) : 0
  const walkX = phase < walkSpan ? phase : walkSpan * 2 - phase
  const facingLeft = pose === 'walk' && phase >= walkSpan
  const baseX = pose === 'walk' ? 2 + walkX : Math.floor((w - cw) / 2) - Math.floor(w * 0.04)
  const hop = pose === 'jump' ? Math.round([0, 2, 3, 4, 4, 3, 2, 0][tick % 8]! * S) : 0
  const baseY = groundY - Math.round(CRITTER_H * S) - hop
  /** 跳最高時頭頂的 y：泡泡要放在這上面 */
  const topY = groundY - Math.round(CRITTER_H * S) - Math.round(4 * S)
  return { S, cw, baseX, baseY, facingLeft, groundY, topY }
}

/** 呼吸時身體往下沉幾個像素（畫面和眼睛按鈕共用） */
export const bobOf = (pose: Pose, tick: number, S: number) =>
  pose === 'walk' ? (tick % 2) * Math.round(S) : pose === 'bob' ? (Math.floor(tick / 4) % 2) * Math.max(1, Math.round(S / 2)) : 0

/** 兩隻眼睛那一條（螢幕像素，x1、y1 不含）：點這裡跟小怪獸說話 */
export function eyesOf(w: number, h: number, pose: Pose, tick: number, groundRows = 0) {
  const { S, baseX, baseY } = layoutOf(w, h, pose, tick, groundRows)
  const y = baseY + bobOf(pose, tick, S)
  return { x0: baseX + Math.round(3 * S), x1: baseX + Math.round(13 * S), y0: y + Math.round(3 * S), y1: y + Math.round(5 * S) }
}

/** 台北 101（預設地標） */
export const TOWER_101 = [
  '...M...',
  '...M...',
  '...M...',
  '..MMM..',
  '..MLM..',
  '.MMMMM.',
  '..MLM..',
  '.MMMMM.',
  '..MLM..',
  '.MMMMM.',
  '..MLM..',
  '.MMMMM.',
  '..MLM..',
  '.MMMMM.',
  '..MLM..',
  '.MMMMM.',
  '..MLM..',
  '.MMMMM.',
  '..MLM..',
  '.MMMMM.',
  '.MMLMM.',
  'MMMMMMM',
]

/** 畫一格畫面 */
export function drawScene(o: SceneInput): Canvas {
  const w = o.columns
  const h = o.rows * 2
  const gray = o.weather === 'cloudy' || o.weather === 'rain' || o.weather === 'storm' ? 0.35 : o.weather === 'partly' ? 0.12 : 0
  const period = periodOf(o.hour, o.scene.night)
  const base = period === 'dawn' ? 0xf4a9a8 : period === 'dusk' ? 0x8e7cc3 : parseInt(skyOf(o.scene).slice(1), 16)
  const sky = mix(base, o.scene.night ? 0x30343c : 0xb8bec6, gray)
  const horizon = period === 'dawn' ? mix(0xffe1b0, 0xb8bec6, gray) : period === 'dusk' ? mix(0xffb07a, 0xb8bec6, gray) : mix(sky, 0xffffff, o.scene.night ? 0.12 : 0.35)
  const px: number[][] = Array.from({ length: h }, (_, y) => Array(w).fill(mix(sky, horizon, Math.min(1, (y / h) * (period === 'dawn' || period === 'dusk' ? 1.4 : 1)))))
  const set = (x: number, y: number, c: number) => {
    if (x >= 0 && x < w && y >= 0 && y < h) px[y]![x] = c
  }
  const groundY = h - groundPadOf(o.groundRows)
  const pl = o.place

  // 太陽或月亮（清晨照日出畫）
  const cx = w - 7
  if (period === 'night') {
    for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) if (x * x + y * y <= 5) set(cx + x, 4 + y, 0xf6e7a1)
    for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) if ((x - 1) * (x - 1) + (y + 1) * (y + 1) <= 3) set(cx + x, 4 + y, px[4 + y]?.[0] ?? sky)
    for (let i = 0; i < Math.floor(w / 5); i++) {
      if ((o.tick + i * 3) % 12 < 9) set(Math.floor(rnd(i, 3) * w), Math.floor(rnd(i, 5) * (groundY - 8)), 0xfff6c8)
    }
    // 偶爾一顆流星
    const k = o.tick % 90
    if (k < 7) {
      const sx0 = Math.floor(w * 0.25 + rnd(Math.floor(o.tick / 90), 41) * w * 0.4)
      for (let j = 0; j < 4; j++) set(sx0 + k * 2 - j, 3 + k - Math.floor(j / 2), mix(0xffffff, sky, j * 0.25))
    }
  } else {
    const overcast = o.weather === 'cloudy' || o.weather === 'rain' || o.weather === 'storm'
    if (!overcast) {
      // 清晨太陽在左邊低處、黃昏在右邊低處，比較大、比較橘
      const low = period === 'dawn' || period === 'dusk'
      const sx = period === 'dawn' ? 8 : cx
      const sy = low ? Math.floor(h * 0.42) : 4
      const r2 = low ? 10 : 5
      const sun = period === 'dawn' ? 0xffc46b : period === 'dusk' ? 0xff8a4c : 0xffd84d
      for (let y = -4; y <= 4; y++) for (let x = -4; x <= 4; x++) if (x * x + y * y <= r2) set(sx + x, sy + y, sun)
    }
    // 雲：慢慢往右飄
    for (let c = 0; c < Math.max(2, Math.floor(h / 14)) * (o.weather === 'cloudy' || o.weather === 'rain' || o.weather === 'storm' ? 2 : o.weather === 'partly' ? 1.5 : 1); c++) {
      const x0 = Math.floor((rnd(c, 11) * w + o.tick / (6 + c * 4)) % (w + 12)) - 8
      const y0 = 2 + ((c * 5) % Math.max(5, Math.floor(groundY * 0.3)))
      const shape = ['..WWW...', '.WWWWWW.', 'WWWWWWWW']
      const cloud = o.weather === 'rain' || o.weather === 'storm' ? 0xc8ccd2 : mix(0xffffff, sky, 0.1)
      shape.forEach((row, dy) => [...row].forEach((ch, dx) => ch === 'W' && set(x0 + dx, y0 + dy, cloud)))
    }
  }

  // 有真實天氣時，真的下雪才畫雪地（台北冬天不會積雪）
  const winter = o.weather !== undefined ? o.weather === 'snow' : o.place !== undefined ? o.place.ground === 'snow' : o.scene.stage === 'deepWinter' || o.scene.stage === 'earlyWinter'
  const [top, under] = o.place !== undefined && !(winter && o.place.ground !== 'sand') ? GROUND[o.place.ground].map(c => (o.scene.night ? mix(c, 0x101830, 0.45) : c)) as [number, number] : groundOf(o.scene, o.weather)
  const dim = (c: number) => (period === 'night' ? mix(c, 0x101830, 0.5) : period === 'dawn' || period === 'dusk' ? mix(c, 0x6b4a6b, 0.2) : c)

  const hillNear = dim(mix(winter ? 0xf4f8fc : top, sky, 0.3))
  // 遠山（台北盆地四周的山；地點說沒有就不畫）
  const hillFar = dim(mix(winter ? 0xe8f0f8 : 0x9cc9a0, sky, 0.55))
  if (pl === undefined || pl.hills !== false) {
    for (let x = 0; x < w; x++) {
      const far = groundY - Math.round(groundY * 0.24 + Math.sin(x / 9 + 1) * groundY * 0.06 + Math.sin(x / 4.3) * 1.2)
      for (let y = Math.max(0, far); y < groundY; y++) set(x, y, hillFar)
    }
  }

  // 遠方樓群：白天灰藍、黃昏剪影、晚上亮燈
  const city = period === 'night' ? 0x1b2238 : period === 'dusk' ? mix(0x4a3f6b, sky, 0.25) : mix(0x8c9ab0, sky, 0.45)
  const cityDark = period === 'night' ? 0x141a2c : period === 'dusk' ? mix(0x3a3058, sky, 0.2) : mix(0x6f7d94, sky, 0.4)
  const lit = (x: number, y: number) => period === 'night' && rnd(x * 7 + y, 51) < 0.35 && (o.tick + x + y * 3) % 40 < 37
  const windowOn = 0xffd36b
  const windowDay = mix(city, 0xffffff, 0.35)
  const level = pl?.skyline ?? 2
  if (level > 0) {
    const lo = [0, 0.05, 0.09, 0.14][level]!, span = [0, 0.07, 0.13, 0.22][level]!
    const from = pl === undefined ? Math.floor(w * 0.62) : 0
    for (let x = from; x < w; x++) {
      const k = Math.floor(x / 3)
      if (level === 1 && rnd(k, 67) < 0.45) continue
      const bh = Math.floor(groundY * (lo + rnd(k, 61) * span))
      for (let y = groundY - bh; y < groundY; y++) set(x, y, x % 2 === 0 && y % 2 === 0 && lit(x, y) ? windowOn : city)
    }
  }

  // 遠景的水（河、海）
  if (pl?.water === true) {
    const wa = dim(mix(0x5fa8d8, sky, 0.25))
    for (let x = 0; x < w; x++)
      for (let y = groundY - 3; y < groundY; y++) set(x, y, (x + Math.floor(o.tick / 3) + y * 5) % 11 === 0 ? dim(0xdff1ff) : wa)
  }

  // 地標：ASCII 像素畫，依高度放大，底部貼地
  const tone = (ch: string, x: number, y: number, glow: boolean): number | null => {
    if (ch === '.' || ch === ' ') return null
    if (ch === 'M') return city
    if (ch === 'D') return cityDark
    if (ch === 'L') return period === 'night' ? (lit(x, y) || glow ? windowOn : city) : windowDay
    const c = COLORS[ch]
    if (c === undefined) return city
    if (period === 'night') return glow && 'RYOPWBC'.includes(ch) ? c : mix(c, 0x101830, 0.55)
    if (period === 'dusk' || period === 'dawn') return mix(c, 0x6b4a6b, 0.22)
    return mix(c, sky, 0.12)
  }
  const marks = pl?.marks ?? [{ art: TOWER_101, x: 0.88, h: 0.66, glow: true }]
  for (const m of marks) {
    const rowsN = m.art.length
    const colsN = Math.max(...m.art.map(r => r.length))
    const k = Math.max(1, Math.round((m.h * groundY) / rowsN))
    const x0 = Math.round(m.x * w - (colsN * k) / 2)
    const y0 = groundY - rowsN * k
    m.art.forEach((row, ry) =>
      [...row].forEach((ch, rx) => {
        for (let sy = 0; sy < k; sy++)
          for (let sx = 0; sx < k; sx++) {
            const X = x0 + rx * k + sx, Y = y0 + ry * k + sy
            const c = tone(ch, Math.floor(X / 2) * 2, Math.floor(Y / 2) * 2, m.glow === true)
            if (c !== null) set(X, Y, c)
          }
      }),
    )
  }
  // 101（預設地點）頂端的紅燈
  if (pl === undefined && period === 'night' && o.tick % 20 < 10) set(Math.round(0.88 * w), groundY - Math.max(1, Math.round((0.66 * groundY) / TOWER_101.length)) * TOWER_101.length - 1, 0xff5c5c)

  const soft = pl === undefined || ['grass', 'park', 'hill', 'river', 'temple'].includes(pl.ground)
  if (soft) {
    for (let x = 0; x < w; x++) {
      const near = groundY - Math.round(groundY * 0.07 + Math.sin(x / 6 + 4) * groundY * 0.035)
      for (let y = Math.max(0, near); y < groundY; y++) if (y > groundY - 3 || x < w * 0.4 || x > w * 0.8 || rnd(x, 3) < 2) set(x, y, hillNear)
    }
  }

  // 地面
  for (let x = 0; x < w; x++) {
    set(x, groundY, top)
    for (let y = groundY + 1; y < h; y++) set(x, y, under)
  }
  if (pl?.ground === 'street') for (let x = 0; x < w; x++) if (x % 8 < 4) set(x, groundY + Math.floor((h - groundY) / 2), dim(0xe8e2c8))
  if (pl?.ground === 'plaza' || pl?.ground === 'temple') for (let x = 0; x < w; x++) for (let y = groundY + 2; y < h; y += 3) if ((x + y) % 6 === 0) set(x, y, mix(under, 0x000000, 0.12))

  // 一棵圓圓的樹（左邊）；地點可以不要樹
  const wantTree = pl === undefined || pl.tree !== false
  const treeX = Math.max(3, Math.floor(w * 0.05))
  const treeH = Math.max(8, Math.floor(h * 0.28))
  const trunk = dim(0x8a5a3b)
  const leaf = dim(winter ? 0x5f8f6a : o.scene.stage === 'earlySpring' ? 0xffb3c6 : o.scene.stage === 'lateAutumn' || o.scene.stage === 'autumnHeat' ? 0xe0894a : 0x5fae5a)
  const leafHi = dim(mix(leaf, 0xffffff, 0.3))
  if (wantTree && pl?.palm === true) {
    // 棕櫚樹：細長樹幹＋幾片葉子
    const top0 = groundY - Math.floor(treeH * 1.1)
    for (let y = top0; y < groundY; y++) set(treeX + Math.round(Math.sin((y - top0) / 6)), y, trunk)
    const fr = dim(0x4f9a4a)
    for (let i = -5; i <= 5; i++) set(treeX + i, top0 + Math.floor(Math.abs(i) / 2), fr), set(treeX + i, top0 + 1 + Math.floor(Math.abs(i) / 2), fr)
  }
  if (wantTree && pl?.palm !== true) for (let y = groundY - Math.floor(treeH * 0.45); y < groundY; y++) set(treeX, y, trunk), set(treeX + 1, y, trunk)
  const r = Math.max(3, Math.floor(treeH * 0.32))
  const ccx = treeX + 0.5
  const ccy = groundY - Math.floor(treeH * 0.45) - r + 1
  if (wantTree && pl?.palm !== true) for (let y = -r; y <= r; y++)
    for (let x = -r - 1; x <= r + 1; x++) {
      const d = (x * x) / ((r + 1) * (r + 1)) + (y * y) / (r * r)
      if (d <= 1) set(Math.round(ccx + x), ccy + y, d < 0.35 && x < 0 && y < 0 ? leafHi : leaf)
    }
  if (winter && wantTree && pl?.palm !== true) for (let x = -r; x <= r; x++) set(Math.round(ccx + x), ccy - r + (Math.abs(x) > r - 2 ? 1 : 0), dim(0xffffff))

  // 會搖的小草、小花
  for (let i = 0; i < (soft || winter ? Math.floor(w / 6) : 0); i++) {
    const x = Math.floor(rnd(i, 21) * w)
    const sway = Math.round(Math.sin((o.tick + i * 7) / 5))
    if (winter) {
      set(x, groundY - 1, dim(0xffffff))
    } else if (i % 3 === 0) {
      set(x, groundY - 1, dim(0x4f9a4a))
      set(x + sway, groundY - 2, dim(i % 2 ? 0xffd84d : 0xff8fab))
    } else {
      set(x, groundY - 1, dim(mix(top, 0x2f6b2f, 0.35)))
      set(x + sway, groundY - 2, dim(mix(top, 0x2f6b2f, 0.2)))
    }
  }

  // 白天有蝴蝶，晚上有螢火蟲
  if (period === 'night') {
    for (let i = 0; i < Math.max(3, Math.floor(w / 12)); i++) {
      const fx = Math.floor(rnd(i, 31) * w + Math.sin((o.tick + i * 9) / 11) * 3)
      const fy = groundY - 3 - Math.floor(rnd(i, 33) * h * 0.25 + Math.cos((o.tick + i * 5) / 9) * 2)
      if ((o.tick + i * 4) % 14 < 9) set(fx, fy, 0xd8ff7a)
    }
  } else if (!winter) {
    const bx = Math.floor(w * 0.7 + Math.sin(o.tick / 13) * w * 0.2)
    const by = Math.floor(groundY - h * 0.35 + Math.sin(o.tick / 4) * 2)
    const flap = o.tick % 4 < 2
    const wing = 0xff9fc2
    set(bx, by, 0x55565c)
    if (flap) set(bx - 1, by - 1, wing), set(bx + 1, by - 1, wing), set(bx - 1, by, wing), set(bx + 1, by, wing)
    else set(bx - 1, by, wing), set(bx + 1, by, wing)
  }

  // 飄落：雪、雨、花瓣、落葉（先畫，小怪獸會蓋在上面）
  const fall = fallOf(o.scene, o.weather)
  if (fall !== null) {
    const speed = o.weather === 'rain' || o.weather === 'storm' || (o.weather === undefined && o.scene.stage === 'plumRain') ? 2 : 1
    for (let i = 0; i < Math.floor(w / 4); i++) {
      const x = Math.floor(rnd(i, 7) * w + Math.sin((o.tick + i * 5) / 6) * 1.5)
      const y = Math.floor(rnd(i, 9) * groundY + o.tick * speed * (0.5 + rnd(i, 13) / 2)) % groundY
      set(x, y, fall)
    }
  }

  const lay0 = layoutOf(w, h, o.pose, o.tick, o.groundRows)
  const { S, cw } = lay0
  const fr = o.act !== undefined && o.pose !== 'jump' && o.pose !== 'sleep' ? actFrame(o.act, o.tick) : null
  const baseX = lay0.baseX + Math.round((fr?.dx ?? 0) * S)
  const baseY = lay0.baseY + Math.round((fr?.dy ?? 0) * S)
  const facingLeft = fr?.flip ?? lay0.facingLeft
  const face: Face = fr?.face !== undefined && o.face !== 'talk' && o.face !== 'blink' ? fr.face : o.face
  const bob = fr !== null ? 0 : bobOf(o.pose, o.tick, S)
  const block = (lx: number, ly: number, c: number, off = 0) => {
    const fx = facingLeft ? CRITTER_W - 1 - lx : lx
    const x0 = baseX + Math.round(fx * S), x1 = baseX + Math.round((fx + 1) * S)
    const y0 = baseY + off + Math.round(ly * S), y1 = baseY + off + Math.round((ly + 1) * S)
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) set(x, y, c)
  }

  // 腳：走路時輪流抬
  LEGS.forEach((lx, i) => {
    const lifted = (o.pose === 'walk' || fr?.legs === 'alt') && i % 2 === o.tick % 2
    for (let ly = 8; ly < CRITTER_H - (lifted || fr?.legs === 'tuck' ? 1 : 0); ly++) block(lx, ly, o.umbrella === true && ly >= CRITTER_H - 2 ? 0xf5c542 : PALETTE.D!)
  })
  // 身體（呼吸時往下沉一格）
  BODY.forEach((row, ly) =>
    [...row].forEach((ch, lx) => {
      if (ch !== '.') block(lx, ly, PALETTE[ch]!, bob)
    }),
  )
  for (const [lx, ly, ch] of faceCells(face)) block(lx, ly, PALETTE[ch]!, bob)
  // 隨機事件：手、線、東西、朋友
  if (fr !== null) {
    const os = Math.max(1, Math.round(S * 0.9))
    const sx = (lx: number) => baseX + Math.round(lx * S)
    const sy = (ly: number) => baseY + Math.round(ly * S)
    for (const ln of fr.lines ?? []) {
      const [x0, y0] = [sx(ln.from[0]), sy(ln.from[1])]
      const [x1, y1] = [sx(ln.to[0]), sy(ln.to[1])]
      const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1)
      for (let k = 0; k <= n; k++) set(Math.round(x0 + ((x1 - x0) * k) / n), Math.round(y0 + ((y1 - y0) * k) / n), ln.color)
    }
    for (const ob of fr.objs ?? []) {
      const art = OBJ[ob.id]
      if (art === undefined) continue
      const ow = art[0]!.length
      art.forEach((row, dy) =>
        [...row].forEach((ch, dx) => {
          if (ch === '.') return
          const c = ACOL[ch] ?? (ch === 'O' ? PALETTE.O! : 0xffffff)
          const fx = ob.flip === true ? ow - 1 - dx : dx
          for (let yy = 0; yy < os; yy++) for (let xx = 0; xx < os; xx++) set(sx(ob.x) + fx * os + xx, sy(ob.y) + dy * os + yy, c)
        }),
      )
    }
    for (const [lx, ly] of fr.arms ?? []) block(lx, ly, PALETTE.O!, 0)
  }
  if (o.buddy !== undefined && o.pose !== 'sleep') {
    const bd = BUDDY[o.buddy]
    const art = bd.frames[Math.floor(o.tick / 3) % bd.frames.length]!
    const bs = Math.max(1, Math.round(S * 0.9))
    const bw = art[0]!.length * bs
    const bh = art.length * bs
    const bx = Math.max(0, lay0.baseX - bw - Math.round(2 * S))
    const by = bd.fly === true ? lay0.baseY - Math.round(3 * S) + (Math.floor(o.tick / 4) % 2) * bs : lay0.groundY - bh
    art.forEach((row, dy) =>
      [...row].forEach((ch, dx) => {
        if (ch === '.') return
        const c = ACOL[ch] ?? 0xffffff
        for (let yy = 0; yy < bs; yy++) for (let xx = 0; xx < bs; xx++) set(bx + dx * bs + xx, by + dy * bs + yy, c)
      }),
    )
  }
  // 汗
  if (face === 'alert' && o.tick % 6 < 4) block(15, 1 + (o.tick % 6 < 2 ? 0 : 1), PALETTE.S!, bob)

  // 雨傘：會下雨時撐在頭上（藍白相間，握把從右手伸上去）
  if (o.umbrella === true && o.pose !== 'sleep') {
    const U = [
      '....BBWBB....',
      '..BBWWBBWWB..',
      '.BBWWBBBWWBB.',
      'BBWWBBBBBWWBB',
      '......k......',
      '......k......',
      '......k......',
    ]
    const us = Math.max(1, Math.round(S * 0.75))
    const uw = U[0]!.length * us
    const ux = baseX + Math.round(cw / 2) - Math.floor(uw / 2) + Math.round(2 * S)
    const uy = baseY + bob - 4 * us - Math.round(S)
    const blue = 0x3e7bd9
    U.forEach((row, dy) =>
      [...row].forEach((ch, dx) => {
        if (ch === '.') return
        const c = ch === 'B' ? blue : ch === 'W' ? 0xdfeaff : 0x55565c
        for (let sy = 0; sy < us; sy++) for (let sx = 0; sx < us; sx++) set(ux + dx * us + sx, uy + dy * us + sy, c)
      }),
    )
  }

  // 道具：浮在頭上
  if (o.prop !== null && o.pose !== 'sleep' && fr === null) {
    const art = PROPS[o.prop]
    const ps = Math.max(1, Math.round(S - 1))
    const float = Math.round(Math.sin(o.tick / 3))
    const px0 = Math.min(w - PROP_W * ps, baseX + cw - PROP_W * ps + Math.round(2 * S))
    const py0 = baseY - Math.floor(PROP_W * ps * 0.6) + float
    art.forEach((row, dy) =>
      [...row].forEach((ch, dx) => {
        if (ch === '.') return
        for (let sy = 0; sy < ps; sy++) for (let sx = 0; sx < ps; sx++) set(px0 + dx * ps + sx, py0 + dy * ps + sy, PALETTE[ch]!)
      }),
    )
  }

  // 待命時偶爾冒出一顆小愛心，慢慢往上飄
  if (o.pose === 'bob' && fr === null) {
    const k = o.tick % 50
    if (k < 16) {
      const hx = baseX + cw - Math.round(2 * S) + Math.round(Math.sin(k / 3))
      const hy = baseY - 2 - Math.floor(k / 2)
      const heart = ['P.P', 'PPP', '.P.']
      heart.forEach((row, dy) => [...row].forEach((ch, dx) => ch === 'P' && set(hx + dx, hy + dy, k > 12 ? mix(0xff8fa3, px[hy]?.[hx] ?? sky, 0.5) : 0xff8fa3)))
    }
  }

  // 睡覺的 z（畫成像素）
  if (o.pose === 'sleep') {
    const Z = ['KKK', '..K', '.K.', 'K..', 'KKK']
    const k = o.tick % 12
    const zx = baseX + cw - 2 + Math.floor(k / 3)
    const zy = baseY - 6 - Math.floor(k / 2)
    if (k < 10) Z.forEach((row, dy) => [...row].forEach((ch, dx) => ch === 'K' && set(zx + dx, zy + dy, 0xeeeeee)))
  }

  // 對話泡泡的尾巴：米色小三角，從泡泡底下指向小怪獸
  if (o.bubble !== undefined) {
    const cream = 0xfff8ee
    const tipY = Math.min(baseY - 1, o.bubble.y + 4)
    for (let y = o.bubble.y; y <= tipY; y++) {
      const half = Math.max(0, 2 - Math.floor(((y - o.bubble.y) * 3) / Math.max(1, tipY - o.bubble.y + 1)))
      for (let dx = -half; dx <= half; dx++) set(o.bubble.x + dx, y, cream)
    }
  }

  return { w, h, px }
}

/** 畫布 → Raster 的 cells（base64） */
export function encodeCells(c: Canvas): string {
  const rows = c.h / 2
  const words = new Uint32Array(c.w * rows * 3)
  let k = 0
  for (let r = 0; r < rows; r++) {
    for (let x = 0; x < c.w; x++) {
      words[k++] = 0x2580
      words[k++] = c.px[r * 2]![x]!
      words[k++] = c.px[r * 2 + 1]![x]!
    }
  }
  return toBase64(new Uint8Array(words.buffer))
}

function toBase64(bytes: Uint8Array): string {
  const native = bytes as Uint8Array & { toBase64?: () => string }
  if (typeof native.toBase64 === 'function') return native.toBase64()
  const A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'
  let out = ''
  for (let i = 0; i < bytes.length; i += 3) {
    const a = bytes[i]!, b = bytes[i + 1], c = bytes[i + 2]
    out += A[a >> 2]! + A[((a & 3) << 4) | ((b ?? 0) >> 4)]!
    out += b === undefined ? '=' : A[((b & 15) << 2) | ((c ?? 0) >> 6)]!
    out += c === undefined ? '=' : A[c & 63]!
  }
  return out
}
