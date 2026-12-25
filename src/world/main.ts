// L6 首頁：一個連續的 3D 世界。往下捲＝鏡頭飛、天色走、同一群方塊重組成下一個場景。
import * as THREE from 'three'
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js'
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js'
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { makeCritter, type Critter } from './critter3d'
import { clockBits, heartBits, linkBits, placeBits, PLACES, screenBits, TEAM_SPOTS, treeBits, type Bit } from './shapes'
import skills from '../../site/skills/data.js'

const $ = <T extends HTMLElement>(s: string) => document.querySelector(s) as T
const $$ = <T extends HTMLElement>(s: string) => [...document.querySelectorAll(s)] as T[]
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
const small = () => innerWidth < 760
const lite = small() || (navigator.hardwareConcurrency ?? 8) <= 4

// ---------- 每一章的天色、鏡頭、小怪獸在做什麼 ----------

type Act = 'idle' | 'type' | 'stretch' | 'wave' | 'hop' | 'look'
type Mood = { top: number; mid: number; low: number; sea: number; crest: number; sun: number; sunI: number; amb: number; sunAt: [number, number]; stars: number; aurora: number; bloom: number; cam: [number, number, number]; aim: [number, number, number]; act: Act }
const MOODS: Mood[] = [
  // 清晨
  { top: 0x27356f, mid: 0xc8607a, low: 0xffc07a, sea: 0x2b3d78, crest: 0xffb58a, sun: 0xffd0a0, sunI: 3.4, amb: 1.05, sunAt: [0.38, 0.1], stars: 0.25, aurora: 0, bloom: 0.42, cam: [1.8, 3.1, 14.5], aim: [0, 3.1, -1], act: 'wave' },
  // 上工
  { top: 0x0f3a66, mid: 0x2d87a8, low: 0xa9e6da, sea: 0x0f5a7a, crest: 0xb9fff0, sun: 0xfff0d2, sunI: 3.2, amb: 1.15, sunAt: [-0.34, 0.3], stars: 0, aurora: 0, bloom: 0.5, cam: [5.6, 3.3, 12.8], aim: [0, 3.2, -1.6], act: 'type' },
  // 休息
  { top: 0x2b1c58, mid: 0xb0416b, low: 0xff9552, sea: 0x3a2460, crest: 0xff9a6a, sun: 0xff9c62, sunI: 3.3, amb: 0.95, sunAt: [-0.3, 0.05], stars: 0.35, aurora: 0, bloom: 0.55, cam: [4.8, 2.1, 12.6], aim: [0, 4.1, -2], act: 'stretch' },
  // 旅行
  { top: 0x070d2c, mid: 0x223a86, low: 0x7a6bd0, sea: 0x0d1c4e, crest: 0x8fb0ff, sun: 0xb7c8ff, sunI: 2.5, amb: 0.95, sunAt: [0.5, 0.42], stars: 1, aurora: 0, bloom: 0.62, cam: [6.8, 3.8, 12.6], aim: [0, 3.4, -2], act: 'look' },
  // 分身
  { top: 0x0a0a2a, mid: 0x3a2378, low: 0xc25a9a, sea: 0x18124a, crest: 0xff9ad0, sun: 0xd9c4ff, sunI: 2.6, amb: 1, sunAt: [-0.4, 0.36], stars: 1, aurora: 0.25, bloom: 0.62, cam: [-1.6, 6.4, 16.4], aim: [0, 3, -1.4], act: 'hop' },
  // 技能樹
  { top: 0x03081c, mid: 0x0b2a4a, low: 0x1f6f74, sea: 0x051c36, crest: 0x6fffd8, sun: 0xbfe9ff, sunI: 2, amb: 0.8, sunAt: [0.2, 0.5], stars: 1, aurora: 1, bloom: 0.7, cam: [2.2, 3.4, 16.6], aim: [0, 5, -3], act: 'look' },
  // 早安
  { top: 0x3d56a8, mid: 0xf08a7c, low: 0xffdf9e, sea: 0x3f5aa8, crest: 0xffe0b0, sun: 0xffe0b0, sunI: 3.6, amb: 1.2, sunAt: [0, 0.12], stars: 0, aurora: 0, bloom: 0.42, cam: [0, 4.2, 20.5], aim: [0, 4.3, -2], act: 'wave' },
]

// ---------- 開場 ----------

