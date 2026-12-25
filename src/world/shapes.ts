// 方塊群要排成什麼：每個函式回傳一串方塊（位置、大小、顏色、發多亮）
import { COLORS, type Place } from '../engine/places'
import { TAIPEI_PLACES } from '../engine/places-taipei'
import { TAIPEI_PLACES_2 } from '../engine/places-taipei2'
import { WORLD_PLACES } from '../engine/places-world'

export type Bit = { x: number; y: number; z: number; s: number; c: number; g: number }
export const PLACES: Place[] = [...TAIPEI_PLACES, ...TAIPEI_PLACES_2, ...WORLD_PLACES]

const TONE: Record<string, number> = { ...COLORS, M: 0x8f9fc4, D: 0x65749c, L: 0xffd98a }
const rnd = (n: number) => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s) }

/** 地標：把像素畫吹成有厚度的建築，站在小怪獸後面 */
export function placeBits(p: Place): Bit[] {
  const out: Bit[] = []
  const total = p.marks.reduce((n, m) => n + m.art[0]!.length, 0)
  p.marks.forEach((m, k) => {
    const w = m.art[0]!.length
    const h = m.art.length
    const s = Math.min(0.42, 7.4 * m.h / 0.62 / h, 8 / w) * (total > 34 ? 0.85 : 1)
    const cx = p.marks.length === 1 ? 0 : (m.x - 0.5) * 9.5
    const dep = Math.max(2, Math.min(5, Math.round(w / 3)))
    m.art.forEach((row, y) => [...row].forEach((ch, x) => {
      if (ch === '.') return
      for (let z = 0; z < dep; z++) {
        if (z > 0 && z < dep - 1) {
          // 中間層只留邊緣，省方塊
          const at = (a: number, b: number) => (m.art[b]?.[a] ?? '.') !== '.'
          if (at(x - 1, y) && at(x + 1, y) && at(x, y - 1) && at(x, y + 1)) continue
        }
        const lit = ch === 'L'
        out.push({ x: cx + (x - (w - 1) / 2) * s, y: (h - 1 - y + 0.5) * s, z: -4.4 - k * 0.6 + (dep / 2 - z) * s, s: s * 0.97, c: TONE[ch] ?? 0xffffff, g: lit ? 0.95 : ch === 'Y' || ch === 'R' ? 0.25 : 0 })
      }
    }))
  })
  return out
}

/** 一台超大的電腦，螢幕上一行一行程式碼在發光 */
export function screenBits(): Bit[] {
  const out: Bit[] = []
  const s = 0.27
  const W = 34
  const H = 22
  const ink = [0xff8a73, 0xffd27a, 0x7fe0c3, 0x8db5ff, 0xe3a7ff]
  const put = (x: number, y: number, z: number, c: number, g: number, k = 0.97) => out.push({ x: (x - (W - 1) / 2) * s, y: y * s + 1.3, z: -4.2 + z * s, s: s * k, c, g })
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const edge = x === 0 || y === 0 || x === W - 1 || y === H - 1
      put(x, y, 0, edge ? 0xe9dcc6 : 0x1b2036, edge ? 0.05 : 0.02)
      if (edge) put(x, y, 1, 0xf7ecd8, 0.05)
    }
  let hue = 0
  for (let r = 0; r < 9; r++) {
    const y = H - 3 - r * 2
    let x = 2 + [0, 1, 2, 2, 3, 2, 1, 1, 0][r]! * 2
    const end = 12 + Math.floor(rnd(r + 3) * 19)
    while (x < end) {
      const len = 2 + Math.floor(rnd(x * 7 + r * 13) * 6)
      const c = ink[hue++ % ink.length]!
      for (let i = 0; i < len && x < W - 2; i++, x++) put(x, y, 1, c, 0.85, 0.86)
      x++
    }
  }
  for (let y = 0; y < 4; y++) for (let x = 14; x < 20; x++) put(x, -y - 1, 0, 0xcbbca5, 0)
  for (let x = 9; x < 25; x++) for (let z = -1; z < 3; z++) put(x, -4.6, z, 0xe9dcc6, 0)
  return out
}

const DIGIT: Record<string, string[]> = {
  '3': ['1110', '0001', '0001', '0110', '0001', '0001', '1110'],
  '0': ['0110', '1001', '1001', '1001', '1001', '1001', '0110'],
}
/** 倒數的大圓環，中間寫 30 */
export function clockBits(): Bit[] {
  const out: Bit[] = []
  const cy = 5
  for (let i = 0; i < 60; i++) {
    const a = Math.PI / 2 - (i / 60) * Math.PI * 2
    const big = i % 5 === 0
    for (let r = 0; r < (big ? 6 : 4); r++) for (let z = 0; z < 2; z++) {
      const R = 3.9 + r * 0.24
      const on = i < 50
      out.push({ x: Math.cos(a) * R, y: cy + Math.sin(a) * R, z: -4.4 - z * 0.26, s: 0.23, c: on ? (big ? 0xffd27a : 0xff8a73) : 0x5a5278, g: on ? 0.5 : 0.03 })
    }
  }
  ;['3', '0'].forEach((d, k) => DIGIT[d]!.forEach((row, y) => [...row].forEach((ch, x) => {
    if (ch === '1') for (let z = 0; z < 3; z++) for (let q = 0; q < 4; q++) out.push({ x: (k * 5.2 - 4.4 + x + (q % 2) * 0.5) * 0.46, y: cy + (3.2 - y + (q > 1 ? 0.5 : 0)) * 0.46, z: -4.3 - z * 0.24, s: 0.225, c: 0xffe3a8, g: 0.6 })
  })))
  return out
}

