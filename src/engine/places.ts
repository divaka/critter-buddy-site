// 小怪獸今天在哪裡：台北各區為主，偶爾到世界城市。
// 每個地點＝地面種類＋遠景樓群密度＋1–3 個地標像素畫（ASCII）。
// 白天／黃昏／晚上不另外畫：同一張圖由 drawPlace 換配色（晚上 L 窗戶亮燈）。

/**
 * 地標像素畫的字元：
 *  .  透明
 *  M  主體剪影（灰藍；黃昏紫；晚上深藍）
 *  D  主體暗面
 *  L  窗戶（白天淡、晚上隨機亮黃燈）
 *  R 紅  O 橘  Y 金黃  W 白  G 綠  T 深綠（樹）  B 藍  C 玻璃青  K 黑  S 石頭米  P 粉  N 木頭棕  E 磚紅  V 紫  A 銀灰
 */
export type Landmark = {
  /** 由上到下每一列，同一張圖每列等寬 */
  art: string[]
  /** 中心在畫面寬度的哪裡（0–1） */
  x: number
  /** 圖的高度佔天空到地面距離的幾成（0.2–0.75） */
  h: number
  /** 晚上這個地標會發光（例如 101 頂端紅燈、摩天輪） */
  glow?: boolean
}

export type Ground = 'grass' | 'park' | 'street' | 'plaza' | 'sand' | 'snow' | 'river' | 'temple' | 'hill'

export type Place = {
  id: string
  /** 顯示用中文名（例如「大稻埕」「巴黎」） */
  name: string
  area: 'taipei' | 'world'
  /** 世界城市：國旗、座標（天氣用） */
  flag?: string
  lat?: number
  lon?: number
  ground: Ground
  /** 遠方樓群：0 沒有、1 低矮、2 一般、3 很密很高 */
  skyline: 0 | 1 | 2 | 3
  /** 左邊要不要畫那棵圓樹 */
  tree?: boolean
  /** 樹的顏色換成棕櫚樹（熱帶） */
  palm?: boolean
  /** 遠景有水（河、海）：畫在地面上方一條 */
  water?: boolean
  /** 遠山（台北盆地四周的山、陽明山…） */
  hills?: boolean
  marks: Landmark[]
}

export const COLORS: Record<string, number> = {
  R: 0xd9483b,
  O: 0xf08a3c,
  Y: 0xf2c94c,
  W: 0xf7f7f2,
  G: 0x6dbb5e,
  T: 0x3f7f45,
  B: 0x3e7bd9,
  C: 0x9fd3e0,
  K: 0x2b2b33,
  S: 0xd8c8a8,
  P: 0xf4a7b9,
  N: 0x8a5a3b,
  E: 0xb5523b,
  V: 0x8f6cc9,
  A: 0xb7bfca,
}

/** 地面兩層顏色（上緣、下面） */
export const GROUND: Record<Ground, [number, number]> = {
  grass: [0x7cbf6a, 0x4f9a4a],
  park: [0x8fd07a, 0x5aa552],
  street: [0x9aa0a8, 0x6d727a],
  plaza: [0xd9cdb4, 0xb8a98c],
  sand: [0xf1dca4, 0xd8bd7c],
  snow: [0xf4f8fc, 0xc9d8e6],
  river: [0x7cbf6a, 0x4f8f55],
  temple: [0xc9a27a, 0x9c7552],
  hill: [0x6fae5e, 0x447f40],
}
