import {DEFAULT_CHARACTER, MISSION_DEFS} from '../data/catalog';
import {MissionProgress, PersistedState} from '../types/game';

const STORAGE_KEY = 'aurea_3d_state_v1';

export const DEFAULT_STATE: PersistedState = {
  coins: 120,
  bestKlasik: 0,
  bestWaktu: 0,
  bestCombo: 0,
  gamesPlayed: 0,
  totalPerfects: 0,
  unlockedFinishes: ['obsidian'],
  activeFinish: 'obsidian',
  lightingMood: 'galeri',
  character: DEFAULT_CHARACTER,
  muted: false,
  claimedMissions: [],
};

export function loadState(): PersistedState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_STATE;
    const parsed = JSON.parse(raw) as Partial<PersistedState>;
    return {
      ...DEFAULT_STATE,
      ...parsed,
      unlockedFinishes:
        Array.isArray(parsed.unlockedFinishes) && parsed.unlockedFinishes.length > 0
          ? parsed.unlockedFinishes
          : ['obsidian'],
      claimedMissions: Array.isArray(parsed.claimedMissions) ? parsed.claimedMissions : [],
      character: {
        ...DEFAULT_CHARACTER,
        ...(parsed.character ?? {}),
      },
    };
  } catch {
    return DEFAULT_STATE;
  }
}

export function saveState(state: PersistedState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore quota errors in private browsing modes
  }
}

export function computeMissions(state: PersistedState): MissionProgress[] {
  return MISSION_DEFS.map((def) => ({
    id: def.id,
    title: def.title,
    description: def.description,
    target: def.target,
    current: Math.min(def.target, state[def.metric] || 0),
    reward: def.reward,
    claimed: state.claimedMissions.includes(def.id),
  }));
}
