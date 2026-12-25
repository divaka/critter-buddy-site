// 立體小怪獸：直接拿終端機那隻的像素圖（BODY）吹成有厚度的方塊，造型才會一模一樣
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

const BODY = [
  '....OOOOOOOO....',
  '..OOOOOOOOOOOO..',
  '.OOOOOOOOOOOOOO.',
  '.OOOOOOOOOOOOOO.',
  'OOOOOOOOOOOOOOOO',
  'OOOOOOOOOOOOOOOO',
  '.OOOOOOOOOOOOOO.',
  '.OOOOOOOOOOOOOO.',
  '..OOOOOOOOOOOO..',
]
const V = 0.2 // 一顆方塊多大
const W = 16
const H = 9

export type Skin = { body: number; shade: number; light: number }
export const SKINS: Record<string, Skin> = {
  orange: { body: 0xd97757, shade: 0xb4553a, light: 0xf2a083 },
  blue: { body: 0x4f86e8, shade: 0x3560b8, light: 0x8db5ff },
  green: { body: 0x57b27a, shade: 0x388559, light: 0x94dba9 },
  gold: { body: 0xeab045, shade: 0xb9801f, light: 0xffda8a },
}

function cube(unit: THREE.BufferGeometry, x: number, y: number, z: number, color: number) {
  const g = unit.clone().translate(x * V, y * V, z * V)
  const c = new THREE.Color(color)
  const n = g.attributes.position!.count
  const arr = new Float32Array(n * 3)
  for (let i = 0; i < n; i++) arr.set([c.r, c.g, c.b], i * 3)
  g.setAttribute('color', new THREE.BufferAttribute(arr, 3))
  return g
}

export type Critter = {
  root: THREE.Group
  /** 每格更新：t 秒、look -1..1 看哪邊、mood */
  update(t: number, look: THREE.Vector2, act: 'idle' | 'type' | 'stretch' | 'wave' | 'hop' | 'look'): void
  /** 跳一下 */
  jump(t: number): void
}

const cache = new Map<string, { body: THREE.BufferGeometry; leg: THREE.BufferGeometry; arm: THREE.BufferGeometry; eye: THREE.BufferGeometry; glint: THREE.BufferGeometry }>()

function parts(skin: Skin, fine: boolean) {
  const key = `${skin.body}${fine}`
  const hit = cache.get(key)
  if (hit) return hit
  const unit = fine ? new RoundedBoxGeometry(V, V, V, 1, V * 0.13) : new THREE.BoxGeometry(V, V, V).toNonIndexed()
  // 每一格的厚度：越靠邊越薄，看起來圓滾滾
  const depth = (x: number, y: number) => {
    if (BODY[y]?.[x] !== 'O') return 0
    const nx = (x - 7.5) / 8.4
    const ny = (y - 4.4) / 5.4
    return Math.max(1, Math.round(5.2 * Math.sqrt(Math.max(0.04, 1 - nx * nx - ny * ny * 0.8))))
  }
  const cells: THREE.BufferGeometry[] = []
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const d = depth(x, y)
      for (let z = -d; z < d; z++) {
        // 只留外殼
        const inside = z > -d && z < d - 1 && [[1, 0], [-1, 0], [0, 1], [0, -1]].every(([a, b]) => { const q = depth(x + a!, y + b!); return z >= -q && z < q })
        if (inside) continue
        const front = z === d - 1
        const blush = front && y === 5 && (x === 2 || x === 3 || x === 12 || x === 13)
        const mouth = front && ((y === 5 && (x === 6 || x === 9)) || (y === 6 && (x === 7 || x === 8)))
        const c = blush ? 0xff9fa8 : mouth ? 0x5b1f1a : y <= 1 ? skin.light : y >= 7 ? skin.shade : skin.body
        cells.push(cube(unit, x - 7.5, H - 1 - y + 0.5, z + 0.5, c))
      }
    }
  const leg: THREE.BufferGeometry[] = []
  for (let y = 0; y < 3; y++) for (let x = 0; x < 2; x++) for (let z = 0; z < 2; z++) leg.push(cube(unit, x - 0.5, -y - 0.5, z - 0.5, y === 2 ? 0x8e3f2a : skin.shade))
  const arm: THREE.BufferGeometry[] = []
  for (let x = 0; x < 3; x++) for (let y = 0; y < 2; y++) for (let z = 0; z < 2; z++) arm.push(cube(unit, x + 0.5, y - 0.5, z - 0.5, x === 2 ? skin.light : skin.body))
  const eye = new RoundedBoxGeometry(V * 2.1, V * 2.3, V * 0.9, 2, V * 0.3)
  const made = { body: mergeGeometries(cells)!, leg: mergeGeometries(leg)!, arm: mergeGeometries(arm)!, eye, glint: new THREE.BoxGeometry(V * 0.8, V * 0.8, V * 0.3) }
  cache.set(key, made)
  return made
}

