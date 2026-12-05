// 小怪獸偶爾去旅行的 30 個世界城市：每個城市 1–3 個認得出來的地標（ASCII 像素畫）。
// 字元說明見 places.ts；地標放兩側，中間留給小怪獸。
import type { Place } from './places'

/** 每列補到一樣寬（右邊補透明） */
const art = (...rows: string[]): string[] => {
  const w = Math.max(...rows.map(r => r.length))
  return rows.map(r => r.padEnd(w, '.'))
}

// 位置對齊：以約 58 欄寬、地面高 53 像素的面板估算放大倍數，地標貼左右兩邊（小怪獸站中間 0.17–0.76）
const PW = 58
const GY = 53
const kOf = (a: string[], h: number) => Math.max(1, Math.round((h * GY) / a.length))
/** 貼右邊 */
const R = (a: string[], h: number, glow = false) => ({ art: a, h, x: Math.min(0.9, 0.99 - (a[0]!.length * kOf(a, h)) / (2 * PW)), ...(glow ? { glow } : {}) })
/** 貼左邊 */
const Lf = (a: string[], h: number, glow = false) => ({ art: a, h, x: Math.max(0.1, 0.01 + (a[0]!.length * kOf(a, h)) / (2 * PW)), ...(glow ? { glow } : {}) })

const PALM = art(
  '.TT.TT.',
  'TTTTTTT',
  'T..N..T',
  '...N...',
  '...N...',
  '...N...',
  '...N...',
  '...N...',
  '..NNN..',
)

/** 一個城市（少打幾個欄位） */
const city = (id: string, name: string, flag: string, lat: number, lon: number, rest: Omit<Place, 'id' | 'name' | 'area' | 'flag' | 'lat' | 'lon'>): Place => ({ id, name, area: 'world', flag, lat, lon, ...rest })

