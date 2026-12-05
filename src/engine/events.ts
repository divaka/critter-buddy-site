// 小怪獸的 100 個隨機事件：有邏輯地挑——
// Claude 在改檔／跑指令 → 跑到電腦前打字；在讀檔 → 進入看報告模式；上網查 → 拿放大鏡；
// 閒著 → 運動、玩、生活小事、朋友來找；也看時段、天氣、在哪裡（海邊堆沙堡、下雪堆雪人、廟口拜拜）。

import type { Act, Buddy } from './acts'
import type { Ground } from './places'
import type { Period, Weather } from './sprites'

/** Claude 現在在做什麼 */
export type Work = 'idle' | 'type' | 'read' | 'search' | 'todo' | 'agent'

export type EventCtx = {
  work: Work
  period: Period
  weather?: Weather
  ground: Ground
  area: 'taipei' | 'world'
}

export type EventDef = {
  id: string
  /** 泡泡裡說的話（短） */
  line: string
  act: Act
  buddy?: Buddy
  /** 什麼時候會發生（沒寫＝閒著時都可能） */
  work?: Work[]
  period?: Period[]
  weather?: Weather[]
  ground?: Ground[]
  area?: 'taipei' | 'world'
  /** 被挑中的機會（預設 1） */
  weight?: number
}

const W = (work: Work, list: [string, string, Act, Buddy?][]): EventDef[] =>
  list.map(([id, line, act, buddy]) => ({ id, line, act, work: [work], ...(buddy ? { buddy } : {}) }))

const WET: Weather[] = ['rain', 'storm']
const SUNNY: Weather[] = ['clear', 'partly']

