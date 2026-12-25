import {BoardThemeDef, BoosterDef, CandyColor, DailyPrize, LevelDef} from '../types/candy';

export const APP_NAME = 'Candy World Saga 3D Premium Max';
export const APP_SHORT_NAME = 'Candy Saga';
export const APP_ICON_URL = '/src/assets/images/candy_app_icon_1798213614666.jpg';

export const BOARD_SIZE = 8;

export const CANDY_COLORS: CandyColor[] = [
  'ruby',
  'amber',
  'emerald',
  'sapphire',
  'amethyst',
  'coral',
];

export const CANDY_META: Record<
  CandyColor,
  {label: string; hex: string; emissive: string; uiBg: string; shapeLabel: string}
> = {
  ruby: {
    label: 'Stroberi Rubi',
    hex: '#d10a3b',
    emissive: '#38020f',
    uiBg: '#d10a3b',
    shapeLabel: 'Hati',
  },
  amber: {
    label: 'Lemon Emas',
    hex: '#ea9800',
    emissive: '#3d2400',
    uiBg: '#ea9800',
    shapeLabel: 'Belah Ketupat',
  },
  emerald: {
    label: 'Mint Zamrud',
    hex: '#059669',
    emissive: '#022c1d',
    uiBg: '#059669',
    shapeLabel: 'Bintang',
  },
  sapphire: {
    label: 'Bluberi Safir',
    hex: '#1456d9',
    emissive: '#041842',
    uiBg: '#1456d9',
    shapeLabel: 'Bantal',
  },
  amethyst: {
    label: 'Anggur Kecubung',
    hex: '#7e22ce',
    emissive: '#22063d',
    uiBg: '#7e22ce',
    shapeLabel: 'Bonbon',
  },
  coral: {
    label: 'Persik Koral',
    hex: '#ea520c',
    emissive: '#3d1302',
    uiBg: '#ea520c',
    shapeLabel: 'Bunga',
  },
};

export const BOOSTER_DEFS: BoosterDef[] = [
  {
    id: 'hammer',
    name: 'Palu Lolipop',
    shortDesc: 'Hancurkan 1 permen atau krim tanpa pakai langkah',
    price: 120,
    accent: '#f43f5e',
  },
  {
    id: 'shuffle',
    name: 'Aduk Papan',
    shortDesc: 'Acak ulang seluruh posisi permen di papan',
    price: 90,
    accent: '#38bdf8',
  },
  {
    id: 'free-swap',
    name: 'Tukar Bebas',
    shortDesc: 'Tukar 2 permen bersebelahan tanpa harus cocok',
    price: 150,
    accent: '#fbbf24',
  },
  {
    id: 'spawn-bomb',
    name: 'Bom Pelangi',
    shortDesc: 'Ubah 1 permen pilihan menjadi Bola Pelangi',
    price: 220,
    accent: '#c084fc',
  },
];

export const BOARD_THEMES: BoardThemeDef[] = [
  {
    id: 'royal-porcelain',
    name: 'Porselen Kerajaan',
    desc: 'Porselen gading hangat, bingkai kuningan emas, dan langit senja pastel.',
    price: 0,
    swatchPrimary: '#fff6e8',
    swatchSecondary: '#f3d8b8',
    swatchAccent: '#e2aa3b',
    skyTop: '#2b1047',
    skyBottom: '#7c3663',
    fogColor: '#4e2054',
    frameColor: '#3c143d',
    frameTrim: '#f0be52',
    tileA: '#f2e0d2',
    tileB: '#e0c4b6',
    pedestalColor: '#4d1946',
    pillarColor: '#fff0e6',
  },
  {
    id: 'midnight-cocoa',
    name: 'Kakao Tengah Malam',
    desc: 'Papan cokelat obsidian mewah dengan aksen emas mawar dan langit indigo.',
    price: 380,
    swatchPrimary: '#362135',
    swatchSecondary: '#241526',
    swatchAccent: '#f5c451',
    skyTop: '#110c24',
    skyBottom: '#3e2152',
    fogColor: '#2a183b',
    frameColor: '#24121f',
    frameTrim: '#d89b45',
    tileA: '#432a3e',
    tileB: '#321e2e',
    pedestalColor: '#2b1623',
    pillarColor: '#c9a18e',
  },
  {
    id: 'rose-sakura',
    name: 'Sakura Mawar',
    desc: 'Nuansa pastel kelopak sakura, batu pualam mawar, dan kilau mutiara.',
    price: 520,
    swatchPrimary: '#ffeef3',
    swatchSecondary: '#f7cfd9',
    swatchAccent: '#e85d88',
    skyTop: '#5e2e5c',
    skyBottom: '#ffd1dc',
    fogColor: '#f2bfd0',
    frameColor: '#7a2c4f',
    frameTrim: '#f7d58b',
    tileA: '#fff5f8',
    tileB: '#f4d3de',
    pedestalColor: '#943a63',
    pillarColor: '#fff0f4',
  },
];

