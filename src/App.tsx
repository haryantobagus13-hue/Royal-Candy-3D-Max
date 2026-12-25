import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {CharacterDock} from './components/CharacterDock';
import {CollectionSheet} from './components/CollectionSheet';
import {GameHUD} from './components/GameHUD';
import {TopBar} from './components/TopBar';
import {DEFAULT_CHARACTER, randomizeCharacter} from './data/catalog';
import {AureaTowerEngine} from './three/towerEngine';
import {
  AppView,
  CharacterCameraPreset,
  CharacterConfig,
  GameMode,
  GameSnapshot,
  LightingMood,
  PersistedState,
  TowerFinishId,
} from './types/game';
import {audioEngine} from './utils/audio';
import {computeMissions, loadState, saveState} from './utils/storage';

const INITIAL_SNAPSHOT: GameSnapshot = {
  phase: 'idle',
  mode: 'klasik',
  score: 0,
  floors: 0,
  combo: 0,
  bestComboRun: 0,
  timeLeft: 60,
  lastEarnedCoins: 0,
  isNewRecord: false,
  feedbackText: null,
  feedbackKey: 0,
};

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<AureaTowerEngine | null>(null);

  const [persisted, setPersisted] = useState<PersistedState>(() => loadState());
  const [activeView, setActiveView] = useState<AppView>('game');
  const [snapshot, setSnapshot] = useState<GameSnapshot>(INITIAL_SNAPSHOT);
  const [webglLost, setWebglLost] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2400);
  }, []);

  // Persist changes to localStorage
  useEffect(() => {
    saveState(persisted);
    audioEngine.setMuted(persisted.muted);
  }, [persisted]);

  // Keep engine callback refs fresh without re-creating WebGL canvas
  const persistRef = useRef(persisted);
  persistRef.current = persisted;

  // Mount Three.js WebGL engine once
  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;

    const init = persistRef.current;
    audioEngine.setMuted(init.muted);

    let engine: AureaTowerEngine | null = null;
    try {
      engine = new AureaTowerEngine(
        el,
        init.activeFinish,
        init.lightingMood,
        init.character,
        init.bestKlasik,
        init.bestWaktu,
        {
          onSnapshot: (snap) => {
            setSnapshot(snap);
          },
          onGameComplete: ({mode, floors, bestComboRun, perfectsInRun, earnedCoins}) => {
            setPersisted((prev) => {
              const next: PersistedState = {
                ...prev,
                coins: prev.coins + earnedCoins,
                bestKlasik: mode === 'klasik' ? Math.max(prev.bestKlasik, floors) : prev.bestKlasik,
                bestWaktu: mode === 'waktu' ? Math.max(prev.bestWaktu, floors) : prev.bestWaktu,
                bestCombo: Math.max(prev.bestCombo, bestComboRun),
                gamesPlayed: prev.gamesPlayed + 1,
                totalPerfects: prev.totalPerfects + perfectsInRun,
              };
              return next;
            });
          },
          onWebGLContextLost: () => {
            setWebglLost(true);
          },
        }
      );
      engineRef.current = engine;
    } catch {
      setWebglLost(true);
    }

    return () => {
      engine?.dispose();
      engineRef.current = null;
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  // Keyboard controls (Space / Enter to drop, P / Esc to pause)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (activeView !== 'game') return;
      if (e.code === 'Space') {
        e.preventDefault();
        if (snapshot.phase === 'playing') {
          engineRef.current?.dropSlab();
        } else if (snapshot.phase === 'idle' || snapshot.phase === 'gameover') {
          engineRef.current?.startGame();
        }
      } else if (e.code === 'KeyP' || e.code === 'Escape') {
        if (snapshot.phase === 'playing' || snapshot.phase === 'paused') {
          engineRef.current?.togglePause();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeView, snapshot.phase]);

  const handleChangeView = useCallback((view: AppView) => {
    audioEngine.playClick();
    setActiveView(view);
    engineRef.current?.setView(view);
  }, []);

  const handleStartGame = useCallback((mode?: GameMode) => {
    setActiveView('game');
    engineRef.current?.startGame(mode);
  }, []);

  const handleSelectMode = useCallback((mode: GameMode) => {
    audioEngine.playClick();
    engineRef.current?.setMode(mode);
  }, []);

  const handleDrop = useCallback(() => {
    engineRef.current?.dropSlab();
  }, []);

  const handleTogglePause = useCallback(() => {
    audioEngine.playClick();
    engineRef.current?.togglePause();
  }, []);

  const handleToggleMute = useCallback(() => {
    setPersisted((prev) => {
      const nextMuted = !prev.muted;
      audioEngine.setMuted(nextMuted);
      if (!nextMuted) audioEngine.playClick();
      return {...prev, muted: nextMuted};
    });
  }, []);

  const handleCharacterChange = useCallback((next: CharacterConfig) => {
    audioEngine.playClick();
    setPersisted((prev) => ({...prev, character: next}));
    engineRef.current?.updateCharacterConfig(next);
  }, []);

  const handleRandomizeCharacter = useCallback(() => {
    audioEngine.playUnlock();
    const next = randomizeCharacter();
    setPersisted((prev) => ({...prev, character: next}));
    engineRef.current?.updateCharacterConfig(next);
    showToast('Kombinasi karakter baru diterapkan');
  }, [showToast]);

  const handleResetCharacter = useCallback(() => {
    audioEngine.playClick();
    setPersisted((prev) => ({...prev, character: DEFAULT_CHARACTER}));
    engineRef.current?.updateCharacterConfig(DEFAULT_CHARACTER);
    showToast('Karakter dikembalikan ke bawaan');
  }, [showToast]);

  const handleCameraPreset = useCallback((preset: CharacterCameraPreset) => {
    audioEngine.playClick();
    engineRef.current?.setCharacterCameraPreset(preset);
  }, []);

  const handleSelectFinish = useCallback((id: TowerFinishId) => {
    audioEngine.playClick();
    setPersisted((prev) => ({...prev, activeFinish: id}));
    engineRef.current?.applyTowerFinish(id);
    showToast('Material menara diperbarui');
  }, [showToast]);

  const handleUnlockFinish = useCallback(
    (id: TowerFinishId, price: number) => {
      setPersisted((prev) => {
        if (prev.unlockedFinishes.includes(id) || prev.coins < price) return prev;
        audioEngine.playUnlock();
        engineRef.current?.applyTowerFinish(id);
        showToast('Material baru berhasil dibuka');
        return {
          ...prev,
          coins: prev.coins - price,
          unlockedFinishes: [...prev.unlockedFinishes, id],
          activeFinish: id,
        };
      });
    },
    [showToast]
  );

  const handleSelectMood = useCallback((mood: LightingMood) => {
    audioEngine.playClick();
    setPersisted((prev) => ({...prev, lightingMood: mood}));
    engineRef.current?.applyLightingMood(mood);
  }, []);

  const handleClaimMission = useCallback(
    (id: string, reward: number) => {
      setPersisted((prev) => {
        if (prev.claimedMissions.includes(id)) return prev;
        audioEngine.playUnlock();
        showToast(`Hadiah misi diterima: +${reward} Koin`);
        return {
          ...prev,
          coins: prev.coins + reward,
          claimedMissions: [...prev.claimedMissions, id],
        };
      });
    },
    [showToast]
  );

  const missions = useMemo(() => computeMissions(persisted), [persisted]);
  const claimableCount = useMemo(
    () => missions.filter((m) => !m.claimed && m.current >= m.target).length,
    [missions]
  );

  return (
    <main className="relative w-full h-full overflow-hidden bg-[#0d0f13]">
      {/* Isolated persistent WebGL canvas container */}
      <div ref={mountRef} className="absolute inset-0 w-full h-full" />

      {/* Graceful fallback if WebGL is unavailable */}
      {webglLost && (
        <div className="fixed inset-0 z-40 flex flex-col items-center justify-center bg-[#0d0f13] p-6 text-center">
          <h1 className="font-display text-4xl font-bold text-[#f4efe4]">Aurea 3D</h1>
          <p className="mt-3 max-w-sm text-sm text-[#c4beb1]">
            Perangkat atau peramban Anda sementara tidak dapat menampilkan grafis 3D WebGL.
            Silakan muat ulang halaman atau aktifkan akselerasi perangkat keras.
          </p>
          <button
            onClick={() => window.location.reload()}
            className="mt-6 px-5 py-2.5 rounded-xl bg-[#d4af63] text-[#111318] text-sm font-semibold hover:bg-[#e5c57f] transition-colors"
          >
            Muat Ulang
          </button>
        </div>
      )}

      {/* Minimal 3-zone header */}
      <TopBar
        activeView={activeView}
        onChangeView={handleChangeView}
        coins={persisted.coins}
        muted={persisted.muted}
        onToggleMute={handleToggleMute}
        claimableCount={claimableCount}
      />

      {/* Active View Overlays */}
      {activeView === 'game' && (
        <GameHUD
          snapshot={snapshot}
          bestKlasik={persisted.bestKlasik}
          bestWaktu={persisted.bestWaktu}
          onStart={handleStartGame}
          onSelectMode={handleSelectMode}
          onTogglePause={handleTogglePause}
          onOpenCharacter={() => handleChangeView('character')}
          onDrop={handleDrop}
        />
      )}

      {activeView === 'character' && (
        <>
          <div className="pointer-events-none fixed top-16 sm:top-[72px] left-1/2 -translate-x-1/2 z-10 text-center px-4">
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-[0.03em] text-[#f5f0e6]">
              Atelier Karakter
            </h1>
          </div>
          <CharacterDock
            config={persisted.character}
            onChange={handleCharacterChange}
            onRandomize={handleRandomizeCharacter}
            onReset={handleResetCharacter}
            onCameraPreset={handleCameraPreset}
          />
        </>
      )}

      {activeView === 'collection' && (
        <>
          <div className="pointer-events-none fixed top-16 sm:top-[72px] left-1/2 -translate-x-1/2 z-10 text-center px-4">
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-[0.03em] text-[#f5f0e6]">
              Koleksi &amp; Misi Menara
            </h1>
          </div>
          <CollectionSheet
            coins={persisted.coins}
            unlockedFinishes={persisted.unlockedFinishes}
            activeFinish={persisted.activeFinish}
            lightingMood={persisted.lightingMood}
            missions={missions}
            onSelectFinish={handleSelectFinish}
            onUnlockFinish={handleUnlockFinish}
            onSelectMood={handleSelectMood}
            onClaimMission={handleClaimMission}
          />
        </>
      )}

      {/* Subtle transient confirmation toast */}
      {toast && (
        <div
          role="status"
          className="pointer-events-none fixed top-16 right-4 sm:right-7 z-40 px-3.5 py-2 rounded-lg bg-[#161a22]/95 border border-[#d4af63]/45 text-xs font-medium text-[#f4efe4] shadow-lg"
        >
          {toast}
        </div>
      )}
    </main>
  );
}