export const EVENTS: EventDef[] = [
  // ---- 跟著 Claude 工作（26）----
  ...W('type', [
    ['type-fast', '我也來打字！噠噠噠', 'type'],
    ['type-focus', '專心模式，開！', 'type'],
    ['type-coffee', '先喝一口，再繼續寫', 'coffee'],
    ['type-think', '這行要怎麼寫比較好呢…', 'think'],
    ['type-cheer', '改好一段了，耶！', 'cheer'],
    ['type-cat', '貓咪也來看你寫程式', 'type', 'cat'],
    ['type-friend', '小藍來幫忙按 Enter', 'type', 'friend'],
    ['type-sweat', '好多檔案，衝啊', 'type'],
  ]),
  ...W('read', [
    ['read-report', '進入看報告模式…', 'read'],
    ['read-careful', '一行一行仔細看', 'read'],
    ['read-owl', '貓頭鷹老師陪我讀', 'read', 'owl'],
    ['read-think', '嗯…這裡有點意思', 'think'],
    ['read-coffee', '看報告配咖啡', 'coffee'],
    ['read-todo', '重點記下來', 'todo'],
  ]),
  ...W('search', [
    ['search-glass', '拿放大鏡上網找找', 'search'],
    ['search-scope', '用望遠鏡看遠一點', 'stargaze'],
    ['search-bird', '小鳥幫我送消息來了', 'search', 'bird'],
    ['search-think', '找到線索了嗎？', 'think'],
  ]),
  ...W('todo', [
    ['todo-list', '待辦清單，一項一項來', 'todo'],
    ['todo-check', '打勾！好舒服', 'todo'],
    ['todo-cheer', '又完成一件！', 'cheer'],
    ['todo-plan', '先想好順序', 'think'],
  ]),
  ...W('agent', [
    ['agent-call', '打電話叫朋友來幫忙', 'call'],
    ['agent-friend', '小藍來支援了！', 'wave', 'friend'],
    ['agent-pigeon', '派信鴿出去送任務', 'wave', 'pigeon'],
    ['agent-dog', '狗狗去幫忙找東西', 'call', 'dog'],
  ]),

  // ---- 運動（24）----
  { id: 'pushup', line: '伏地挺身，一、二、一、二', act: 'pushup' },
  { id: 'pushup-10', line: '再十下就好！', act: 'pushup' },
  { id: 'pushup-cat', line: '貓咪在旁邊數數', act: 'pushup', buddy: 'cat' },
  { id: 'jumpjack', line: '開合跳，醒醒腦', act: 'jumpjack' },
  { id: 'jumpjack-friend', line: '跟小藍一起開合跳', act: 'jumpjack', buddy: 'friend' },
  { id: 'rope', line: '跳繩跳繩，咻咻咻', act: 'rope' },
  { id: 'rope-100', line: '挑戰連跳一百下！', act: 'rope' },
  { id: 'dribble', line: '運球練習中', act: 'dribble' },
  { id: 'dribble-dog', line: '狗狗想搶我的球', act: 'dribble', buddy: 'dog' },
  { id: 'kick', line: '射門！', act: 'kick', ground: ['grass', 'park', 'hill', 'river'] },
  { id: 'kick-friend', line: '跟小藍踢球', act: 'kick', buddy: 'friend' },
  { id: 'badminton', line: '打羽球！殺球～', act: 'badminton', weight: 2 },
  { id: 'badminton-friend', line: '跟小藍對打羽球', act: 'badminton', buddy: 'friend', weight: 2 },
  { id: 'badminton-smash', line: '這球我接到了！', act: 'badminton' },
  { id: 'run', line: '原地慢跑，跑跑跑', act: 'run' },
  { id: 'run-dog', line: '跟狗狗賽跑', act: 'run', buddy: 'dog' },
  { id: 'stretch', line: '伸個懶腰～', act: 'stretch', weight: 2 },
  { id: 'stretch-morning', line: '早安伸展', act: 'stretch', period: ['dawn'] },
  { id: 'yoga', line: '做一下瑜伽', act: 'yoga' },
  { id: 'yoga-cat', line: '貓咪也會做貓式', act: 'yoga', buddy: 'cat' },
  { id: 'lift', line: '舉啞鈴，練手臂', act: 'lift' },
  { id: 'hoop', line: '轉呼拉圈！', act: 'hoop' },
  { id: 'skate', line: '溜滑板咻～', act: 'skate', ground: ['street', 'plaza'] },
  { id: 'meditate', line: '靜坐三分鐘，呼吸', act: 'meditate' },

  // ---- 玩（16）----
  { id: 'game', line: '偷打一下電動', act: 'game', weight: 2 },
  { id: 'game-win', line: '破關了！', act: 'game' },
  { id: 'game-friend', line: '跟小藍連線對戰', act: 'game', buddy: 'friend' },
  { id: 'handheld', line: '掌機玩一下下', act: 'handheld' },
  { id: 'handheld-night', line: '睡前再一關就好', act: 'handheld', period: ['night'] },
  { id: 'dance', line: '跳舞時間！', act: 'dance' },
  { id: 'dance-frog', line: '青蛙也來跳舞', act: 'dance', buddy: 'frog' },
  { id: 'music', line: '彈一首歌給你聽', act: 'music' },
  { id: 'music-bird', line: '小鳥跟著唱', act: 'music', buddy: 'bird' },
  { id: 'paint', line: '畫一幅今天的風景', act: 'paint' },
  { id: 'photo', line: '幫你拍一張！笑一個', act: 'photo' },
  { id: 'photo-place', line: '這裡好美，拍起來', act: 'photo', area: 'world' },
  { id: 'balloon', line: '撿到一顆氣球', act: 'balloon' },
  { id: 'kite', line: '放風箏～', act: 'kite', weather: SUNNY, ground: ['grass', 'park', 'hill', 'river', 'sand'] },
  { id: 'spin', line: '轉圈圈～', act: 'spin' },
  { id: 'cheer', line: '幫你加油！', act: 'cheer' },

  // ---- 生活（18）----
  { id: 'eat-bento', line: '吃便當囉', act: 'eat', period: ['day'] },
  { id: 'eat-dog', line: '狗狗也想吃一口', act: 'eat', buddy: 'dog' },
  { id: 'drink-boba', line: '喝珍奶，好幸福', act: 'drink', weight: 2 },
  { id: 'drink-afternoon', line: '下午茶時間', act: 'drink', period: ['dusk'] },
  { id: 'coffee', line: '來杯咖啡', act: 'coffee', period: ['dawn', 'day'] },
  { id: 'icecream', line: '吃冰淇淋！', act: 'icecream', weather: SUNNY },
  { id: 'nap', line: '小睡五分鐘…', act: 'nap' },
  { id: 'nap-cat', line: '跟貓咪一起打盹', act: 'nap', buddy: 'cat' },
  { id: 'wave', line: '嗨～你好呀', act: 'wave', weight: 2 },
  { id: 'wave-snail', line: '蝸牛慢慢路過', act: 'wave', buddy: 'snail' },
  { id: 'wave-butterfly', line: '蝴蝶飛過來了', act: 'wave', buddy: 'butterfly' },
  { id: 'sweep', line: '打掃一下', act: 'sweep' },
  { id: 'water', line: '幫小草澆水', act: 'water' },
  { id: 'pigeon-letter', line: '有你的信！', act: 'wave', buddy: 'pigeon' },
  { id: 'friend-visit', line: '小藍來找我玩', act: 'wave', buddy: 'friend' },
  { id: 'think-dinner', line: '晚餐要吃什麼呢', act: 'think', period: ['dusk'] },
  { id: 'phone-mom', line: '打電話給朋友', act: 'call' },
  { id: 'think-idea', line: '我有一個點子！', act: 'think' },

  // ---- 天氣、時段、地方（16）----
  { id: 'stargaze', line: '看星星', act: 'stargaze', period: ['night'], weight: 3 },
  { id: 'stargaze-owl', line: '貓頭鷹也睡不著', act: 'stargaze', buddy: 'owl', period: ['night'], weight: 2 },
  { id: 'owl-night', line: '晚安，貓頭鷹', act: 'wave', buddy: 'owl', period: ['night'] },
  { id: 'sunrise', line: '看日出', act: 'stretch', period: ['dawn'], weight: 2 },
  { id: 'sunset', line: '夕陽好漂亮', act: 'photo', period: ['dusk'], weight: 2 },
  { id: 'puddle', line: '踩水坑！', act: 'puddle', weather: WET, weight: 3 },
  { id: 'frog-rain', line: '下雨了，青蛙出來了', act: 'wave', buddy: 'frog', weather: WET, weight: 3 },
  { id: 'snail-rain', line: '雨天蝸牛散步', act: 'wave', buddy: 'snail', weather: WET, weight: 2 },
  { id: 'snowman', line: '堆雪人！', act: 'snowman', weather: ['snow'], weight: 4 },
  { id: 'snowman-ground', line: '雪人完成了', act: 'snowman', ground: ['snow'], weight: 3 },
  { id: 'sand', line: '堆沙堡', act: 'sand', ground: ['sand'], weight: 4 },
  { id: 'crab', line: '螃蟹橫著走', act: 'wave', buddy: 'crab', ground: ['sand'], weight: 3 },
  { id: 'pray', line: '拜拜，保佑大家平安', act: 'pray', ground: ['temple'], weight: 4 },
  { id: 'temple-pigeon', line: '廟口的鴿子', act: 'wave', buddy: 'pigeon', ground: ['temple', 'plaza'], weight: 2 },
  { id: 'river-run', line: '河濱慢跑', act: 'run', ground: ['river'], weight: 3 },
  { id: 'hill-kite', line: '山上風好大', act: 'kite', ground: ['hill'], weight: 3 },
]