export function makeCritter(skinName: keyof typeof SKINS, fine: boolean): Critter {
  const g = parts(SKINS[skinName]!, fine)
  const mat = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.42, clearcoat: 0.55, clearcoatRoughness: 0.35, sheen: 0.4, sheenColor: new THREE.Color(0xffc9a8) })
  const root = new THREE.Group()
  const torso = new THREE.Group()
  const add = (geo: THREE.BufferGeometry, m: THREE.Material, to: THREE.Object3D) => {
    const x = new THREE.Mesh(geo, m)
    x.castShadow = x.receiveShadow = true
    to.add(x)
    return x
  }
  add(g.body, mat, torso)
  const eyeMat = new THREE.MeshPhysicalMaterial({ color: 0x0a0706, roughness: 0.35, clearcoat: 0.4 })
  const glintMat = new THREE.MeshBasicMaterial({ color: 0xffffff })
  const eyes = [-3, 3].map(x => {
    const e = new THREE.Group()
    add(g.eye, eyeMat, e)
    const s = new THREE.Mesh(g.glint, glintMat)
    s.position.set(-V * 0.45, V * 0.5, V * 0.42)
    e.add(s)
    e.position.set(x * V, 4.9 * V, 4.75 * V)
    torso.add(e)
    return e
  })
  const legs = [[-4, 1.7], [4, 1.7], [-4, -1.7], [4, -1.7]].map(([x, z]) => {
    const l = add(g.leg, mat, root)
    l.position.set(x! * V, 3 * V, z! * V)
    return l
  })
  const arms = [1, -1].map(s => {
    const a = new THREE.Group()
    add(g.arm, mat, a)
    a.position.set(s * 7.4 * V, 3.6 * V, 1.2 * V)
    if (s < 0) a.rotation.y = Math.PI
    torso.add(a)
    return a
  })
  torso.position.y = 3 * V
  root.add(torso)
  const off = Math.random() * 10
  let jumpAt = -9
  let lx = 0
  let ly = 0
  return {
    root,
    jump: t => (jumpAt = t),
    update(t, look, act) {
      const tt = t + off
      lx += (look.x - lx) * 0.08
      ly += (look.y - ly) * 0.08
      const beat = act === 'type' ? 9 : act === 'hop' ? 6 : 2.1
      let bob = Math.sin(tt * beat) * (act === 'type' ? 0.02 : 0.035)
      let lift = act === 'hop' ? Math.abs(Math.sin(tt * 3.4)) * 0.55 : 0
      const j = (t - jumpAt) / 0.75
      if (j >= 0 && j < 1) {
        lift += Math.sin(j * Math.PI) * 1.3
        bob += j < 0.12 || j > 0.9 ? -0.14 : 0.08
      }
      torso.scale.set(1 - bob * 0.6, 1 + bob, 1 - bob * 0.6)
      torso.position.y = 3 * V + lift
      torso.rotation.set(-ly * 0.14, lx * 0.34, act === 'stretch' ? Math.sin(tt * 1.6) * 0.14 : j >= 0 && j < 1 ? Math.sin(j * Math.PI * 2) * 0.1 : 0)
      legs.forEach((l, i) => {
        l.position.y = 3 * V + lift
        l.rotation.x = lift > 0.02 ? Math.sin(tt * 14 + i * 1.6) * 0.5 : 0
      })
      const blink = (tt % 4.2) < 0.13 ? 0.08 : 1
      eyes.forEach((e, i) => {
        e.scale.y = blink
        e.position.x = (i ? 3 : -3) * V + lx * 0.1
        e.position.y = 4.9 * V + ly * 0.07
      })
      const [r, l] = arms as [THREE.Group, THREE.Group]
      if (act === 'type') {
        r.rotation.set(0, -1.05, Math.sin(tt * 19) * 0.22)
        l.rotation.set(0, Math.PI + 1.05, Math.sin(tt * 19 + 2) * 0.22)
      } else if (act === 'stretch') {
        r.rotation.set(0, 0, 1.1 + Math.sin(tt * 1.6) * 0.25)
        l.rotation.set(0, Math.PI, 1.1 - Math.sin(tt * 1.6) * 0.25)
      } else if (act === 'wave') {
        r.rotation.set(0, 0, 0.95 + Math.sin(tt * 8) * 0.4)
        l.rotation.set(0, Math.PI, -0.35)
      } else {
        const up = lift > 0.05 ? 0.8 : -0.4
        r.rotation.set(0, 0, up + Math.sin(tt * 2.1) * 0.07)
        l.rotation.set(0, Math.PI, up + Math.sin(tt * 2.1) * 0.07)
      }
    },
  }
}
