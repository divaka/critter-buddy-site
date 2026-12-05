// 小怪獸的動作：每個動作＝身體怎麼動（位移、手、表情）＋手上／旁邊的東西＋偶爾一個配角。
// 座標用「小怪獸自己的格子」（身體 16 寬 × 11 高，左上 0,0），畫的時候乘上放大倍數 S。

import type { Face } from './sprites'

export type Act =
  // 跟著 Claude 工作
  | 'type' | 'read' | 'search' | 'todo' | 'call' | 'think'
  // 運動
  | 'pushup' | 'jumpjack' | 'rope' | 'dribble' | 'kick' | 'badminton' | 'run' | 'stretch' | 'yoga' | 'lift' | 'hoop' | 'skate' | 'meditate'
  // 玩
  | 'game' | 'handheld' | 'dance' | 'music' | 'paint' | 'photo' | 'balloon' | 'kite' | 'spin' | 'cheer'
  // 生活
  | 'eat' | 'drink' | 'coffee' | 'icecream' | 'nap' | 'wave' | 'sweep' | 'water' | 'stargaze' | 'pray'
  // 天氣與地方
  | 'snowman' | 'sand' | 'puddle'

export type Buddy = 'cat' | 'dog' | 'bird' | 'friend' | 'snail' | 'butterfly' | 'pigeon' | 'frog' | 'crab' | 'owl'

/** 東西與配角用的顏色 */
export const ACOL: Record<string, number> = {
  K: 0x2b2b33, k: 0x55565c, g: 0x9aa0a8, A: 0xb7bfca, W: 0xf7f7f2, w: 0xe2e6ea,
  C: 0x9fe3ff, L: 0xcfe8ff, B: 0x3e7bd9, b: 0x223a66, R: 0xd9483b, r: 0xff5c7a, O: 0xf08a3c,
  Y: 0xf2c94c, y: 0xc9971f, G: 0x6dbb5e, T: 0x3f7f45, N: 0x8a5a3b, n: 0xc9a27a, P: 0xf4a7b9,
  V: 0x8f6cc9, S: 0xfff2d8, D: 0xe0b27a, E: 0x222222, M: 0x7a3426, F: 0xff9f43, Q: 0x5ac8fa,
}

