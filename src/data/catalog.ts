import {
  AuraId,
  CharacterConfig,
  CharacterPoseId,
  ColorSwatch,
  EyewearId,
  FabricTextureId,
  HairStyleId,
  HeadAccessoryId,
  LightingMood,
  NeckAccessoryId,
  OutfitId,
  TowerFinish,
  WristAccessoryId,
} from '../types/game';

export const DEFAULT_CHARACTER: CharacterConfig = {
  hairStyle: 'slick',
  hairColor: '#1b1716',
  outfit: 'jas',
  outfitColor: '#1e2430',
  trimColor: '#c9a25e',
  fabricTexture: 'wol',
  eyewear: 'bulat',
  neckAccessory: 'rantai',
  wristAccessory: 'kronograf',
  headAccessory: 'none',
  aura: 'emas',
  skinTone: '#d7a886',
  eyeColor: '#4c3828',
  pose: 'percaya',
};

export const TOWER_FINISHES: TowerFinish[] = [
  {
    id: 'obsidian',
    name: 'Obsidian & Kuningan',
    subtitle: 'Batu vulkanik matte dengan tatahan kuningan sikat',
    price: 0,
    baseHex: '#252932',
    accentHex: '#353c48',
    trimHex: '#cfa65e',
    roughness: 0.42,
    metalness: 0.14,
    clearcoat: 0.35,
    veinHex: '#4f5766',
  },
  {
    id: 'marmer',
    name: 'Marmer Calacatta',
    subtitle: 'Marmer putih berurat halus dengan bingkai emas 24k',
    price: 180,
    baseHex: '#dedad2',
    accentHex: '#cbc4b8',
    trimHex: '#d4af59',
    roughness: 0.24,
    metalness: 0.06,
    clearcoat: 0.72,
    veinHex: '#8d867a',
  },
  {
    id: 'giok',
    name: 'Giok Zamrud',
    subtitle: 'Batu giok hijau dalam beraksen perunggu antik',
    price: 320,
    baseHex: '#1f493e',
    accentHex: '#2a5f50',
    trimHex: '#b88c52',
    roughness: 0.22,
    metalness: 0.1,
    clearcoat: 0.85,
    veinHex: '#478b76',
  },
  {
    id: 'titanium',
    name: 'Titanium & Karbon',
    subtitle: 'Anyaman karbon teknis dengan trim titanium sikat',
    price: 480,
    baseHex: '#202226',
    accentHex: '#31353d',
    trimHex: '#b7c2d0',
    roughness: 0.36,
    metalness: 0.48,
    clearcoat: 0.5,
    veinHex: '#454a54',
  },
  {
    id: 'safir',
    name: 'Safir Tengah Malam',
    subtitle: 'Keramik biru gelap dengan aksen emas mawar',
    price: 680,
    baseHex: '#1a2742',
    accentHex: '#25375d',
    trimHex: '#d6a08b',
    roughness: 0.18,
    metalness: 0.16,
    clearcoat: 0.9,
    veinHex: '#4b6b9e',
  },
];

export const LIGHTING_MOODS: {
  id: LightingMood;
  name: string;
  bgHex: string;
  fogHex: string;
  floorHex: string;
  keyColor: string;
  keyIntensity: number;
  hemiSky: string;
  hemiGround: string;
  hemiIntensity: number;
  rimColor: string;
  rimIntensity: number;
  exposure: number;
  isLight: boolean;
}[] = [
  {
    id: 'galeri',
    name: 'Galeri',
    bgHex: '#12151b',
    fogHex: '#12151b',
    floorHex: '#181c24',
    keyColor: '#ffe7c4',
    keyIntensity: 2.35,
    hemiSky: '#a8c2e0',
    hemiGround: '#2c251d',
    hemiIntensity: 0.78,
    rimColor: '#c7dcff',
    rimIntensity: 1.45,
    exposure: 1.12,
    isLight: false,
  },
  {
    id: 'senja',
    name: 'Senja',
    bgHex: '#1e1819',
    fogHex: '#1e1819',
    floorHex: '#241d1d',
    keyColor: '#ffbe82',
    keyIntensity: 2.55,
    hemiSky: '#d4a38f',
    hemiGround: '#2b201b',
    hemiIntensity: 0.72,
    rimColor: '#ffd4a6',
    rimIntensity: 1.55,
    exposure: 1.15,
    isLight: false,
  },
  {
    id: 'malam',
    name: 'Malam',
    bgHex: '#090b10',
    fogHex: '#090b10',
    floorHex: '#0e1118',
    keyColor: '#f5dfb8',
    keyIntensity: 2.15,
    hemiSky: '#6e84ad',
    hemiGround: '#1a1714',
    hemiIntensity: 0.56,
    rimColor: '#d9b571',
    rimIntensity: 1.85,
    exposure: 1.08,
    isLight: false,
  },
];