/** 派分身：小怪獸頭上的光球，一條條光線連到每隻分身 */
export const TEAM_SPOTS: [number, number][] = [[-5.1, 0.6], [-3.9, -2.4], [-1.9, -4.3], [1.9, -4.3], [3.9, -2.4], [5.1, 0.6]]
export function linkBits(): Bit[] {
  const out: Bit[] = []
  const hub = 6
  for (let i = 0; i < 520; i++) {
    const y = 1 - (i / 519) * 2
    const r = Math.sqrt(1 - y * y)
    const a = i * 2.39996
    out.push({ x: Math.cos(a) * r * 1.35, y: hub + y * 1.35, z: -1.8 + Math.sin(a) * r * 1.35, s: 0.17, c: i % 3 ? 0xffb84a : 0xff7550, g: 0.7 })
  }
  TEAM_SPOTS.forEach(([x, z], k) => {
    for (let i = 0; i < 90; i++) {
      const u = i / 89
      const up = Math.sin(u * Math.PI) * 1.5
      out.push({ x: x * u, y: hub * (1 - u) + 2.5 * u + up, z: -1.8 * (1 - u) + z * u, s: 0.07 + 0.06 * Math.sin(u * Math.PI), c: [0x8db5ff, 0x94dba9, 0xffda8a][k % 3]!, g: 1.5 })
    }
    for (let i = 0; i < 44; i++) {
      const a = (i / 44) * Math.PI * 2
      out.push({ x: x + Math.cos(a) * 1.35, y: 0.09, z: z + Math.sin(a) * 1.35, s: 0.13, c: [0x8db5ff, 0x94dba9, 0xffda8a][k % 3]!, g: 1.3 })
    }
  })
  return out
}

export type TreeData = { branches: { name: string; nodes: { id: string; name: string; level: number }[] }[] }
const LV = [0x4a4a66, 0x9c6a48, 0xc27a3e, 0xe89a3c, 0xffc14d, 0xfff0b8]
/** 技能樹：真的長成一棵樹。樹幹從小怪獸背後往上，七根樹枝，果實就是技能，越亮等級越高 */
export function treeBits(d: TreeData): { bits: Bit[]; gems: { x: number; y: number; z: number; name: string; level: number }[] } {
  const bits: Bit[] = []
  const gems: { x: number; y: number; z: number; name: string; level: number }[] = []
  for (let i = 0; i < 26; i++) for (let k = 0; k < 9; k++) {
    const a = (k / 9) * Math.PI * 2 + i * 0.32
    const R = 0.62 - i * 0.012 + (i < 3 ? (3 - i) * 0.2 : 0)
    bits.push({ x: Math.cos(a) * R, y: i * 0.2, z: -3.6 + Math.sin(a) * R, s: 0.24, c: k % 2 ? 0x8a5a3b : 0x6f4530, g: 0.03 })
  }
  d.branches.forEach((b, bi) => {
    const t = (bi - 3) / 3
    const ang = Math.PI / 2 - t * 1.32
    const n = b.nodes.length
    const long = 2.1 + n * 0.72
    const base = { x: t * 0.35, y: 4.7 - Math.abs(t) * 1.2, z: -3.6 }
    const at = (u: number) => ({ x: base.x + Math.cos(ang) * long * u + t * u * 0.9, y: base.y + Math.sin(ang) * long * u * 0.93 - Math.abs(t) * u * u * 0.5, z: base.z + Math.sin(bi * 2.1) * u * 1.1 })
    const lastLit = b.nodes.reduce((m, x, i) => (x.level > 0 ? i : m), -1)
    for (let i = 0; i < 46; i++) {
      const p = at(i / 45)
      const lit = (i / 45) * n - 0.6 <= lastLit + 0.4
      bits.push({ ...p, s: 0.17 - (i / 45) * 0.07, c: lit ? 0xffd27a : 0x565272, g: lit ? 0.55 : 0 })
    }
    b.nodes.forEach((node, i) => {
      const p = at((i + 1) / n * 0.98 + 0.02)
      gems.push({ ...p, name: node.name, level: node.level })
      for (let x = -1; x <= 1; x++) for (let y = -1; y <= 1; y++) for (let z = -1; z <= 1; z++) {
        if (x === 0 && y === 0 && z === 0) continue
        const corner = Math.abs(x) + Math.abs(y) + Math.abs(z) === 3
        const s = 0.155 + node.level * 0.012
        bits.push({ x: p.x + x * s, y: p.y + y * s, z: p.z + z * s, s: corner ? s * 0.6 : s * 0.94, c: LV[node.level]!, g: [0, 0.1, 0.2, 0.42, 0.8, 1.4][node.level]! })
      }
    })
  })
  return { bits, gems }
}

/** 一顆立體的心 */
export function heartBits(): Bit[] {
  const out: Bit[] = []
  const s = 0.29
  for (let y = -11; y <= 12; y++) for (let x = -13; x <= 13; x++) for (let z = -4; z <= 4; z++) {
    const f = (a: number, b: number, c: number) => { const X = a / 9.6; const Y = b / 9.6; const Z = c / 4.6; return (X * X + 1.15 * Z * Z + Y * Y - 1) ** 3 - X * X * Y ** 3 - 0.1 * Z * Z * Y ** 3 }
    if (f(x, y, z) > 0) continue
    if ([[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]].every(([a, b, c]) => f(x + a!, y + b!, z + c!) <= 0)) continue
    const hi = Math.hypot(x + 6, y - 6) < 2.3 && z > 1
    out.push({ x: x * s, y: 5.6 + y * s, z: -4.2 + z * s, s: s * 0.95, c: hi ? 0xffd9c4 : y > 2 ? 0xff8f6b : y > -5 ? 0xf0693f : 0xd1492f, g: hi ? 0.5 : 0.22 })
  }
  return out
}