export const DAILY_WHEEL_PRIZES: DailyPrize[] = [
  {id: 'c100', label: '100 Koin', kind: 'coins', amount: 100, color: '#e11d48'},
  {id: 'hammer', label: '1 Palu', kind: 'booster', amount: 1, boosterId: 'hammer', color: '#9333ea'},
  {id: 'c200', label: '200 Koin', kind: 'coins', amount: 200, color: '#f59e0b'},
  {id: 'shuffle', label: '1 Aduk', kind: 'booster', amount: 1, boosterId: 'shuffle', color: '#0284c7'},
  {id: 'hearts', label: 'Penuh Nyawa', kind: 'hearts', amount: 5, color: '#10b981'},
  {id: 'bomb', label: '1 Bom Pelangi', kind: 'booster', amount: 1, boosterId: 'spawn-bomb', color: '#db2777'},
  {id: 'c350', label: '350 Koin', kind: 'coins', amount: 350, color: '#d97706'},
  {id: 'swap', label: '1 Tukar Bebas', kind: 'booster', amount: 1, boosterId: 'free-swap', color: '#6366f1'},
];

const centerJelly4x4 = (layers: number): Array<[number, number, number]> => {
  const out: Array<[number, number, number]> = [];
  for (let r = 2; r <= 5; r++) {
    for (let c = 2; c <= 5; c++) {
      out.push([r, c, layers]);
    }
  }
  return out;
};

const checkerJelly = (layers: number): Array<[number, number, number]> => {
  const out: Array<[number, number, number]> = [];
  for (let r = 1; r <= 6; r++) {
    for (let c = 1; c <= 6; c++) {
      if ((r + c) % 2 === 0) out.push([r, c, layers]);
    }
  }
  return out;
};