export const HAIR_STYLES: {id: HairStyleId; name: string}[] = [
  {id: 'klasik', name: 'Belah Samping'},
  {id: 'slick', name: 'Slick Back'},
  {id: 'ikal', name: 'Ikal Bertekstur'},
  {id: 'bob', name: 'Bob Elegan'},
  {id: 'kuncir', name: 'Kuncir Tinggi'},
  {id: 'panjang', name: 'Panjang Berlapis'},
];

export const HAIR_COLORS: ColorSwatch[] = [
  {id: 'obsidian', name: 'Obsidian', hex: '#1b1716'},
  {id: 'espresso', name: 'Espresso', hex: '#3d281e'},
  {id: 'karamel', name: 'Karamel', hex: '#764e32'},
  {id: 'sampanye', name: 'Sampanye', hex: '#c8ab7e'},
  {id: 'platinum', name: 'Platinum', hex: '#b7bcc4'},
  {id: 'mahoni', name: 'Mahoni', hex: '#5f2521'},
];

export const OUTFITS: {id: OutfitId; name: string; desc: string}[] = [
  {id: 'jas', name: 'Jas Tailored', desc: 'Blazer formal & celana ramping'},
  {id: 'turtleneck', name: 'Turtleneck', desc: 'Rajutan galeri & sepatu bot'},
  {id: 'trench', name: 'Mantel Trench', desc: 'Mantel panjang dengan sabuk'},
  {id: 'kemeja', name: 'Kemeja Santai', desc: 'Kerah terbuka & lengan gulung'},
  {id: 'tunik', name: 'Tunik Malam', desc: 'Siluet asimetris elegan'},
];

export const OUTFIT_COLORS: ColorSwatch[] = [
  {id: 'arang', name: 'Hitam Arang', hex: '#1e2430'},
  {id: 'gading', name: 'Gading Hangat', hex: '#d8d0c3'},
  {id: 'safir', name: 'Biru Safir', hex: '#1e3556'},
  {id: 'zamrud', name: 'Hijau Zamrud', hex: '#1e4237'},
  {id: 'anggur', name: 'Merah Anggur', hex: '#4d1f28'},
  {id: 'travertine', name: 'Pasir Batu', hex: '#9b8b76'},
];

export const TRIM_COLORS: ColorSwatch[] = [
  {id: 'kuningan', name: 'Kuningan', hex: '#c9a25e'},
  {id: 'mawar', name: 'Emas Mawar', hex: '#d29c8a'},
  {id: 'titanium', name: 'Titanium', hex: '#b4bfd0'},
  {id: 'perunggu', name: 'Perunggu', hex: '#9e7043'},
];

export const FABRIC_TEXTURES: {id: FabricTextureId; name: string}[] = [
  {id: 'wol', name: 'Wol Halus'},
  {id: 'sutra', name: 'Sutra Kilau'},
  {id: 'kulit', name: 'Kulit Matte'},
];

export const EYEWEAR_OPTIONS: {id: EyewearId; name: string}[] = [
  {id: 'none', name: 'Tanpa'},
  {id: 'bulat', name: 'Bulat Kuningan'},
  {id: 'aviator', name: 'Aviator'},
  {id: 'geometris', name: 'Geometris Hitam'},
];

export const NECK_OPTIONS: {id: NeckAccessoryId; name: string}[] = [
  {id: 'none', name: 'Tanpa'},
  {id: 'rantai', name: 'Rantai Emas'},
  {id: 'liontin', name: 'Liontin Safir'},
  {id: 'syal', name: 'Syal Sutra'},
];

export const WRIST_OPTIONS: {id: WristAccessoryId; name: string}[] = [
  {id: 'none', name: 'Tanpa'},
  {id: 'kronograf', name: 'Kronograf'},
  {id: 'manset', name: 'Manset Logam'},
];