const canvas = $<HTMLCanvasElement>('#world')
let renderer: THREE.WebGLRenderer
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' })
} catch {
  // 沒有 3D 的瀏覽器：CSS 會改放靜態主視覺，內容照樣讀得到
  document.documentElement.classList.add('no-3d')
  throw new Error('WebGL 不能用，改用靜態版')
}
let dpr = Math.min(devicePixelRatio, lite ? 1.5 : 2)
renderer.setPixelRatio(dpr)
renderer.shadowMap.enabled = true
renderer.shadowMap.type = THREE.PCFShadowMap
renderer.toneMapping = THREE.ACESFilmicToneMapping
renderer.toneMappingExposure = 1.05

const scene = new THREE.Scene()
scene.fog = new THREE.Fog(0xffffff, 30, 82)
const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 400)

const sun = new THREE.DirectionalLight(0xffffff, 3)
sun.castShadow = true
sun.shadow.mapSize.set(lite ? 1024 : 2048, lite ? 1024 : 2048)
Object.assign(sun.shadow.camera, { left: -10, right: 10, top: 12, bottom: -8, near: 1, far: 60 })
sun.shadow.bias = -0.0006
sun.shadow.normalBias = 0.03
scene.add(sun, sun.target)
const hemi = new THREE.HemisphereLight(0xffffff, 0x443355, 1)
const rim = new THREE.DirectionalLight(0xffffff, 1.6)
rim.position.set(-6, 5, -9)
const face = new THREE.DirectionalLight(0xffe6d0, 1.1)
face.position.set(2, 4, 14)
scene.add(hemi, rim, face)

// ---------- 天空：三段漸層、太陽、星星、極光 ----------

const skyU = {
  top: { value: new THREE.Color() }, mid: { value: new THREE.Color() }, low: { value: new THREE.Color() }, sunC: { value: new THREE.Color() },
  sunD: { value: new THREE.Vector3(0, 0.2, -1) }, stars: { value: 0 }, aurora: { value: 0 }, t: { value: 0 },
}
const sky = new THREE.Mesh(
  new THREE.SphereGeometry(180, 48, 32),
  new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, uniforms: skyU,
    vertexShader: 'varying vec3 d; void main(){ d = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
    fragmentShader: `
      varying vec3 d; uniform vec3 top, mid, low, sunC, sunD; uniform float stars, aurora, t;
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
      float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
      void main(){
        vec3 v = normalize(d); float y = v.y;
        vec3 c = mix(low, mid, smoothstep(-.02, .2, y)); c = mix(c, top, smoothstep(.12, .62, y));
        // 太陽或月亮：方方的，跟方塊世界一致
        vec3 s = normalize(sunD); vec3 r = normalize(cross(vec3(0,1,0), s)); vec3 u = cross(s, r);
        vec2 q = vec2(dot(v,r), dot(v,u)); float front = step(0., dot(v,s));
        float sq = max(abs(q.x), abs(q.y));
        c += sunC * front * (smoothstep(.052,.048,sq) * .95 + .2 * exp(-length(q)*5.) + .16 * exp(-length(q)*16.));
        // 星星
        vec2 g = vec2(atan(v.x, v.z) * 60., y * 95.); vec2 id = floor(g); float k = h(id);
        vec2 f = abs(fract(g) - .5); float tw = .55 + .45 * sin(t * (1. + k * 3.) + k * 40.);
        c += stars * step(.955, k) * smoothstep(.16, .06, max(f.x, f.y)) * tw * smoothstep(.06, .3, y) * vec3(1.,.95,.85);
        // 極光
        float a = atan(v.x, -v.z); float w = n(vec2(a * 3. + t * .05, t * .07)) * .24 + .15;
        float band = smoothstep(w - .05, w + .02, y) * exp(-(y - w) * 5.5); float ray = .45 + .55 * n(vec2(a * 34. + t * .25, t * .2));
        c += aurora * band * ray * mix(vec3(.12,1.,.62), vec3(.55,.35,1.), smoothstep(w, w + .38, y)) * .75 * step(0., -v.z + .3);
        gl_FragColor = vec4(c, 1.);
      }`,
  }),
)
scene.add(sky)

// ---------- 海：一大片會起伏的方柱 ----------

