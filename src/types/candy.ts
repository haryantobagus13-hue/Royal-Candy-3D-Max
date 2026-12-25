export type CandyColor = 'ruby' | 'amber' | 'emerald' | 'sapphire' | 'amethyst' | 'coral';

export type SpecialType = 'none' | 'striped-h' | 'striped-v' | 'wrapped' | 'color-bomb';

export type BoosterId = 'hammer' | 'shuffle' | 'free-swap' | 'spawn-bomb';

export type BoardThemeId = 'royal-porcelain' | 'midnight-cocoa' | 'rose-sakura';

export type CameraAngleId = 'classic' | 'tilt';

export type AppScreen = 'title' | 'map' | 'playing' | 'paused' | 'victory' | 'gameover';

export interface CandyPiece {
  id: number;
  color: CandyColor;
  special: SpecialType;
  isIngredient?: boolean; // Golden Crown / Cherry drop item
  locked?: boolean;       // Locked in glossy syrup ring
}

export interface CellState {
  row: number;
  col: number;
  jelly: number;          // 0 = none, 1 = single frosted jelly, 2 = double golden jelly
  frosting: number;       // 0 = none, 1 = thin cream block, 2 = thick sugar block (impassable)
  piece: CandyPiece | null;
}

export interface Coord {
  row: number;
  col: number;
}

export interface MatchGroup {
  cells: Coord[];
  color: CandyColor;
  orientation: 'h' | 'v' | 'lt';
  spawnSpecial: SpecialType;
  spawnAt: Coord;
}

export type LevelObjective =
  | { kind: 'score'; target: number }
  | { kind: 'jelly'; target: number }
  | { kind: 'frosting'; target: number }
  | { kind: 'collect'; color: CandyColor; target: number }
  | { kind: 'ingredient'; target: number };

export interface LevelDef {
  id: number;
  world: 1 | 2 | 3;
  worldName: string;
  title: string;
  subtitle: string;
  moves: number;
  colors: number;         // 5 or 6 colors
  starThresholds: [number, number, number];
  rewardCoins: number;
  objectives: LevelObjective[];
  jellyMap?: Array<[number, number, number]>;     // [r, c, layers]
  frostingMap?: Array<[number, number, number]>;  // [r, c, layers]
  lockMap?: Array<[number, number]>;              // [r, c]
  ingredientsToSpawn?: number;
  mapPos: { x: number; y: number };               // Normalized 0..100 for SVG map
}

export interface ObjectiveProgress {
  objective: LevelObjective;
  current: number;
  target: number;
  completed: boolean;
}

export interface BoosterDef {
  id: BoosterId;
  name: string;
  shortDesc: string;
  price: number;
  accent: string;
}

export interface BoardThemeDef {
  id: BoardThemeId;
  name: string;
  desc: string;
  price: number;
  swatchPrimary: string;
  swatchSecondary: string;
  swatchAccent: string;
  skyTop: string;
  skyBottom: string;
  fogColor: string;
  frameColor: string;
  frameTrim: string;
  tileA: string;
  tileB: string;
  pedestalColor: string;
  pillarColor: string;
}

export interface DailyPrize {
  id: string;
  label: string;
  kind: 'coins' | 'booster' | 'hearts';
  amount: number;
  boosterId?: BoosterId;
  color: string;
}

export interface PersistedProgress {
  coins: number;
  hearts: number;
  maxHearts: number;
  lastHeartRegenAt: number;
  highestUnlockedLevel: number;
  levelStars: Record<number, number>;
  levelBestScores: Record<number, number>;
  boosters: Record<BoosterId, number>;
  unlockedThemes: BoardThemeId[];
  activeTheme: BoardThemeId;
  cameraAngle: CameraAngleId;
  muted: boolean;
  lastDailySpinAt: number;
  totalCandiesCleared: number;
  bestCombo: number;
}

export interface GameHudSnapshot {
  levelId: number;
  levelTitle: string;
  worldName: string;
  score: number;
  movesLeft: number;
  maxMoves: number;
  starsEarned: number;
  starThresholds: [number, number, number];
  objectives: ObjectiveProgress[];
  combo: number;
  maxComboRun: number;
  activeBooster: BoosterId | null;
  busy: boolean;
  calloutText: string | null;
  calloutKey: number;
  rewardCoinsEarned: number;
  isNewBest: boolean;
  extraMovesUsed: boolean;
  cursor: Coord | null;
  selected: Coord | null;
}