export const HEAD_OPTIONS: {id: HeadAccessoryId; name: string}[] = [
  {id: 'none', name: 'Tanpa'},
  {id: 'fedora', name: 'Fedora Klasik'},
  {id: 'baret', name: 'Topi Baret'},
  {id: 'anting', name: 'Anting Geometri'},
];

export const AURA_OPTIONS: {id: AuraId; name: string}[] = [
  {id: 'none', name: 'Tanpa'},
  {id: 'emas', name: 'Debu Emas'},
  {id: 'mutiara', name: 'Kilau Mutiara'},
];

export const SKIN_TONES: ColorSwatch[] = [
  {id: 'porcelain', name: 'Cerah', hex: '#eed1bc'},
  {id: 'ivory', name: 'Gading', hex: '#e2b898'},
  {id: 'warm', name: 'Sawo Terang', hex: '#d7a886'},
  {id: 'honey', name: 'Sawo Matang', hex: '#be8a64'},
  {id: 'amber', name: 'Cokelat Hangat', hex: '#986544'},
  {id: 'espresso', name: 'Eboni', hex: '#68422d'},
];

export const EYE_COLORS: ColorSwatch[] = [
  {id: 'cokelat', name: 'Cokelat Gelap', hex: '#4c3828'},
  {id: 'hazel', name: 'Hazel Emas', hex: '#7a5c30'},
  {id: 'abu', name: 'Abu Baja', hex: '#6e7c8c'},
  {id: 'giok', name: 'Hijau Giok', hex: '#3d6e5c'},
  {id: 'biru', name: 'Biru Laut', hex: '#355c8a'},
];

export const POSE_OPTIONS: {id: CharacterPoseId; name: string}[] = [
  {id: 'tenang', name: 'Tenang'},
  {id: 'percaya', name: 'Percaya Diri'},
  {id: 'kemenangan', name: 'Kemenangan'},
];

export interface MissionDef {
  id: string;
  title: string;
  description: string;
  target: number;
  reward: number;
  metric: 'bestKlasik' | 'bestCombo' | 'gamesPlayed' | 'totalPerfects' | 'bestWaktu';
}

export const MISSION_DEFS: MissionDef[] = [
  {
    id: 'floor_15',
    title: 'Fondasi Pertama',
    description: 'Capai tinggi 15 lantai di mode Klasik',
    target: 15,
    reward: 90,
    metric: 'bestKlasik',
  },
  {
    id: 'combo_5',
    title: 'Irama Presisi',
    description: 'Raih kombo Presisi 5 kali beruntun',
    target: 5,
    reward: 120,
    metric: 'bestCombo',
  },
  {
    id: 'games_3',
    title: 'Ritual Harian',
    description: 'Selesaikan 3 sesi permainan',
    target: 3,
    reward: 80,
    metric: 'gamesPlayed',
  },
  {
    id: 'perfect_20',
    title: 'Pengrajin Teliti',
    description: 'Kumpulkan 20 penempatan Presisi',
    target: 20,
    reward: 150,
    metric: 'totalPerfects',
  },
  {
    id: 'floor_35',
    title: 'Menara Galeri',
    description: 'Capai tinggi 35 lantai di mode Klasik',
    target: 35,
    reward: 220,
    metric: 'bestKlasik',
  },
  {
    id: 'waktu_20',
    title: 'Sprint Arsitek',
    description: 'Capai skor 20 lantai di mode Waktu',
    target: 20,
    reward: 180,
    metric: 'bestWaktu',
  },
];

export function randomizeCharacter(): CharacterConfig {
  const pick = <T,>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)];
  return {
    hairStyle: pick(HAIR_STYLES).id,
    hairColor: pick(HAIR_COLORS).hex,
    outfit: pick(OUTFITS).id,
    outfitColor: pick(OUTFIT_COLORS).hex,
    trimColor: pick(TRIM_COLORS).hex,
    fabricTexture: pick(FABRIC_TEXTURES).id,
    eyewear: pick(EYEWEAR_OPTIONS).id,
    neckAccessory: pick(NECK_OPTIONS).id,
    wristAccessory: pick(WRIST_OPTIONS).id,
    headAccessory: pick(HEAD_OPTIONS).id,
    aura: pick(AURA_OPTIONS).id,
    skinTone: pick(SKIN_TONES).hex,
    eyeColor: pick(EYE_COLORS).hex,
    pose: pick(POSE_OPTIONS).id,
  };
}