const seaU = { t: { value: 0 }, crest: { value: new THREE.Color() }, ripple: { value: new THREE.Vector3(0, 0, -9) } }
const SEA = lite ? 64 : 104
{
  const geo = new THREE.BoxGeometry(1, 2, 1)
  const mat = new THREE.MeshStandardMaterial({ roughness: 0.28, metalness: 0.25 })
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, seaU)
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float t; uniform vec3 ripple; varying float vH;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vec2 w = instanceMatrix[3].xz; float r = length(w);
        float hh = sin(w.x * .34 + t * .9) * .34 + sin(w.y * .42 - t * .7) * .3 + sin((w.x + w.y) * .2 + t * .5) * .38;
        float ra = t - ripple.z; float rd = length(w - ripple.xy);
        hh += sin(rd * 1.5 - ra * 7.) * exp(-ra * 1.3) * exp(-abs(rd - ra * 4.6) * .5) * 1.5;
        hh *= smoothstep(6.4, 13., r) * .9 + .16; vH = hh; transformed.y += hh;`)
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform vec3 crest; varying float vH;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += crest * (smoothstep(.35, 1.15, vH) * .5 + smoothstep(-.3,.6,vH) * .05);')
  }
  const sea = new THREE.InstancedMesh(geo, mat, SEA * SEA)
  const m = new THREE.Matrix4()
  const sc = new THREE.Color()
  let i = 0
  for (let x = 0; x < SEA; x++) for (let z = 0; z < SEA; z++) {
    sea.setColorAt(i, sc.setScalar(0.82 + ((x * 37 + z * 91) % 23) / 23 * 0.36))
    sea.setMatrixAt(i++, m.makeTranslation(x - SEA / 2 + 0.5, -2.75, z - SEA * 0.62))
  }
  sea.receiveShadow = true
  sea.frustumCulled = false
  scene.add(sea)
  ;(scene.userData as { seaMat: THREE.MeshStandardMaterial }).seaMat = mat
}

// ---------- 浮島 ----------

const island = new THREE.Group()
{
  const cells: { p: [number, number, number]; c: number }[] = []
  const R = 7.3
  const S = 0.5
  const noise = (x: number, z: number) => Math.sin(x * 1.7 + z * 0.6) * 0.35 + Math.sin(z * 2.1 - x) * 0.3
  for (let x = -16; x <= 16; x++) for (let z = -15; z <= 14; z++) {
    const d = Math.hypot(x * S, z * S * 1.08) + noise(x * S, z * S)
    if (d > R) continue
    const deep = Math.max(1, Math.round((1 - (d / R) ** 2) * 6 + 1.4 + noise(z, x)))
    for (let y = 0; y < deep; y++) {
      const edge = y === 0 || y === deep - 1 || d > R - 1.3
      if (!edge) continue
      const k = Math.abs(Math.sin(x * 12.9 + z * 78.2 + y * 3.1))
      const path = y === 0 && Math.abs(x * S + Math.sin(z * 0.5) * 0.4) < 0.85 && z > 2
      cells.push({ p: [x * S, -S / 2 - y * S, z * S], c: path ? (k > 0.5 ? 0xe8cf9f : 0xdcbf8a) : y === 0 ? (k > 0.66 ? 0x8fd07a : k > 0.33 ? 0x7cc06c : 0x6bb161) : y === 1 ? 0x9a6a45 : k > 0.5 ? 0x7d5338 : 0x6b4630 })
    }
  }
  // 花、小石頭、兩棵樹、一盞路燈
  const tree = (tx: number, tz: number, h: number) => {
    for (let y = 0; y < h; y++) cells.push({ p: [tx, y * S + S / 2, tz], c: 0x7a5236 })
    for (let x = -2; x <= 2; x++) for (let y = 0; y <= 3; y++) for (let z = -2; z <= 2; z++) {
      const r = Math.hypot(x, (y - 1.4) * 1.1, z)
      if (r < 2.35 && r > 1.2) cells.push({ p: [tx + x * S, h * S + y * S, tz + z * S], c: (x + y + z) & 1 ? 0x4fa35a : 0x64ba68 })
    }
  }
  tree(-4.6, -4.2, 4)
  tree(5.5, -2.9, 3)
  const geo = new RoundedBoxGeometry(S, S, S, 1, 0.035)
  const mesh = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ roughness: 0.85 }), cells.length)
  const m = new THREE.Matrix4()
  const col = new THREE.Color()
  cells.forEach((c, i) => { mesh.setMatrixAt(i, m.makeTranslation(...c.p)); mesh.setColorAt(i, col.set(c.c)) })
  mesh.castShadow = mesh.receiveShadow = true
  island.add(mesh)
  const petals = [0xffb3c7, 0xffe08a, 0xffffff, 0xb9a5ff]
  const fl = new THREE.InstancedMesh(new THREE.BoxGeometry(0.13, 0.2, 0.13), new THREE.MeshStandardMaterial({ roughness: 0.6 }), 70)
  let n = 0
  for (let i = 0; n < 70 && i < 900; i++) {
    const a = i * 2.4
    const r = 1.9 + ((i * 37) % 100) / 100 * 4.4
    const x = Math.cos(a) * r
    const z = Math.sin(a) * r * 0.9
    if (z < -2.4 || Math.abs(x) < 1.6) continue
    fl.setMatrixAt(n, m.makeTranslation(x, 0.1, z))
    fl.setColorAt(n++, col.set(petals[i % 4]!))
  }
  fl.castShadow = true
  island.add(fl)
}
scene.add(island)

// 雲
const clouds = new THREE.Group()
{
  const geo = new RoundedBoxGeometry(1, 1, 1, 2, 0.12)
  const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, transparent: true, opacity: 0.93, emissive: 0xffffff, emissiveIntensity: 0.1 })
  for (let i = 0; i < 9; i++) {
    const g = new THREE.Group()
    for (let k = 0; k < 5; k++) {
      const b = new THREE.Mesh(geo, mat)
      b.scale.set(1.5 + (k % 3) * 0.9, 0.7 + (k === 2 ? 0.8 : 0), 1.3)
      b.position.set((k - 2) * 1.15, k === 2 ? 0.35 : 0, (k % 2) * 0.5)
      g.add(b)
    }
    g.position.set((i * 11.3) % 60 - 30, 5.5 + (i * 3.7) % 8, -16 - (i * 7.1) % 22)
    g.userData.v = 0.12 + (i % 3) * 0.07
    clouds.add(g)
  }
}
scene.add(clouds)

// ---------- 主角與分身 ----------

const hero = makeCritter('orange', !lite)
hero.root.position.set(0, 0, 1.2)
scene.add(hero.root)
const team = TEAM_SPOTS.map(([x, z], i) => {
  const c = makeCritter((['blue', 'green', 'gold'] as const)[i % 3]!, false)
  c.root.position.set(x, 0, z)
  c.root.scale.setScalar(0.001)
  c.root.visible = false
  scene.add(c.root)
  return c
})

// ---------- 方塊群：同一批方塊，一章變一個樣子 ----------

const N = 2200
const dummy = new THREE.Object3D()
const swarm = new THREE.InstancedMesh(new RoundedBoxGeometry(1, 1, 1, 1, 0.09), new THREE.MeshStandardMaterial({ roughness: 0.45, metalness: 0.05 }), N)
const glow = new THREE.InstancedBufferAttribute(new Float32Array(N), 1)
swarm.geometry.setAttribute('aGlow', glow)
;(swarm.material as THREE.MeshStandardMaterial).onBeforeCompile = s => {
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aGlow; varying float vGlow;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvGlow = aGlow;')
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vGlow;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vGlow;')
}
swarm.castShadow = swarm.receiveShadow = true
swarm.frustumCulled = false
swarm.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(N * 3).fill(1), 3)
scene.add(swarm)

const now = new Float32Array(N * 8) // x y z s r g b glow
const from = new Float32Array(N * 8)
const to = new Float32Array(N * 8)
const wait = new Float32Array(N)
const spare = new Uint8Array(N) // 沒用到的方塊變成飄在空中的光點
let morphAt = -9
const MORPH = calm ? 0.01 : 1.5
const tint = new THREE.Color()
for (let i = 0; i < N; i++) {
  const a = i * 2.39996
  const r = 14 + (i % 97) * 0.32
  now.set([Math.cos(a) * r, 2 + ((i * 7) % 60) * 0.35, Math.sin(a) * r - 6, 0.12, 1, 0.75, 0.45, 1], i * 8)
}

function form(bits: Bit[], t: number) {
  from.set(now)
  morphAt = t
  // 由下往上排，方塊會像蓋房子一樣長起來
  const list = [...bits].sort((a, b) => a.y - b.y).slice(0, N)
  const top = list.at(-1)?.y ?? 1
  for (let i = 0; i < N; i++) {
    const b = list[i]
    if (b !== undefined) {
      tint.set(b.c)
      to.set([b.x, b.y, b.z, b.s, tint.r, tint.g, tint.b, b.g], i * 8)
      wait[i] = (b.y / Math.max(1, top)) * 0.55 + ((i * 13) % 17) / 17 * 0.22
      spare[i] = 0
    } else {
      const k = i * 1.618
      const a = k * 6.283
      const r = 6 + ((i * 29) % 100) / 100 * 12
      const on = i % 11 === 0
      to.set([Math.cos(a) * r, 0.8 + ((i * 53) % 100) / 100 * 8.5, Math.sin(a) * r - 7, on ? 0.028 + (i % 3) * 0.01 : 0.0001, 1, 0.78, 0.42, 1.9], i * 8)
      wait[i] = ((i * 7) % 20) / 40
      spare[i] = 1
    }
  }
}

const mat4 = swarm.instanceMatrix.array as Float32Array
const colA = swarm.instanceColor.array as Float32Array
let settled = false
function drawSwarm(t: number) {
  const e = t - morphAt
  const moving = e < MORPH + 0.9
  if (!moving && settled) {
    // 排好了就只讓光點飄
    for (let i = 0; i < N; i++) if (spare[i] === 1 && to[i * 8 + 3]! > 0.001) {
      mat4[i * 16 + 12] = to[i * 8]! + Math.sin(t * 0.4 + i) * 0.5
      mat4[i * 16 + 13] = to[i * 8 + 1]! + Math.sin(t * 0.6 + i * 1.7) * 0.4
    }
    swarm.instanceMatrix.needsUpdate = true
    return
  }
  settled = !moving
  for (let i = 0; i < N; i++) {
    const o = i * 8
    let u = calm ? 1 : Math.min(1, Math.max(0, (e - wait[i]!) / (MORPH * 0.75)))
    u = u < 0.5 ? 4 * u * u * u : 1 - (-2 * u + 2) ** 3 / 2
    for (let k = 0; k < 8; k++) now[o + k] = from[o + k]! + (to[o + k]! - from[o + k]!) * u
    // 飛的時候繞一圈、翻滾
    const arc = Math.sin(u * Math.PI)
    const sw = arc * 1.6
    const px = now[o]! + Math.sin(i * 1.3 + u * 5) * sw
    const py = now[o + 1]! + arc * (0.8 + (i % 7) * 0.22)
    const pz = now[o + 2]! + Math.cos(i * 1.3 + u * 5) * sw
    dummy.position.set(px, py, pz)
    dummy.rotation.set(arc * (i % 5), arc * (i % 3) * 1.4, 0)
    dummy.scale.setScalar(Math.max(0.0001, now[o + 3]! * (1 - arc * 0.25)))
    dummy.updateMatrix()
    dummy.matrix.toArray(mat4, i * 16)
    colA[i * 3] = now[o + 4]!
    colA[i * 3 + 1] = now[o + 5]!
    colA[i * 3 + 2] = now[o + 6]!
    ;(glow.array as Float32Array)[i] = now[o + 7]! + arc * 0.55
  }
  swarm.instanceMatrix.needsUpdate = true
  swarm.instanceColor!.needsUpdate = true
  glow.needsUpdate = true
}

// 點小怪獸噴出來的愛心方塊
const POP = 46
const pops = new THREE.InstancedMesh(new RoundedBoxGeometry(1, 1, 1, 1, 0.1), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xff7a55, emissiveIntensity: 0.9 }), POP)
pops.frustumCulled = false
let popAt = -9
scene.add(pops)

// ---------- 場景清單 ----------

const tree = treeBits(skills)
const place = (id: string) => PLACES.find(p => p.id === id) ?? PLACES[0]!
let city = 'paris'
const shapeOf = (i: number): Bit[] => [() => placeBits(place('taipei101')), screenBits, clockBits, () => placeBits(place(city)), linkBits, () => tree.bits, heartBits][i]!()

// ---------- 後製 ----------

const target = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: lite ? 2 : 4 })
const composer = new EffectComposer(renderer, target)
composer.addPass(new RenderPass(scene, camera))
const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.3, 0.62, 1.05)
composer.addPass(bloom)
const lens = new ShaderPass({
  uniforms: { tDiffuse: { value: null }, t: { value: 0 }, warp: { value: 0 } },
  vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
  fragmentShader: `uniform sampler2D tDiffuse; uniform float t, warp; varying vec2 v;
    void main(){ vec2 c = v - .5; float r = dot(c,c); vec2 o = c * r * (.006 + warp * .05);
      vec3 k = vec3(texture2D(tDiffuse, v - o).r, texture2D(tDiffuse, v).g, texture2D(tDiffuse, v + o).b);
      k = max(vec3(0.), mix(vec3(dot(k, vec3(.2126,.7152,.0722))), k, 1.24)); k = pow(k, vec3(1.13)) * 1.04; k *= 1. - r * .8; k += (fract(sin(dot(v * 900. + t, vec2(12.9898,78.233))) * 43758.5453) - .5) * .012;
      gl_FragColor = vec4(k, 1.); }`,
})
composer.addPass(lens)
composer.addPass(new OutputPass())

function resize() {
  const w = innerWidth
  const h = innerHeight
  renderer.setPixelRatio(dpr)
  renderer.setSize(w, h, false)
  composer.setPixelRatio(dpr)
  composer.setSize(w, h)
  camera.aspect = w / h
  camera.fov = small() ? 50 : 38
  camera.updateProjectionMatrix()
}
resize()
let lastW = innerWidth
addEventListener('resize', () => {
  // 手機捲動時網址列收放也會觸發，寬度沒變就只在差很多時才重算
  if (innerWidth === lastW && Math.abs(innerHeight - renderer.domElement.clientHeight) < 120 && small()) return
  lastW = innerWidth
  resize()
})

// ---------- 捲動與互動 ----------

const chapters = $$<HTMLElement>('.ch')
const dots = $$<HTMLAnchorElement>('.rail a')
let pos = 0 // 平滑後的章節位置（0–6，可以有小數）
let goal = 0
let chapter = -1
const mouse = new THREE.Vector2()
const look = new THREE.Vector2()
const ray = new THREE.Raycaster()

function readScroll() {
  const mid = scrollY + innerHeight / 2
  goal = 0
  for (let i = 0; i < chapters.length - 1; i++) {
    const a = chapters[i]!.offsetTop + chapters[i]!.offsetHeight / 2
    const b = chapters[i + 1]!.offsetTop + chapters[i + 1]!.offsetHeight / 2
    if (mid >= a) goal = i + Math.min(1, (mid - a) / (b - a))
  }
}
addEventListener('scroll', readScroll, { passive: true })
addEventListener('pointermove', e => mouse.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1), { passive: true })

function enter(i: number, t: number) {
  chapter = i
  form(shapeOf(i), t)
  chapters.forEach((c, k) => c.classList.toggle('on', k === i))
  dots.forEach((d, k) => (k === i ? d.setAttribute('aria-current', 'true') : d.removeAttribute('aria-current')))
  document.body.dataset.ch = String(i)
  seaU.ripple.value.set(0, -1, t)
}

const sayBox = $('#say')
let sayUntil = 0
function say(text: string, sec = 2.6) {
  sayBox.textContent = text
  sayUntil = clock + sec
  sayBox.classList.add('on')
}
let sound = false
const voices: Record<string, HTMLAudioElement> = {}
const play = (n: string) => {
  if (!sound) return
  const a = (voices[n] ??= new Audio(`assets/voice/${n}.wav`))
  a.currentTime = 0
  void a.play().catch(() => undefined)
}
const LINES = ['嘿嘿，會癢', '今天也一起加油', '要不要喝口水？', '我在這裡陪你', '摸摸我，再工作']
let petted = 0
function pet() {
  hero.jump(clock)
  popAt = clock
  seaU.ripple.value.set(0, 1.2, clock + 0.6)
  say(LINES[petted++ % LINES.length]!)
  play(petted === 1 ? 'welcome' : 'pet')
}
const overHero = (x: number, y: number) => {
  ray.setFromCamera(new THREE.Vector2((x / innerWidth) * 2 - 1, -(y / innerHeight) * 2 + 1), camera)
  return ray.intersectObject(hero.root, true).length > 0
}
addEventListener('click', e => {
  if ((e.target as HTMLElement).closest('a,button')) return
  if (overHero(e.clientX, e.clientY)) return pet()
  // 點海面：一圈波浪
  const p = new THREE.Vector3()
  if (ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), 1.7), p) && p.length() < 45) seaU.ripple.value.set(p.x, p.z, clock)
})
let hoverT = 0
addEventListener('pointermove', e => {
  if (performance.now() - hoverT < 90) return
  hoverT = performance.now()
  document.body.style.cursor = (e.target as HTMLElement).closest('a,button') ? '' : overHero(e.clientX, e.clientY) ? 'pointer' : ''
}, { passive: true })
$('#pet').addEventListener('click', pet)
$('#sound').addEventListener('click', e => {
  sound = !sound
  const b = e.currentTarget as HTMLElement
  b.setAttribute('aria-pressed', String(sound))
  b.textContent = sound ? '🔊 聲音開' : '🔇 聲音關'
  play('listen')
})

// 旅行：點城市就飛
const cityName = $('#city-name')
function fly(id: string) {
  city = id
  const p = place(id)
  $$<HTMLButtonElement>('[data-city]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.city === id)))
  cityName.textContent = `${p.flag ?? '🇹🇼'} ${p.name}`
  if (chapter === 3) {
    form(placeBits(p), clock)
    settled = false
    hero.jump(clock)
    lens.uniforms.warp!.value = 1
  }
}
let touched = false
$$<HTMLButtonElement>('[data-city]').forEach(b => b.addEventListener('click', () => { touched = true; fly(b.dataset.city!) }))
$('#random').addEventListener('click', () => {
  touched = true
  const pool = PLACES.filter(p => p.id !== city)
  fly(pool[Math.floor(Math.random() * pool.length)]!.id)
})
const TOUR = $$<HTMLButtonElement>('[data-city]').map(b => b.dataset.city!)
let tourAt = 0

// 技能樹的名牌
const tags = tree.gems.map(g => {
  const s = document.createElement('span')
  s.textContent = g.name
  s.dataset.lv = String(g.level)
  $('#tags').append(s)
  return s
})

// ---------- 每一格 ----------

const cA = new THREE.Color()
const cB = new THREE.Color()
const mix = (k: keyof Mood, out: THREE.Color, a: Mood, b: Mood, f: number) => out.copy(cA.set(a[k] as number)).lerp(cB.set(b[k] as number), f)
const num = (a: number, b: number, f: number) => a + (b - a) * f
const v = new THREE.Vector3()
const fogC = (scene.fog as THREE.Fog).color
const seaMat = (scene.userData as { seaMat: THREE.MeshStandardMaterial }).seaMat
let clock = 0
let last = performance.now()
let slow = 0
let frames = 0
let teamIn = 0

function frame(ms: number) {
  const dt = Math.min(0.05, (ms - last) / 1000)
  // 跑不動就自動降畫質，不讓它卡
  if (document.visibilityState === 'visible' && frames++ > 90) {
    slow = slow * 0.96 + (ms - last) * 0.04
    if (slow > 27 && dpr > 1) { dpr = Math.max(1, dpr - 0.25); slow = 14; frames = 0; resize() }
  } else slow = 14
  last = ms
  step(dt)
  composer.render()
  requestAnimationFrame(frame)
}

function step(dt: number) {
  clock += dt
  const t = clock
  pos += (goal - pos) * (calm ? 1 : 1 - Math.exp(-dt * 4.2))
  const near = Math.max(0, Math.min(6, Math.round(goal)))
  if (near !== chapter) enter(near, t)
  const i = Math.min(5, Math.floor(pos))
  const f0 = pos - i
  const f = f0 * f0 * (3 - 2 * f0)
  const a = MOODS[i]!
  const b = MOODS[i + 1]!

  mix('top', skyU.top.value, a, b, f)
  mix('mid', skyU.mid.value, a, b, f)
  mix('low', skyU.low.value, a, b, f)
  mix('sun', skyU.sunC.value, a, b, f)
  mix('crest', seaU.crest.value, a, b, f)
  mix('sea', seaMat.color, a, b, f)
  fogC.copy(skyU.low.value).lerp(skyU.mid.value, 0.35)
  sun.color.copy(skyU.sunC.value)
  sun.intensity = num(a.sunI, b.sunI, f)
  hemi.color.copy(skyU.mid.value).lerp(cB.set(0xffffff), 0.45)
  hemi.groundColor.copy(seaMat.color)
  hemi.intensity = num(a.amb, b.amb, f) * 1.25
  rim.color.copy(skyU.low.value)
  skyU.stars.value = num(a.stars, b.stars, f)
  skyU.aurora.value = num(a.aurora, b.aurora, f)
  skyU.t.value = seaU.t.value = t
  skyU.sunD.value.set(num(a.sunAt[0], b.sunAt[0], f), num(a.sunAt[1], b.sunAt[1], f), -1)
  sun.position.set(skyU.sunD.value.x * 16 + 4, 10 + skyU.sunD.value.y * 10, 9)
  bloom.strength = num(a.bloom, b.bloom, f) * 0.55

  // 鏡頭：章與章之間往外拉一點再推近，加上滑鼠的視差
  const wide = Math.sin(f0 * Math.PI) * 2.4
  const m = small()
  look.lerp(mouse, 0.06)
  const drift = calm ? 0 : 1
  v.set(num(a.cam[0], b.cam[0], f), num(a.cam[1], b.cam[1], f), num(a.cam[2], b.cam[2], f) + wide)
  if (m) v.multiplyScalar(1.22).setX(v.x * 0.45)
  camera.position.set(v.x + look.x * 1.1 * drift + Math.sin(t * 0.23) * 0.25 * drift, Math.max(1.2, v.y + look.y * 0.6 * drift + Math.sin(t * 0.31) * 0.12 * drift), v.z)
  camera.lookAt(num(a.aim[0], b.aim[0], f), num(a.aim[1], b.aim[1], f), num(a.aim[2], b.aim[2], f))
  // 文字在左，主角讓到右邊；手機是文字在下、主角往上；最後一章置中
  const center = Math.max(0, pos - 5)
  const W = innerWidth
  const H = renderer.domElement.clientHeight || innerHeight
  if (m) camera.setViewOffset(W, H, 0, H * 0.2, W, H)
  else camera.setViewOffset(W, H, -W * 0.17 * (1 - center), H * 0.13 * center, W, H)

  const act = calm ? 'idle' : MOODS[Math.max(0, chapter)]!.act
  v.set(look.x, look.y, 0)
  hero.update(t, look, act)
  hero.root.rotation.y = act === 'type' ? 0.12 : 0
  const wantTeam = chapter === 4 ? 1 : 0
  teamIn += (wantTeam - teamIn) * (calm ? 1 : 1 - Math.exp(-dt * 5))
  team.forEach((c, k) => {
    const s = Math.min(1, Math.max(0, teamIn * 1.6 - k * 0.1)) * 0.62
    c.root.visible = s > 0.01
    if (!c.root.visible) return
    c.root.scale.setScalar(s)
    c.root.rotation.y = -Math.atan2(c.root.position.x, 9)
    c.update(t, look, act)
  })

  if (chapter === 3 && !touched && !calm && t - Math.max(tourAt, morphAt) > 4.6) {
    tourAt = t
    fly(TOUR[(TOUR.indexOf(city) + 1) % TOUR.length]!)
  }
  lens.uniforms.warp!.value *= Math.exp(-dt * 3)
  lens.uniforms.t!.value = t % 10
  drawSwarm(t)
  swarm.position.y = chapter === 6 ? Math.sin(t * 2.4) * 0.12 : 0
  const beat = chapter === 6 && !calm ? 1 + Math.max(0, Math.sin(t * 4.8)) ** 6 * 0.035 : 1
  swarm.scale.setScalar(beat)

  const pe = t - popAt
  pops.visible = pe < 1.6
  if (pops.visible) {
    for (let k = 0; k < POP; k++) {
      const an = k * 2.4
      const sp = 1.6 + (k % 5) * 0.55
      dummy.position.set(Math.cos(an) * sp * pe * 1.5, 2.4 + (3.4 + (k % 4)) * pe - 4.6 * pe * pe, 1.4 + Math.sin(an) * sp * pe * 1.5)
      dummy.rotation.set(pe * k, pe * 4, 0)
      dummy.scale.setScalar(Math.max(0.0001, 0.16 * (1 - pe / 1.6)))
      dummy.updateMatrix()
      pops.setMatrixAt(k, dummy.matrix)
    }
    pops.instanceMatrix.needsUpdate = true
  }
  if (!calm) for (const c of clouds.children) {
    c.position.x += c.userData.v * dt
    if (c.position.x > 34) c.position.x = -34
  }

  // 跟著 3D 走的字：說話泡泡、技能名牌
  const put = (el: HTMLElement, x: number, y: number, z: number) => {
    v.set(x, y, z).project(camera)
    el.style.transform = `translate(${((v.x + 1) / 2) * W}px, ${((1 - v.y) / 2) * H}px) translate(-50%, -100%)`
  }
  if (sayUntil > t) put(sayBox, hero.root.position.x, hero.root.children.at(-1)!.position.y + 2.35, hero.root.position.z)
  else sayBox.classList.remove('on')
  if (chapter === 5 && !m) tree.gems.forEach((g, k) => put(tags[k]!, g.x, g.y - 0.62, g.z + 0.3))
}

readScroll()
pos = goal
camera.updateMatrixWorld()
document.documentElement.classList.add('ready')
requestAnimationFrame(frame)
// 測試用：手動推進（無頭瀏覽器截圖）
;(window as unknown as { __world: unknown }).__world = { step, render: () => composer.render(), info: renderer.info, get dpr() { return dpr }, get chapter() { return chapter }, get slow() { return slow } }
