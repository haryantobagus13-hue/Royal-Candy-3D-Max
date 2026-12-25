import {PersistedProgress} from '../types/candy';

const STORAGE_KEY = 'candy_world_saga_3d_max_v1';
export const HEART_REGEN_MS = 10 * 60 * 1000; // 10 menit per nyawa
export const DAILY_SPIN_COOLDOWN_MS = 12 * 60 * 60 * 1000; // 12 jam

export const DEFAULT_PROGRESS: PersistedProgress = {
  coins: 350,
  hearts: 5,
  maxHearts: 5,
  lastHeartRegenAt: Date.now(),
  highestUnlockedLevel: 1,
  levelStars: {},
  levelBestScores: {},
  boosters: {
    hammer: 2,
    shuffle: 2,
    'free-swap': 1,
    'spawn-bomb': 1,
  },
  unlockedThemes: ['royal-porcelain'],
  activeTheme: 'royal-porcelain',
  cameraAngle: 'classic',
  muted: false,
  lastDailySpinAt: 0,
  totalCandiesCleared: 0,
  bestCombo: 0,
};

export function regenerateHearts(state: PersistedProgress, now = Date.now()): PersistedProgress {
  if (state.hearts >= state.maxHearts) {
    return {...state, lastHeartRegenAt: now};
  }
  const elapsed = Math.max(0, now - state.lastHeartRegenAt);
  const gained = Math.floor(elapsed / HEART_REGEN_MS);
  if (gained <= 0) return state;
  const nextHearts = Math.min(state.maxHearts, state.hearts + gained);
  return {
    ...state,
    hearts: nextHearts,
    lastHeartRegenAt:
      nextHearts >= state.maxHearts ? now : state.lastHeartRegenAt + gained * HEART_REGEN_MS,
  };
}

export function loadProgress(): PersistedProgress {
  if (typeof window === 'undefined') return DEFAULT_PROGRESS;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PROGRESS;
    const parsed = JSON.parse(raw) as Partial<PersistedProgress>;
    const merged: PersistedProgress = {
      ...DEFAULT_PROGRESS,
      ...parsed,
      boosters: {
        ...DEFAULT_PROGRESS.boosters,
        ...(parsed.boosters ?? {}),
      },
      levelStars: {...(parsed.levelStars ?? {})},
      levelBestScores: {...(parsed.levelBestScores ?? {})},
      unlockedThemes:
        Array.isArray(parsed.unlockedThemes) && parsed.unlockedThemes.length > 0
          ? parsed.unlockedThemes
          : ['royal-porcelain'],
    };
    return regenerateHearts(merged);
  } catch {
    return DEFAULT_PROGRESS;
  }
}

export function saveProgress(state: PersistedProgress): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}

export function totalStarsEarned(state: PersistedProgress): number {
  return Object.values(state.levelStars).reduce((acc, s) => acc + s, 0);
}

export function canSpinDaily(state: PersistedProgress, now = Date.now()): boolean {
  return now - state.lastDailySpinAt >= DAILY_SPIN_COOLDOWN_MS;
}

export function formatMsCountdown(ms: number): string {
  const clamped = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(clamped / 3600);
  const m = Math.floor((clamped % 3600) / 60);
  const s = clamped % 60;
  if (h > 0) return `${h}j ${String(m).padStart(2, '0')}m`;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}