/** 工具 → Claude 在做什麼 */
export function workOf(tool: string): Work {
  if (/^(Read|Grep|Glob|LSP|NotebookRead)$/.test(tool)) return 'read'
  if (/^(WebSearch|WebFetch)$/.test(tool) || /chrome|browser|fetch|search/i.test(tool)) return 'search'
  if (/^(TodoWrite|TaskCreate|TaskUpdate|TaskList)$/.test(tool)) return 'todo'
  if (/^(Agent|Task|SendMessage|Workflow)$/.test(tool)) return 'agent'
  return 'type'
}

/** 這個事件現在可不可以發生 */
export function fits(e: EventDef, c: EventCtx): boolean {
  if ((e.work ?? ['idle']).indexOf(c.work) < 0) return false
  if (e.period !== undefined && e.period.indexOf(c.period) < 0) return false
  if (e.weather !== undefined && (c.weather === undefined || e.weather.indexOf(c.weather) < 0)) return false
  if (e.ground !== undefined && e.ground.indexOf(c.ground) < 0) return false
  if (e.area !== undefined && e.area !== c.area) return false
  return true
}

/** 挑一個（r 是 0–1 的亂數；跟上一個不一樣）：條件越特別的越容易被挑中 */
export function pickEvent(c: EventCtx, r: number, avoid?: string): EventDef | undefined {
  const pool = EVENTS.filter(e => fits(e, c) && e.id !== avoid)
  if (pool.length === 0) return undefined
  const wt = (e: EventDef) => (e.weight ?? 1) * (e.period || e.weather || e.ground || e.area ? 2 : 1)
  const total = pool.reduce((n, e) => n + wt(e), 0)
  let x = r * total
  for (const e of pool) {
    x -= wt(e)
    if (x < 0) return e
  }
  return pool[pool.length - 1]
}