export const WORLD_PLACES: Place[] = [
  city('tokyo', '東京', '🇯🇵', 35.6762, 139.6503, {
    ground: 'street', skyline: 3, hills: false,
    marks: [
      // 東京鐵塔：紅白相間
      R(art(
        '....R....',
        '....R....',
        '....W....',
        '...RRR...',
        '...R.R...',
        '...RRR...',
        '..WWWWW..',
        '...R.R...',
        '...RWR...',
        '..R...R..',
        '..RRRRR..',
        '.WWWWWWW.',
        '.R.....R.',
        '.R..R..R.',
        'R..R.R..R',
        'R.R...R.R',
        'RRRRRRRRR',
      ), 0.64, true),
    ],
  }),
  city('seoul', '首爾', '🇰🇷', 37.5665, 126.978, {
    ground: 'plaza', skyline: 2, hills: true,
    marks: [
      // 南山首爾塔（山上）
      R(art(
        '.....A.....',
        '.....A.....',
        '....AWA....',
        '....WWW....',
        '....AWA....',
        '.....A.....',
        '.....A.....',
        '.....A.....',
        '....AAA....',
        '...GGGGG...',
        '.GGGGGGGGG.',
        'GGGGGGGGGGG',
      ), 0.6, true),
      // 景福宮屋頂（小小的在左邊）
      Lf(art(
        '..KKKKKK..',
        '.KKKKKKKK.',
        'KK......KK',
        '..RGRRGR..',
        '..R.RR.R..',
        'SSSSSSSSSS',
      ), 0.12),
    ],
    tree: false,
  }),
  city('bangkok', '曼谷', '🇹🇭', 13.7563, 100.5018, {
    ground: 'plaza', skyline: 1, hills: false, palm: true, water: true,
    marks: [
      // 鄭王廟／大皇宮的金色尖塔
      R(art(
        '......Y......',
        '......Y......',
        '.....YYY.....',
        '.....OYO.....',
        '....YYYYY....',
        '....OYOYO....',
        '...YYYYYYY...',
        '...OYYOYYO...',
        '..YYYYYYYYY..',
        '..OYOYOYOYO..',
        '.YYYYYYYYYYY.',
        'SSSSSSSSSSSSS',
      ), 0.6, true),
    ],
  }),
  city('singapore', '新加坡', '🇸🇬', 1.3521, 103.8198, {
    ground: 'plaza', skyline: 2, hills: false, tree: false, water: true,
    marks: [
      // 魚尾獅
      Lf(art(
        '..WWW..',
        '.WWKWW.',
        'WWWWWW.',
        'WWWWW..',
        '.WWWW..',
        '..WWW..',
        '.WWWWW.',
        '.WWWWW.',
        'SSSSSSS',
        'SSSSSSS',
      ), 0.32),
      // 濱海灣金沙：三棟樓頂著一艘船
      R(art(
        'AAAAAAAAAAAAA',
        '.AAAAAAAAAAA.',
        '.MMM.MMM.MMM.',
        '.MLM.MLM.MLM.',
        '.MMM.MMM.MMM.',
        '.MLM.MLM.MLM.',
        '.MMM.MMM.MMM.',
        '.MLM.MLM.MLM.',
        '.MMM.MMM.MMM.',
        '.MLM.MLM.MLM.',
        '.MMM.MMM.MMM.',
        '.MLM.MLM.MLM.',
        '.MMM.MMM.MMM.',
      ), 0.55, true),
    ],
  }),
  city('hongkong', '香港', '🇭🇰', 22.3193, 114.1694, {
    ground: 'street', skyline: 3, hills: true, tree: false, water: true,
    marks: [
      // 中銀大廈：三角形玻璃
      Lf(art(
        '...A...',
        '...A...',
        '..ACA..',
        '..CAC..',
        '.ACACA.',
        '.CACAC.',
        'ACACACA',
        'CACACAC',
        'ACACACA',
        'CACACAC',
        'ACACACA',
      ), 0.6, true),
      // 國際金融中心
      R(art(
        '..M..',
        '.MMM.',
        '.MLM.',
        'MMLMM',
        'MLMLM',
        'MMLMM',
        'MLMLM',
        'MMLMM',
        'MLMLM',
        'MMLMM',
        'MLMLM',
        'MMLMM',
        'MLMLM',
      ), 0.68),
    ],
  }),
  city('osaka', '大阪', '🇯🇵', 34.6937, 135.5023, {
    ground: 'park', skyline: 2, hills: false,
    marks: [
      // 大阪城：白牆、綠屋頂、金飾
      R(art(
        '.....Y.....',
        '....GGG....',
        '...GGGGG...',
        '....WLW....',
        '..GGGGGGG..',
        '...WLWLW...',
        '.GGGGGGGGG.',
        '..WLWLWLW..',
        'GGGGGGGGGGG',
        '.WWLWWWLWW.',
        'SSSSSSSSSSS',
        'SSSSSSSSSSS',
      ), 0.56),
    ],
  }),
  city('london', '倫敦', '🇬🇧', 51.5072, -0.1276, {
    ground: 'street', skyline: 2, hills: false, tree: false, water: true,
    marks: [
      // 倫敦眼
      Lf(art(
        '....AAAAA....',
        '..AA..A..AA..',
        '.A....A....A.',
        '.A....A....A.',
        'A.....A.....A',
        'A.....A.....A',
        'AAAAAAAAAAAAA',
        'A.....A.....A',
        'A.....A.....A',
        '.A....A....A.',
        '.A....A....A.',
        '..AA..A..AA..',
        '....AAAAA....',
        '....A...A....',
        '...A.....A...',
      ), 0.56, true),
      // 大笨鐘
      R(art(
        '...A...',
        '...A...',
        '..SSS..',
        '..SSS..',
        '.SSSSS.',
        '.SWWWS.',
        '.SWKWS.',
        '.SWWWS.',
        '.SSSSS.',
        '.SLSLS.',
        '.SSSSS.',
        '.SLSLS.',
        '.SSSSS.',
        '.SLSLS.',
        '.SSSSS.',
        '.SLSLS.',
        'SSSSSSS',
      ), 0.66, true),
    ],
  }),
  city('paris', '巴黎', '🇫🇷', 48.8566, 2.3522, {
    ground: 'plaza', skyline: 1, hills: false,
    marks: [
      // 艾菲爾鐵塔（晚上會閃）
      R(art(
        '......N......',
        '......N......',
        '......N......',
        '.....NYN.....',
        '.....N.N.....',
        '.....NNN.....',
        '.....N.N.....',
        '....NNYNN....',
        '....N...N....',
        '....N...N....',
        '...NNNNNNN...',
        '...N.....N...',
        '...N.....N...',
        '..NN..Y..NN..',
        '..N.......N..',
        '.NNNNNNNNNNN.',
        '.N...NNN...N.',
        'NN..N...N..NN',
        'N...N...N...N',
        'N...........N',
      ), 0.72, true),
    ],
  }),
  city('berlin', '柏林', '🇩🇪', 52.52, 13.405, {
    ground: 'plaza', skyline: 2, hills: false, tree: false,
    marks: [
      // 布蘭登堡門
      Lf(art(
        '.....SSS.....',
        '.....NNN.....',
        'SSSSSSSSSSSSS',
        'SSSSSSSSSSSSS',
        '.S.S.S.S.S.S.',
        '.S.S.S.S.S.S.',
        '.S.S.S.S.S.S.',
        '.S.S.S.S.S.S.',
        'SSSSSSSSSSSSS',
      ), 0.2),
      // 電視塔
      R(art(
        '..R..',
        '..A..',
        '..A..',
        '..A..',
        '.AAA.',
        'AAAAA',
        'ALALA',
        'AAAAA',
        '.AAA.',
        '..A..',
        '..A..',
        '..A..',
        '..A..',
        '..A..',
        '..A..',
        '..A..',
        '.AAA.',
      ), 0.68, true),
    ],
  }),
  city('newyork', '紐約', '🇺🇸', 40.7128, -74.006, {
    ground: 'street', skyline: 3, hills: false, tree: false, water: true,
    marks: [
      // 自由女神
      Lf(art(
        '.Y......',
        '.Y......',
        '.G......',
        '.G.GGG..',
        '.GGGGGG.',
        '..GGGG..',
        '..GGGG..',
        '..GGGG..',
        '..GGGG..',
        '.GGGGGG.',
        '.GGGGGG.',
        '.SSSSSS.',
        '.SSSSSS.',
        'SSSSSSSS',
        'SSSSSSSS',
      ), 0.58, true),
      // 帝國大廈
      R(art(
        '...A...',
        '...A...',
        '..MMM..',
        '..MLM..',
        '.MMMMM.',
        '.MLMLM.',
        '.MMMMM.',
        '.MLMLM.',
        'MMMMMMM',
        'MLMLMLM',
        'MMMMMMM',
        'MLMLMLM',
        'MMMMMMM',
        'MLMLMLM',
        'MMMMMMM',
      ), 0.68),
    ],
  }),
  city('sanfrancisco', '舊金山', '🇺🇸', 37.7749, -122.4194, {
    ground: 'grass', skyline: 1, hills: true, tree: false, water: true,
    marks: [
      // 金門大橋：兩座高塔從小怪獸兩邊露出來
      { art: art(
        '...R..................R...',
        '..RRR................RRR..',
        '..R.R................R.R..',
        '..RRR................RRR..',
        '..R.RR..............RR.R..',
        '..R.R.R............R.R.R..',
        '..RRR..R..........R..RRR..',
        '..R.R...RR......RR...R.R..',
        '..R.R.....RRRRRR.....R.R..',
        'RRRRRRRRRRRRRRRRRRRRRRRRRR',
        '..R.R................R.R..',
        '..R.R................R.R..',
        '..R.R................R.R..',
        '..RRR................RRR..',
      ), x: 0.5, h: 0.6, glow: true },
    ],
  }),
  city('sydney', '雪梨', '🇦🇺', -33.8688, 151.2093, {
    ground: 'plaza', skyline: 2, hills: false, tree: false, water: true,
    marks: [
      // 港灣大橋（小）
      Lf(art(
        '......AAAAA......',
        '....AA.....AA....',
        '..AA..A.A.A..AA..',
        '.A...A.A.A.A...A.',
        'AAAAAAAAAAAAAAAAA',
        'A...............A',
        'A...............A',
      ), 0.13),
      // 雪梨歌劇院：白色帆，最高的在右邊
      R(art(
        '...........W..',
        '......W....WW.',
        '......WW...WWW',
        '.W....WWW..WWW',
        '.WW..WWWW.WWWW',
        'WWWW.WWWWWWWWW',
        'WWWWWWWWWWWWWW',
        'SSSSSSSSSSSSSS',
      ), 0.48, true),
    ],
  }),
  city('reykjavik', '雷克雅維克', '🇮🇸', 64.1466, -21.9426, {
    ground: 'street', skyline: 0, hills: true, tree: false,
    marks: [
      // 彩色小屋
      Lf(art(
        '.R...Y...B..',
        'RRR.YYY.BBB.',
        'RWR.YWY.BWB.',
        'RRR.YYY.BBB.',
      ), 0.08),
      // 哈爾格林姆教堂：階梯狀的白色教堂
      R(art(
        '......W......',
        '......W......',
        '.....WWW.....',
        '.....WWW.....',
        '.....WLW.....',
        '....WWWWW....',
        '....WWWWW....',
        '...WWWLWWW...',
        '...WWWWWWW...',
        '..WWWWWWWWW..',
        '..WWWWLWWWW..',
        '.WWWWWWWWWWW.',
        '.WWWWWWWWWWW.',
        'WWWWWWLLWWWWW',
        'WWWWWWLLWWWWW',
      ), 0.6),
    ],
  }),
  city('capetown', '開普敦', '🇿🇦', -33.9249, 18.4241, {
    ground: 'sand', skyline: 1, hills: false, tree: false, water: true,
    marks: [
      // 桌山：平平的山頂，像一張桌子橫在後面
      { art: art(
        '.....AAAAAAAAAAAAAAAAAA.....',
        '....AAAAAAAAAAAAAAAAAAAA....',
        '...ADAAAADAAAAADAAAADAAAA...',
        '...ADAAAADAAAAADAAAADAAAA...',
        '..AADAAAADAAAAADAAAADAAAAA..',
        '..AAAAAAAAAAAAAAAAAAAAAAAA..',
        '.AAAAAAAAAAAAAAAAAAAAAAAAAA.',
        '.GAAAAAAAAAAAAAAAAAAAAAAAAG.',
        'GGGGAAAAAAAAAAAAAAAAAAAAGGGG',
        'GGGGGGGGGGGGGGGGGGGGGGGGGGGG',
        'GGGGGGGGGGGGGGGGGGGGGGGGGGGG',
        'GGGGGGGGGGGGGGGGGGGGGGGGGGGG',
        'GGGGGGGGGGGGGGGGGGGGGGGGGGGG',
        'GGGGGGGGGGGGGGGGGGGGGGGGGGGG',
      ), x: 0.5, h: 0.55 },
      // 燈塔
      R(art('.Y.', 'RRR', 'WWW', 'RRR', 'WWW', 'RRR', 'WWW', 'SSS'), 0.35, true),
    ],
  }),
  city('rio', '里約', '🇧🇷', -22.9068, -43.1729, {
    ground: 'sand', skyline: 1, hills: false, tree: false, water: true,
    marks: [
      // 糖麵包山
      Lf(art(
        '..GGG..',
        '.GGGGG.',
        '.GGGGG.',
        'GGGGGGG',
        'GGGGGGG',
        'GGGGGGG',
        'GGGGGGG',
        'GGGGGGG',
        'GGGGGGG',
        'GGGGGGG',
      ), 0.42),
      // 基督像站在山上
      R(art(
        '......W......',
        '.....WWW.....',
        'WWWWWWWWWWWWW',
        '.....WWW.....',
        '.....WWW.....',
        '.....WWW.....',
        '....WWWWW....',
        '....GGGGG....',
        '...GGGGGGG...',
        '..GGGGGGGGG..',
        '.GGGGGGGGGGG.',
        'GGGGGGGGGGGGG',
      ), 0.6, true),
    ],
  }),
  city('dubai', '杜拜', '🇦🇪', 25.2048, 55.2708, {
    ground: 'sand', skyline: 2, hills: false, tree: false,
    marks: [
      // 帆船飯店
      Lf(art(
        'A.......',
        'AW......',
        'AWW.....',
        'AWWW....',
        'AWWWW...',
        'AWWWWW..',
        'AWWWWWW.',
        'AWWWWWWW',
        'AAAAAAAA',
      ), 0.34, true),
      // 哈里發塔
      R(art(
        '...A...',
        '...A...',
        '...A...',
        '...A...',
        '..AAA..',
        '..ALA..',
        '..AAA..',
        '.AAAAA.',
        '.AALAA.',
        '.AAAAA.',
        '.AALAA.',
        'AAAAAAA',
        'AALALAA',
        'AAAAAAA',
        'AALALAA',
        'AAAAAAA',
      ), 0.74),
    ],
  }),
  city('helsinki', '赫爾辛基', '🇫🇮', 60.1699, 24.9384, {
    ground: 'plaza', skyline: 1, hills: false, water: true,
    marks: [
      // 赫爾辛基大教堂：白牆綠圓頂
      R(art(
        '......G......',
        '.....GGG.....',
        '.....WWW.....',
        '.G..WWWWW..G.',
        'GGG.WWWWW.GGG',
        'WWW.WWWWW.WWW',
        'WWWWWWWWWWWWW',
        'WWLWWWLWWWLWW',
        'WWLWWWLWWWLWW',
        'WWWWWWWWWWWWW',
        'SSSSSSSSSSSSS',
        'SSSSSSSSSSSSS',
      ), 0.64),
    ],
  }),
  city('vancouver', '溫哥華', '🇨🇦', 49.2827, -123.1207, {
    ground: 'grass', skyline: 2, hills: true, tree: false, water: true,
    marks: [
      // 加拿大廣場的白帆
      Lf(art(
        '..W...W...W..',
        '.WW..WW..WW..',
        'WWW.WWW.WWW..',
        'WWWWWWWWWWWWW',
        'AAAAAAAAAAAAA',
      ), 0.1, true),
      // 海港中心塔
      R(art('..A..', '.AAA.', 'CCCCC', '.AAA.', '..A..', '..A..', '..A..', '..A..', '..A..', '..A..', '.MMM.', 'MMLMM', 'MMMMM'), 0.6, true),
    ],
  }),
  city('kyoto', '京都', '🇯🇵', 35.0116, 135.7681, {
    ground: 'temple', skyline: 0, hills: true, tree: false,
    marks: [
      // 鳥居
      Lf(art(
        'KKKKKKKKK',
        '.RRRRRRR.',
        '..R...R..',
        '.RRRRRRR.',
        '..R...R..',
        '..R...R..',
        '..R...R..',
        '..R...R..',
        '..R...R..',
        '..K...K..',
      ), 0.36, true),
      // 五重塔
      R(art(
        '....Y....',
        '....Y....',
        '..KKKKK..',
        '...NNN...',
        '.KKKKKKK.',
        '...NNN...',
        '..KKKKK..',
        '...NNN...',
        '.KKKKKKK.',
        '...NNN...',
        'KKKKKKKKK',
        '..NNNNN..',
        '..NNNNN..',
      ), 0.6),
    ],
  }),
  city('shanghai', '上海', '🇨🇳', 31.2304, 121.4737, {
    ground: 'street', skyline: 3, hills: false, tree: false, water: true,
    marks: [
      // 東方明珠：粉紅色圓球
      Lf(art(
        '...A...',
        '...A...',
        '...A...',
        '..PPP..',
        '.PPPPP.',
        '..PPP..',
        '..A.A..',
        '..A.A..',
        '..A.A..',
        '..A.A..',
        '.PPPPP.',
        'PPPPPPP',
        'PPPPPPP',
        '.PPPPP.',
        '.A.A.A.',
        'A..A..A',
        'A..A..A',
      ), 0.66, true),
      // 上海中心：扭轉的玻璃塔
      R(art('..AC', '.ACC', '.ACC', 'ACCC', 'ACCC', 'ACCC', 'ACCC', 'ACCC', 'ACCC', 'ACCC', 'ACCC', 'ACCC'), 0.7),
    ],
  }),
  city('rome', '羅馬', '🇮🇹', 41.9028, 12.4964, {
    ground: 'plaza', skyline: 1, hills: false, tree: false,
    marks: [
      // 絲柏樹
      Lf(art('.T.', 'TTT', 'TTT', 'TTT', 'TTT', 'TTT', 'TTT', '.N.'), 0.32),
      // 羅馬競技場：一層一層的拱門，右邊缺一角
      R(art(
        '..SSSSSSSSSS....',
        '.SSSSSSSSSSSSS..',
        'SSNSNSNSNSNSNSS.',
        'SSSSSSSSSSSSSSSS',
        'SNSNSNSNSNSNSNSS',
        'SNSNSNSNSNSNSNSS',
        'SSSSSSSSSSSSSSSS',
        'SNSNSNSNSNSNSNSS',
        'SNSNSNSNSNSNSNSS',
        'SSSSSSSSSSSSSSSS',
        'SNSNSNSNSNSNSNSS',
        'SNSNSNSNSNSNSNSS',
        'SSSSSSSSSSSSSSSS',
      ), 0.5),
    ],
  }),
  city('barcelona', '巴塞隆納', '🇪🇸', 41.3874, 2.1686, {
    ground: 'plaza', skyline: 1, hills: false, palm: true,
    marks: [
      // 聖家堂：一根根尖塔
      R(art(
        '..Y.....Y.....Y..',
        '..S.....S.....S..',
        '.SSS....S....SSS.',
        '.SLS...SSS...SLS.',
        '.SSS...SLS...SSS.',
        '.SLS..SSSSS..SLS.',
        '.SSS..SLSLS..SSS.',
        '.SLS.SSSSSSS.SLS.',
        'SSSSSSSSSSSSSSSSS',
        'SLSSLSSLSSLSSLSSL',
        'SSSSSSSSSSSSSSSSS',
        'SSLSSSSLSSSSSLSSS',
        'SSSSSSSSSSSSSSSSS',
      ), 0.6),
    ],
  }),
  city('amsterdam', '阿姆斯特丹', '🇳🇱', 52.3676, 4.9041, {
    ground: 'grass', skyline: 0, hills: false, tree: false, water: true,
    marks: [
      // 風車
      Lf(art(
        'W.......W',
        '.W.....W.',
        '..W...W..',
        '...WNW...',
        '....N....',
        '...WNW...',
        '..WNNNW..',
        '.W.NNN.W.',
        'W..NLN..W',
        '...NNN...',
        '..NNNNN..',
        '..NNLNN..',
      ), 0.5),
      // 運河邊的彩色窄屋
      R(art(
        '..E...O...B..',
        '.EEE.OOO.BBB.',
        'EEEEEOOOOBBBB',
        'EWEWEOWOOBWBB',
        'EEEEEOOOOBBBB',
        'EWEWEOWOOBWBB',
        'EEEEEOOOOBBBB',
        'EWEWEOWOOBWBB',
        'EEEEEOOOOBBBB',
      ), 0.4),
    ],
  }),
  city('istanbul', '伊斯坦堡', '🇹🇷', 41.0082, 28.9784, {
    ground: 'plaza', skyline: 1, hills: false, water: true,
    marks: [
      // 藍色清真寺：大圓頂＋兩根宣禮塔
      R(art(
        'Y...........Y',
        'A.....Y.....A',
        'A....AAA....A',
        'A...AAAAA...A',
        'A..AAAAAAA..A',
        'A.AAAAAAAAA.A',
        'A.AAAAAAAAA.A',
        'AAAAAAAAAAAAA',
        'AA.AAAAAAA.AA',
        'AAAAAAAAAAAAA',
        'ALAALAALAALAA',
        'AAAAAAAAAAAAA',
      ), 0.62, true),
    ],
  }),
  city('cairo', '開羅', '🇪🇬', 30.0444, 31.2357, {
    ground: 'sand', skyline: 0, hills: false, palm: true,
    marks: [
      // 金字塔
      R(art(
        '........S........',
        '.......SSS.......',
        '......SSSSS......',
        '.....SSSSSSS.....',
        '....SSSSSSSSS....',
        '...SSSSSSSSSSS...',
        '..SSSSSSSSSSSSS..',
        '.SSSSSSSSSSSSSSS.',
        'SSSSSSSSSSSSSSSSS',
      ), 0.55),
      Lf(art('...S...', '..SSS..', '.SSSSS.', 'SSSSSSS'), 0.12),
    ],
  }),
  city('moscow', '莫斯科', '🇷🇺', 55.7558, 37.6173, {
    ground: 'plaza', skyline: 1, hills: false, tree: false,
    marks: [
      // 聖瓦西里大教堂：彩色洋蔥頂，中間最高
      R(art(
        '......Y......',
        '.....GGG.....',
        '....GYGYG....',
        '.....GGG.....',
        '.Y....E....Y.',
        'RRR...E...BBB',
        'RWR..EEE..BWB',
        'RRR..ELE..BBB',
        '.E..EEEEE..E.',
        '.E..EELEE..E.',
        'EEEEEEEEEEEEE',
        'EELEELEELEELE',
        'EEEEEEEEEEEEE',
      ), 0.56, true),
    ],
  }),
  city('losangeles', '洛杉磯', '🇺🇸', 34.0522, -118.2437, {
    ground: 'street', skyline: 2, hills: false, tree: false,
    marks: [
      // 山坡上的 HOLLYWOOD 白字（白／銀交錯分開每個字母）：寫在山頂，從小怪獸頭上露出來
      { art: art(
        'W.WAAAW.A.W.WA...AWWWAAAWW.',
        'WWWA.AW.A..W.A.A.AW.WA.AW.W',
        'W.WAAAWWAA.W..A.A.WWWAAAWW.',
        'GGGGGGGGGGGGGGGGGGGGGGGGGGG',
        'GGGGGGGGGGGGGGGGGGGGGGGGGGG',
        'GGGGGGGGGGGGGGGGGGGGGGGGGGG',
        'GGGGGGGGGGGGGGGGGGGGGGGGGGG',
        'GGGGGGGGGGGGGGGGGGGGGGGGGGG',
        'GGGGGGGGGGGGGGGGGGGGGGGGGGG',
        'GGGGGGGGGGGGGGGGGGGGGGGGGGG',
        'GGGGGGGGGGGGGGGGGGGGGGGGGGG',
        'GGGGGGGGGGGGGGGGGGGGGGGGGGG',
        'GGGGGGGGGGGGGGGGGGGGGGGGGGG',
        'GGGGGGGGGGGGGGGGGGGGGGGGGGG',
        'GGGGGGGGGGGGGGGGGGGGGGGGGGG',
        'GGGGGGGGGGGGGGGGGGGGGGGGGGG',
      ), x: 0.5, h: 0.62 },
      Lf(PALM, 0.4),
      R(PALM, 0.46),
    ],
  }),
  city('toronto', '多倫多', '🇨🇦', 43.6532, -79.3832, {
    ground: 'street', skyline: 3, hills: false, tree: false, water: true,
    marks: [
      // CN 塔
      R(art(
        '..R..',
        '..A..',
        '..A..',
        '..A..',
        '..A..',
        '..A..',
        '.AAA.',
        'AAAAA',
        'ACCCA',
        'AAAAA',
        '.AAA.',
        '..A..',
        '..A..',
        '..A..',
        '..A..',
        '..A..',
        '..A..',
        '.AAA.',
        'AAAAA',
      ), 0.74, true),
    ],
  }),
  city('prague', '布拉格', '🇨🇿', 50.0755, 14.4378, {
    ground: 'plaza', skyline: 0, hills: true, tree: false, water: true,
    marks: [
      // 紅屋頂
      Lf(art(
        '..EE....EE..',
        '.EEEE..EEEE.',
        'EEEEEEEEEEEE',
        'SLSSLSSLSSLS',
        'SSSSSSSSSSSS',
      ), 0.1),
      // 提恩教堂：兩根哥德尖塔
      R(art(
        '.Y.......Y.',
        '.K.......K.',
        'KKK.....KKK',
        'KKK.....KKK',
        'KKKK...KKKK',
        'KYKK...KKYK',
        'KKKKKKKKKKK',
        'KKKKKKKKKKK',
        '.SSSSSSSSS.',
        '.SLSSLSSLS.',
        '.SSSSSSSSS.',
        '.SLSSLSSLS.',
        '.SSSSSSSSS.',
      ), 0.56, true),
    ],
  }),
  city('venice', '威尼斯', '🇮🇹', 45.4408, 12.3155, {
    ground: 'plaza', skyline: 0, hills: false, tree: false, water: true,
    marks: [
      // 聖馬可鐘樓（紅磚）
      Lf(art(
        '..Y..',
        '.AAA.',
        'AAAAA',
        '.EEE.',
        '.ELE.',
        '.EEE.',
        '.EEE.',
        '.EEE.',
        '.EEE.',
        '.EEE.',
        '.EEE.',
        '.EEE.',
        '.EEE.',
        'EEEEE',
      ), 0.62),
      // 聖馬可教堂的圓頂
      R(art(
        '..Y.....Y..',
        '.AAA...AAA.',
        'AAAAA.AAAAA',
        'AAAAAYAAAAA',
        'SSSSSSSSSSS',
        'SKSKSKSKSKS',
        'SSSSSSSSSSS',
        'SKSKSKSKSKS',
        'SSSSSSSSSSS',
      ), 0.4),
    ],
  }),
]