/** 東西的像素畫（每列等寬，. 透明） */
export const OBJ: Record<string, string[]> = {
  laptop: ['.KKKKKK', '.KCCCCK', '.KCLCCK', '.KCCCCK', 'AAAAAAAA', '.gggggg.'],
  paper: ['WWWWWWW', 'WkkkkkW', 'WWWWWWW', 'WkkkW.W', 'WWWWWWW', 'WBBGYRW', 'WWWWWWW'],
  magnifier: ['.kkk.', 'kLLLk', 'kLWLk', 'kLLLk', '.kkkN', '....N', '.....N'],
  clipboard: ['.NkkN.', 'NWWWWN', 'NWGkkN', 'NWWWWN', 'NWGkkN', 'NWWWWN', 'NNNNNN'],
  phone: ['KKK', 'KCK', 'KCK', 'KCK', 'KKK'],
  basketball: ['.OOO.', 'OOKOO', 'OKKKO', 'OOKOO', '.OOO.'],
  soccer: ['.WWW.', 'WKWKW', 'WWKWW', 'WKWKW', '.WWW.'],
  racket: ['.kkk.', 'kwwwk', 'kwwwk', 'kwwwk', '.kkk.', '..N..', '..N..', '..N..'],
  shuttle: ['W.W', 'WWW', '.R.'],
  controller: ['.kkkkk.', 'kkRkBkk', 'kRRkkBk', 'kkRkkkk', 'kk...kk'],
  handheld: ['RKKKKKB', 'RKCCCKB', 'RKCCCKB', 'RKKKKKB'],
  tv: ['KKKKKKKKK', 'KCQCBCQCK', 'KQCBCQCBK', 'KCBQCBQCK', 'KKKKKKKKK', '...kkk...', '..kkkkk..'],
  guitar: ['......K', '.....N.', '....N..', '.NNN...', 'NYKYN..', 'NYYYN..', '.NNN...'],
  easel: ['NWWWWWWN', 'NWBBYYWN', 'NWGGBBWN', 'NWWWWWWN', '.N....N.', 'N......N'],
  camera: ['.KK....', 'KKKKKKK', 'KAAKAAK', 'KAKKKAK', 'KAAKAAK', 'KKKKKKK'],
  balloon: ['.rrr.', 'rrrrr', 'rWrrr', 'rrrrr', '.rrr.', '..r..'],
  kite: ['..R..', '.RYR.', 'RYRYR', '.RYR.', '..R..'],
  bento: ['NNNNNNN', 'NWWGRRN', 'NWWGYYN', 'NNNNNNN'],
  bubbletea: ['..k..', '.wkw.', 'wwwww', 'wDDDw', 'wDDDw', 'wKDKw', 'wwwww'],
  coffee: ['.....', 'WWWW.', 'WNNWW', 'WNNWW', 'WWWW.'],
  icecream: ['.PPP.', 'PPWPP', '.YYY.', '.YyY.', '..Y..'],
  broom: ['...N', '..N.', '.N..', 'N...', 'YYY.', 'YYYY'],
  wateringcan: ['.....BB', 'BBBB.B.', 'BBBBB..', 'BBBB...'],
  plant: ['.G.G.', 'GGGGG', '.GTG.', '..T..', '.NNN.', '.NNN.'],
  telescope: ['.....kk', '...kkA.', '.kkA...', 'kA.....', '.N.....', 'N.N....'],
  snowman: ['..KK..', '.KKKK.', '..WW..', '.WEWW.', '.WWOW.', '..WW..', '.WWWW.', 'WWEWWW', 'WWWWWW', '.WWWW.'],
  sandcastle: ['.R..R..', 'DDDDDDD', 'DNDDNDD', 'DDDDDDD', 'DDDNNDD', 'DDDNNDD'],
  dumbbell: ['k...k', 'kAAAk', 'k...k'],
  thought: ['.WWWW.', 'WWkkWW', 'WWWkWW', 'WWkWWW', '.WWWW.', '...W..', '....W.'],
  notes: ['.K..K', '.KK.K', '.K.KK', 'KK.KK', 'K..K.'],
  skateboard: ['.RRRRRRRRRRRRRR.', 'RRRRRRRRRRRRRRRR', '..K..........K..'],
  mat: ['VVVVVVVVVVVVVVVVVVVV'],
  hands: ['OO', 'OO'],
  check: ['....G', '...G.', 'G.G..', '.G...'],
  star: ['..Y..', '.YYY.', 'YYYYY', '.YYY.', '..Y..'],
  heart: ['.r.r.', 'rrrrr', 'rrrrr', '.rrr.', '..r..'],
  sweat: ['.L', 'LL'],
  splash: ['L.L.L', '.L.L.'],
  zzz: ['WWW', '..W', '.W.', 'WWW'],
  letter: ['WWWWWW', 'WkWWkW', 'WWkkWW', 'WWWWWW'],
}

/** 配角：兩格動畫（第二格可省） */
export const BUDDY: Record<Buddy, { frames: string[][]; fly?: boolean }> = {
  cat: {
    frames: [
      ['k...k...', 'kk.kk...', 'kWkWk...', 'kkPkk..k', '.kkkkkk.', '.kkkkkk.', '.k.k.k.k'],
      ['k...k...', 'kk.kk..k', 'kWkWk..k', 'kkPkk.k.', '.kkkkkk.', '.kkkkkk.', 'k.k.k.k.'],
    ],
  },
  dog: {
    frames: [
      ['NN.......', 'NDDD.....', 'DEDDD...N', 'DDDKD..N.', '.DDDDDDD.', '.DDDDDDD.', '.D.D.D.D.'],
      ['NN.......', 'NDDD....N', 'DEDDD...N', 'DDDKD..N.', '.DDDDDDD.', '.DDDDDDD.', 'D.D.D.D..'],
    ],
  },
  bird: { fly: true, frames: [['B.....B', '.B...B.', '..BBB..', '..BEBO.', '...BB..'], ['.......', 'BB...BB', '..BBB..', '..BEBO.', '...BB..']] },
  friend: {
    frames: [
      ['..BBBBB..', '.BBBBBBB.', 'BBWEBWEBB', 'BBEEBEEBB', 'BBBBMBBBB', '.BBBBBBB.', '..b...b..'],
      ['..BBBBB..', '.BBBBBBB.', 'BBWEBWEBB', 'BBEEBEEBB', 'BBBMMMBBB', '.BBBBBBB.', '...b.b...'],
    ],
  },
  snail: { frames: [['...NNN.', '..NnnnN', '..NnNnN', 'G.NNNN.', 'GGGGGGG'], ['....NNN', '...Nnnn', '..NnNnN', '.GNNNN.', 'GGGGGGG']] },
  butterfly: { fly: true, frames: [['P...P', 'PPKPP', '.PKP.', 'PPKPP', 'P...P'], ['.....', '.PKP.', '..K..', '.PKP.', '.....']] },
  pigeon: { fly: true, frames: [['A.....A', '.A...A.', '..AAA..', '.AEAAW.', '..AAWW.', '...W...'], ['.......', 'AA...AA', '..AAA..', '.AEAAW.', '..AAWW.', '...W...']] },
  frog: { frames: [['.G...G.', 'GWG.GWG', 'GGGGGGG', 'GGRRRGG', '.GGGGG.', 'G.G.G.G'], ['.G...G.', 'GWG.GWG', 'GGGGGGG', 'GGGGGGG', '.GGGGG.', '.G...G.']] },
  crab: { frames: [['R.....R', 'RR...RR', '.RERER.', 'RRRRRRR', '.R.R.R.'], ['.R...R.', 'RR...RR', '.RERER.', 'RRRRRRR', 'R.R.R.R']] },
  owl: { fly: true, frames: [['N.....N', 'NNNNNNN', 'NWYNYWN', 'NNNONNN', '.NDDDN.', '..YNY..'], ['N.....N', 'NNNNNNN', 'NWENEWN', 'NNNONNN', '.NDDDN.', '..YNY..']] },
}