export const LEVELS: LevelDef[] = [
  // Dunia 1: Lembah Makaron
  {
    id: 1,
    world: 1,
    worldName: 'Lembah Makaron',
    title: 'Langkah Manis Pertama',
    subtitle: 'Capai target skor dengan kombinasi permen berkilau',
    moves: 20,
    colors: 5,
    starThresholds: [1800, 3200, 5000],
    rewardCoins: 80,
    objectives: [{kind: 'score', target: 1800}],
    mapPos: {x: 16, y: 84},
  },
  {
    id: 2,
    world: 1,
    worldName: 'Lembah Makaron',
    title: 'Lapisan Jeli Pertama',
    subtitle: 'Cocokkan permen di atas semua ubin jeli biru',
    moves: 24,
    colors: 5,
    starThresholds: [2600, 4400, 6600],
    rewardCoins: 95,
    jellyMap: [
      [2, 2, 1], [2, 3, 1], [2, 4, 1], [2, 5, 1],
      [3, 2, 1], [3, 3, 1], [3, 4, 1], [3, 5, 1],
      [4, 2, 1], [4, 3, 1], [4, 4, 1], [4, 5, 1],
    ],
    objectives: [{kind: 'jelly', target: 12}],
    mapPos: {x: 36, y: 78},
  },
  {
    id: 3,
    world: 1,
    worldName: 'Lembah Makaron',
    title: 'Panen Stroberi & Safir',
    subtitle: 'Kumpulkan dua warna favorit kerajaan',
    moves: 22,
    colors: 5,
    starThresholds: [2800, 4800, 7200],
    rewardCoins: 110,
    objectives: [
      {kind: 'collect', color: 'ruby', target: 18},
      {kind: 'collect', color: 'sapphire', target: 18},
    ],
    mapPos: {x: 62, y: 73},
  },
  {
    id: 4,
    world: 1,
    worldName: 'Lembah Makaron',
    title: 'Taman Jeli Ganda',
    subtitle: 'Pecahkan jeli berlapis emas di pusat papan',
    moves: 26,
    colors: 5,
    starThresholds: [3800, 6000, 8800],
    rewardCoins: 130,
    jellyMap: centerJelly4x4(2).slice(0, 8).concat(
      [
        [4, 2, 1], [4, 3, 1], [4, 4, 1], [4, 5, 1],
        [5, 2, 1], [5, 3, 1], [5, 4, 1], [5, 5, 1],
      ],
    ),
    objectives: [{kind: 'jelly', target: 24}],
    mapPos: {x: 82, y: 65},
  },

  // Dunia 2: Bukit Karamel
  {
    id: 5,
    world: 2,
    worldName: 'Bukit Karamel',
    title: 'Tembok Krim Gula',
    subtitle: 'Hancurkan balok krim gula dengan kecocokan bersebelahan',
    moves: 25,
    colors: 5,
    starThresholds: [3500, 5600, 8400],
    rewardCoins: 145,
    frostingMap: [
      [3, 1, 1], [3, 2, 1], [3, 3, 2], [3, 4, 2], [3, 5, 1], [3, 6, 1],
      [4, 2, 1], [4, 3, 1], [4, 4, 1], [4, 5, 1],
    ],
    objectives: [{kind: 'frosting', target: 10}],
    mapPos: {x: 68, y: 55},
  },
  {
    id: 6,
    world: 2,
    worldName: 'Bukit Karamel',
    title: 'Mahkota Turun Tahta',
    subtitle: 'Antarkan Mahkota Emas sampai ke baris paling bawah',
    moves: 24,
    colors: 5,
    starThresholds: [4000, 6500, 9200],
    rewardCoins: 160,
    ingredientsToSpawn: 2,
    frostingMap: [
      [6, 2, 1], [6, 5, 1],
    ],
    objectives: [
      {kind: 'ingredient', target: 2},
      {kind: 'score', target: 3200},
    ],
    mapPos: {x: 42, y: 50},
  },
  {
    id: 7,
    world: 2,
    worldName: 'Bukit Karamel',
    title: 'Segel Sirup Karamel',
    subtitle: 'Bebaskan permen terkunci dan bersihkan papan jeli',
    moves: 26,
    colors: 6,
    starThresholds: [4500, 7200, 10500],
    rewardCoins: 180,
    jellyMap: checkerJelly(1),
    lockMap: [
      [2, 2], [2, 5], [3, 3], [3, 4], [5, 2], [5, 5],
    ],
    objectives: [{kind: 'jelly', target: 18}],
    mapPos: {x: 20, y: 44},
  },
  {
    id: 8,
    world: 2,
    worldName: 'Bukit Karamel',
    title: 'Pesta Tiga Warna',
    subtitle: 'Enam jenis permen berkumpul di bukit manis',
    moves: 25,
    colors: 6,
    starThresholds: [4800, 7600, 11000],
    rewardCoins: 200,
    lockMap: [[3, 2], [3, 5], [4, 2], [4, 5]],
    objectives: [
      {kind: 'collect', color: 'amber', target: 20},
      {kind: 'collect', color: 'emerald', target: 20},
      {kind: 'collect', color: 'amethyst', target: 16},
    ],
    mapPos: {x: 36, y: 34},
  },

  // Dunia 3: Istana Kristal
  {
    id: 9,
    world: 3,
    worldName: 'Istana Kristal',
    title: 'Gerbang Porselen Beku',
    subtitle: 'Runtuhkan krim dua lapis dan bersihkan jeli istana',
    moves: 28,
    colors: 6,
    starThresholds: [5400, 8600, 12500],
    rewardCoins: 220,
    frostingMap: [
      [2, 2, 2], [2, 5, 2], [5, 2, 2], [5, 5, 2],
      [3, 3, 1], [3, 4, 1], [4, 3, 1], [4, 4, 1],
    ],
    jellyMap: [
      [1, 3, 1], [1, 4, 1], [6, 3, 1], [6, 4, 1],
      [3, 1, 1], [4, 1, 1], [3, 6, 1], [4, 6, 1],
    ],
    objectives: [
      {kind: 'frosting', target: 8},
      {kind: 'jelly', target: 8},
    ],
    mapPos: {x: 64, y: 29},
  },
  {
    id: 10,
    world: 3,
    worldName: 'Istana Kristal',
    title: 'Koridor Mahkota Tiga',
    subtitle: 'Turunkan 3 Mahkota Emas menembus kunci sirup',
    moves: 28,
    colors: 6,
    starThresholds: [6000, 9500, 13800],
    rewardCoins: 250,
    ingredientsToSpawn: 3,
    lockMap: [
      [4, 1], [4, 3], [4, 4], [4, 6],
    ],
    frostingMap: [
      [6, 0, 1], [6, 7, 1], [5, 2, 2], [5, 5, 2],
    ],
    objectives: [
      {kind: 'ingredient', target: 3},
      {kind: 'frosting', target: 4},
    ],
    mapPos: {x: 82, y: 21},
  },
  {
    id: 11,
    world: 3,
    worldName: 'Istana Kristal',
    title: 'Kubah Jeli Agung',
    subtitle: 'Seluruh pusat istana dilapisi jeli ganda berkilau',
    moves: 30,
    colors: 6,
    starThresholds: [7000, 11000, 16000],
    rewardCoins: 290,
    jellyMap: centerJelly4x4(2),
    lockMap: [
      [2, 2], [2, 5], [5, 2], [5, 5],
    ],
    objectives: [
      {kind: 'jelly', target: 32},
      {kind: 'score', target: 7000},
    ],
    mapPos: {x: 56, y: 14},
  },
  {
    id: 12,
    world: 3,
    worldName: 'Istana Kristal',
    title: 'Puncak Saga Premium Max',
    subtitle: 'Ujian pamungkas dengan seluruh rintangan dan koleksi warna',
    moves: 32,
    colors: 6,
    starThresholds: [8500, 13500, 19500],
    rewardCoins: 400,
    jellyMap: [
      [1, 2, 2], [1, 3, 2], [1, 4, 2], [1, 5, 2],
      [6, 2, 2], [6, 3, 2], [6, 4, 2], [6, 5, 2],
    ],
    frostingMap: [
      [3, 2, 2], [3, 5, 2], [4, 2, 2], [4, 5, 2],
    ],
    lockMap: [
      [3, 3], [3, 4], [4, 3], [4, 4],
    ],
    objectives: [
      {kind: 'jelly', target: 16},
      {kind: 'frosting', target: 4},
      {kind: 'collect', color: 'ruby', target: 24},
      {kind: 'collect', color: 'coral', target: 24},
    ],
    mapPos: {x: 28, y: 10},
  },
];

export function getLevelDef(levelId: number): LevelDef {
  return LEVELS.find((l) => l.id === levelId) ?? LEVELS[0];
}

export function getThemeDef(themeId: string): BoardThemeDef {
  return BOARD_THEMES.find((t) => t.id === themeId) ?? BOARD_THEMES[0];
}
