export type AppView = 'game' | 'character' | 'collection';
export type GameMode = 'klasik' | 'waktu';
export type GamePhase = 'idle' | 'playing' | 'paused' | 'gameover';
export type LightingMood = 'galeri' | 'senja' | 'malam';

export type TowerFinishId = 'obsidian' | 'marmer' | 'giok' | 'titanium' | 'safir';

export interface TowerFinish {
  id: TowerFinishId;
  name: string;
  subtitle: string;
  price: number;
  baseHex: string;
  accentHex: string;
  trimHex: string;
  roughness: number;
  metalness: number;
  clearcoat: number;
  veinHex: string;
}

export type HairStyleId = 'klasik' | 'slick' | 'ikal' | 'bob' | 'kuncir' | 'panjang';
export type OutfitId = 'jas' | 'turtleneck' | 'trench' | 'kemeja' | 'tunik';
export type FabricTextureId = 'wol' | 'sutra' | 'kulit';
export type EyewearId = 'none' | 'bulat' | 'aviator' | 'geometris';
export type NeckAccessoryId = 'none' | 'rantai' | 'liontin' | 'syal';
export type WristAccessoryId = 'none' | 'kronograf' | 'manset';
export type HeadAccessoryId = 'none' | 'fedora' | 'baret' | 'anting';
export type AuraId = 'none' | 'emas' | 'mutiara';
export type CharacterPoseId = 'tenang' | 'percaya' | 'kemenangan';
export type CharacterCameraPreset = 'tubuh' | 'wajah' | 'aksesori';

export interface CharacterConfig {
  hairStyle: HairStyleId;
  hairColor: string;
  outfit: OutfitId;
  outfitColor: string;
  trimColor: string;
  fabricTexture: FabricTextureId;
  eyewear: EyewearId;
  neckAccessory: NeckAccessoryId;
  wristAccessory: WristAccessoryId;
  headAccessory: HeadAccessoryId;
  aura: AuraId;
  skinTone: string;
  eyeColor: string;
  pose: CharacterPoseId;
}

export interface ColorSwatch {
  id: string;
  name: string;
  hex: string;
}

export interface MissionProgress {
  id: string;
  title: string;
  description: string;
  target: number;
  current: number;
  reward: number;
  claimed: boolean;
}

export interface PersistedState {
  coins: number;
  bestKlasik: number;
  bestWaktu: number;
  bestCombo: number;
  gamesPlayed: number;
  totalPerfects: number;
  unlockedFinishes: TowerFinishId[];
  activeFinish: TowerFinishId;
  lightingMood: LightingMood;
  character: CharacterConfig;
  muted: boolean;
  claimedMissions: string[];
}

export interface GameSnapshot {
  phase: GamePhase;
  mode: GameMode;
  score: number;
  floors: number;
  combo: number;
  bestComboRun: number;
  timeLeft: number;
  lastEarnedCoins: number;
  isNewRecord: boolean;
  feedbackText: string | null;
  feedbackKey: number;
}