/** 一格動作的樣子 */
export type ActFrame = {
  /** 身體左右／上下位移（小怪獸格子） */
  dx?: number
  dy?: number
  face?: Face
  /** 手：小怪獸格子裡的點（身體色） */
  arms?: [number, number][]
  /** 東西：哪一個、放在小怪獸格子的哪裡（左上角） */
  objs?: { id: string; x: number; y: number; flip?: boolean }[]
  /** 腳輪流抬（跑步） */
  legs?: 'alt' | 'tuck'
  /** 左右翻面（轉圈） */
  flip?: boolean
  /** 畫線：例如跳繩、風箏線（小怪獸格子的兩點） */
  lines?: { from: [number, number]; to: [number, number]; color: number }[]
}

const wave = (t: number, n: number) => Math.floor(t / n) % 2
const tri = (t: number, n: number) => {
  const k = t % (n * 2)
  return k < n ? k : n * 2 - k
}

/** 每個動作每一格長什麼樣 */
export function actFrame(act: Act, t: number): ActFrame {
  switch (act) {
    case 'type':
      return { face: 'open', arms: [[11, 6 + wave(t, 1)], [13, 7 - wave(t, 1)]], objs: [{ id: 'laptop', x: 10, y: 4 }] }
    case 'read':
      return { dy: wave(t, 10), face: 'open', objs: [{ id: 'paper', x: 4, y: 5 }], arms: [[3, 7], [12, 7]] }
    case 'search':
      return { face: 'open', objs: [{ id: 'magnifier', x: 10 + tri(t, 6), y: 1 }], arms: [[12, 6]] }
    case 'todo':
      return { face: 'open', objs: [{ id: 'clipboard', x: 12, y: 3 }, ...(t % 16 > 8 ? [{ id: 'check', x: 14, y: -3 }] : [])], arms: [[12, 6]] }
    case 'call':
      return { face: wave(t, 6) ? 'happy' : 'open', objs: [{ id: 'phone', x: 14, y: 2 }], arms: [[14, 5], [15, 5]] }
    case 'think':
      return { face: 'open', dy: wave(t, 8), objs: [{ id: 'thought', x: 12, y: -8 }] }
    case 'pushup': {
      const down = wave(t, 3)
      return { dy: down * 3, face: down ? 'closed' : 'open', arms: [[0, 8 + 0], [15, 8], [-1, 9], [16, 9]], legs: 'tuck', objs: t % 12 < 6 ? [{ id: 'sweat', x: 16, y: 0 }] : [] }
    }
    case 'jumpjack': {
      const up = [0, 2, 4, 2][t % 4]!
      return { dy: -up, face: 'happy', arms: up > 1 ? [[-1, 1], [16, 1], [-2, 0], [17, 0]] : [[-1, 7], [16, 7]] }
    }
    case 'rope': {
      const k = t % 6
      const up = [0, 2, 3, 2, 0, 0][k]!
      const over = k < 3
      return {
        dy: -up,
        face: 'happy',
        arms: [[-1, 6 - up], [16, 6 - up]],
        lines: over ? [{ from: [-1, 6 - up], to: [0, -2 - up], color: 0xd9483b }, { from: [16, 6 - up], to: [15, -2 - up], color: 0xd9483b }] : [{ from: [-1, 6 - up], to: [-1, 11], color: 0xd9483b }, { from: [16, 6 - up], to: [16, 11], color: 0xd9483b }, { from: [-1, 11], to: [16, 11], color: 0xd9483b }],
        objs: over ? [{ id: 'rope-top', x: 0, y: -3 - up }] : [],
      }
    }
    case 'dribble': {
      const b = [0, 2, 4, 5, 4, 2][t % 6]!
      return { face: 'open', arms: [[16, 5 + Math.min(2, b)]], objs: [{ id: 'basketball', x: 16, y: 4 + b }] }
    }
    case 'kick': {
      const k = t % 16
      const bx = k < 8 ? 16 + k * 2 : 32 - (k - 8) * 2
      return { face: k < 3 ? 'happy' : 'open', legs: k < 2 ? 'alt' : undefined, objs: [{ id: 'soccer', x: bx, y: 6 - (k < 8 ? tri(k, 4) : tri(k - 8, 4)) }] }
    }
    case 'badminton': {
      const k = t % 12
      const sx = k < 6 ? 16 + k * 3 : 34 - (k - 6) * 3
      const sy = -6 + Math.abs(k % 6 - 3) * 2
      return { face: 'happy', arms: [[16, 4]], objs: [{ id: 'racket', x: 15, y: k < 2 ? -4 : -1, flip: k >= 2 }, { id: 'shuttle', x: sx, y: sy }] }
    }
    case 'run':
      return { dx: tri(t, 4) - 2, dy: -wave(t, 1), face: 'open', legs: 'alt', arms: [[-1, 5 + wave(t, 1)], [16, 6 - wave(t, 1)]], objs: t % 10 < 5 ? [{ id: 'sweat', x: 16, y: 0 }] : [] }
    case 'stretch': {
      const up = wave(t, 5)
      return { dy: -up, face: up ? 'closed' : 'happy', arms: up ? [[-1, 0], [16, 0], [-1, -1], [16, -1]] : [[-1, 5], [16, 5]] }
    }
    case 'yoga':
      return { dx: tri(t, 8) - 4 > 0 ? 1 : 0, face: 'closed', arms: [[-2, 4], [-1, 4], [16, 4], [17, 4]], objs: [{ id: 'mat', x: -2, y: 11 }] }
    case 'lift': {
      const up = wave(t, 3)
      return { face: up ? 'alert' : 'open', arms: [[16, up ? 2 : 5]], objs: [{ id: 'dumbbell', x: 15, y: up ? -1 : 3 }] }
    }
    case 'hoop': {
      const k = t % 4
      return { dx: k === 1 ? 1 : k === 3 ? -1 : 0, face: 'happy', lines: [{ from: [-2, 7 + (k % 2)], to: [17, 7 - (k % 2)], color: 0xf2c94c }] }
    }
    case 'skate':
      return { dx: tri(t, 10) - 5, face: 'happy', arms: [[-1, 4], [16, 4]], objs: [{ id: 'skateboard', x: 0, y: 11 }] }
    case 'meditate':
      return { dy: -2 - wave(t, 8), face: 'closed', arms: [[-1, 6], [16, 6]], legs: 'tuck' }
    case 'game':
      return { face: wave(t, 7) ? 'happy' : 'alert', arms: [[5, 7], [10, 7]], objs: [{ id: 'controller', x: 4, y: 6 }, { id: 'tv', x: 18, y: 1 }] }
    case 'handheld':
      return { face: wave(t, 9) ? 'happy' : 'open', arms: [[4, 7], [11, 7]], objs: [{ id: 'handheld', x: 5, y: 6 }] }
    case 'dance': {
      const k = t % 4
      return { dx: k < 2 ? -1 : 1, dy: -(k % 2), face: 'happy', arms: k < 2 ? [[-1, 1], [16, 6]] : [[-1, 6], [16, 1]], objs: [{ id: 'notes', x: 13 + (t % 3), y: -6 - (t % 4) }] }
    }
    case 'music':
      return { face: wave(t, 6) ? 'closed' : 'happy', arms: [[7, 6 + wave(t, 1)]], objs: [{ id: 'guitar', x: 3, y: 3 }, { id: 'notes', x: 14 + (t % 3), y: -6 - (t % 4) }] }
    case 'paint':
      return { face: 'open', arms: [[16, 3 + tri(t, 3)]], objs: [{ id: 'easel', x: 17, y: 2 }] }
    case 'photo':
      return { face: t % 14 === 0 ? 'closed' : 'open', arms: [[4, 5], [11, 5]], objs: [{ id: 'camera', x: 5, y: 3 }, ...(t % 14 < 2 ? [{ id: 'star', x: 6, y: -3 }] : [])] }
    case 'balloon':
      return { dy: -wave(t, 6), face: 'happy', arms: [[16, 3]], objs: [{ id: 'balloon', x: 15, y: -12 + wave(t, 4) }], lines: [{ from: [17, -7], to: [16, 3], color: 0xffffff }] }
    case 'kite': {
      const kx = 17 + tri(t, 3)
      return { face: 'happy', arms: [[16, 3]], objs: [{ id: 'kite', x: kx, y: -14 + tri(t, 2) }], lines: [{ from: [kx + 2, -12], to: [16, 3], color: 0xffffff }] }
    }
    case 'spin':
      return { flip: wave(t, 2) === 1, face: 'happy', dy: -wave(t, 1) }
    case 'cheer':
      return { dy: -[0, 2, 3, 2][t % 4]!, face: 'happy', arms: [[-1, 1], [16, 1]], objs: [{ id: 'star', x: 2 + (t % 5) * 3, y: -6 - (t % 3) }] }
    case 'eat':
      return { dy: wave(t, 2), face: wave(t, 4) ? 'happy' : 'open', arms: [[5, 7], [10, 7]], objs: [{ id: 'bento', x: 4, y: 8 }] }
    case 'drink':
      return { face: wave(t, 8) ? 'happy' : 'open', arms: [[13, 5]], objs: [{ id: 'bubbletea', x: 13, y: 2 }] }
    case 'coffee':
      return { face: wave(t, 10) ? 'closed' : 'open', arms: [[13, 6]], objs: [{ id: 'coffee', x: 13, y: 4 }, { id: t % 4 < 2 ? 'steam1' : 'steam2', x: 14, y: 1 }] }
    case 'icecream':
      return { face: 'happy', arms: [[14, 5]], objs: [{ id: 'icecream', x: 14, y: 0 }] }
    case 'nap':
      return { dy: 1, face: 'closed', legs: 'tuck', objs: t % 12 < 9 ? [{ id: 'zzz', x: 15 + Math.floor((t % 12) / 3), y: -3 - Math.floor((t % 12) / 2) }] : [] }
    case 'wave':
      return { face: 'happy', arms: [[16, 1 + wave(t, 2) * 2], [17, wave(t, 2) * 2]] }
    case 'sweep':
      return { dx: tri(t, 6) - 3, face: 'open', arms: [[15, 5]], objs: [{ id: 'broom', x: 15 + (wave(t, 3) ? 1 : 0), y: 4 }] }
    case 'water':
      return { face: 'happy', arms: [[15, 5]], objs: [{ id: 'wateringcan', x: 15, y: 3 }, { id: 'plant', x: 22, y: 5 }, ...(t % 4 < 2 ? [{ id: 'splash', x: 21, y: 4 }] : [])] }
    case 'stargaze':
      return { face: 'open', arms: [[14, 4]], objs: [{ id: 'telescope', x: 13, y: 1 }, ...(t % 20 < 4 ? [{ id: 'star', x: 22, y: -10 }] : [])] }
    case 'pray':
      return { face: 'closed', dy: wave(t, 10), arms: [[7, 6], [8, 6], [7, 5], [8, 5]] }
    case 'snowman':
      return { face: 'happy', arms: [[16, 5 + wave(t, 3)]], objs: [{ id: 'snowman', x: 18, y: 1 }] }
    case 'sand':
      return { face: 'happy', dy: wave(t, 3), arms: [[16, 7 + wave(t, 2)]], objs: [{ id: 'sandcastle', x: 18, y: 5 }] }
    case 'puddle': {
      const up = [0, 2, 3, 2, 0, 0][t % 6]!
      return { dy: -up, face: 'happy', objs: up === 0 ? [{ id: 'splash', x: -2, y: 10 }, { id: 'splash', x: 13, y: 10 }] : [] }
    }
  }
}

/** 特別的東西：程式畫的 */
OBJ['rope-top'] = ['.RRRRRRRRRRRRRR.']
OBJ.steam1 = ['W.', '.W', 'W.']
OBJ.steam2 = ['.W', 'W.', '.W']

/** 走路／跳的時候眼睛會動：這些動作身體不動，可以點眼睛 */
export const STILL_ACTS: ReadonlySet<Act> = new Set<Act>(['type', 'search', 'todo', 'call', 'game', 'handheld', 'paint', 'photo', 'drink', 'coffee', 'icecream', 'wave', 'water', 'stargaze', 'snowman', 'lift', 'dribble', 'kick', 'badminton'])