/** 「跳舞」「伏地挺身」「打羽球」→ 哪個事件（點名表演用；找不到回 undefined） */
const ASK: [RegExp, Act][] = [
  [/跳舞|舞|挑五|dance/i, 'dance'], [/伏地|挺身|push/i, 'pushup'], [/開合/, 'jumpjack'], [/跳繩/, 'rope'],
  [/羽球|羽毛球|badminton/i, 'badminton'], [/籃球|運球/, 'dribble'], [/足球|踢球|射門/, 'kick'], [/跑/, 'run'],
  [/伸展|懶腰/, 'stretch'], [/瑜伽|瑜珈/, 'yoga'], [/啞鈴|舉重/, 'lift'], [/呼拉/, 'hoop'], [/滑板/, 'skate'],
  [/靜坐|冥想/, 'meditate'], [/電動|遊戲|game/i, 'game'], [/掌機|switch/i, 'handheld'], [/吉他|唱歌|彈|音樂/, 'music'],
  [/畫/, 'paint'], [/拍照|照相/, 'photo'], [/氣球/, 'balloon'], [/風箏/, 'kite'], [/轉圈/, 'spin'], [/加油|歡呼/, 'cheer'],
  [/便當|吃飯|吃/, 'eat'], [/珍奶|奶茶|喝/, 'drink'], [/咖啡/, 'coffee'], [/冰淇淋/, 'icecream'], [/睡|午覺/, 'nap'],
  [/揮手|打招呼|嗨/, 'wave'], [/掃/, 'sweep'], [/澆/, 'water'], [/星星|望遠鏡/, 'stargaze'], [/拜拜/, 'pray'],
  [/雪人/, 'snowman'], [/沙堡/, 'sand'], [/水坑/, 'puddle'], [/打字|寫程式/, 'type'], [/報告|看書|讀/, 'read'],
  [/放大鏡|找/, 'search'], [/待辦|清單/, 'todo'], [/電話/, 'call'], [/想/, 'think'],
]
const FRIEND: [RegExp, Buddy][] = [[/貓/, 'cat'], [/狗/, 'dog'], [/鳥/, 'bird'], [/小藍|朋友/, 'friend'], [/蝸牛/, 'snail'], [/蝴蝶/, 'butterfly'], [/鴿/, 'pigeon'], [/青蛙/, 'frog'], [/螃蟹/, 'crab'], [/貓頭鷹/, 'owl']]

export function eventByAsk(q: string): EventDef | undefined {
  const byId = EVENTS.find(e => e.id === q.trim())
  if (byId !== undefined) return byId
  const act = ASK.find(([re]) => re.test(q))?.[1]
  const buddy = FRIEND.find(([re]) => re.test(q))?.[1]
  const pool = EVENTS.filter(e => (act === undefined || e.act === act) && (buddy === undefined || e.buddy === buddy))
  if (act === undefined && buddy === undefined) return undefined
  // 沒指定朋友就挑自己一個人做的那個
  return (buddy === undefined ? pool.find(e => e.buddy === undefined) : undefined) ?? pool[0] ?? EVENTS.find(e => e.act === act)
}
