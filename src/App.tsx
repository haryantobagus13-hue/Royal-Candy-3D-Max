import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {GameHUD} from './components/GameHUD';
import {SagaMapScreen} from './components/SagaMapScreen';
import {
  DailyWheelModal,
  GameOverModal,
  IOSInstallGuideModal,
  PauseModal,
  ShopModal,
  VictoryModal,
} from './components/StatusModals';
import {TitleScreen} from './components/TitleScreen';
import {getLevelDef, LEVELS} from './data/levels';
import {usePWAInstall} from './hooks/usePWAInstall';
import {CandyWorldEngine} from './three/candyEngine';
import {
  AppScreen,
  BoardThemeId,
  BoosterId,
  DailyPrize,
  GameHudSnapshot,
  LevelDef,
  PersistedProgress,
} from './types/candy';
import {candyAudio} from './utils/audio';
import {loadProgress, saveProgress, totalStarsEarned} from './utils/storage';

const INITIAL_LEVEL = LEVELS[0];

const INITIAL_SNAPSHOT: GameHudSnapshot = {
  levelId: INITIAL_LEVEL.id,
  levelTitle: INITIAL_LEVEL.title,
  worldName: INITIAL_LEVEL.worldName,
  score: 0,
  movesLeft: INITIAL_LEVEL.moves,
  maxMoves: INITIAL_LEVEL.moves,
  starsEarned: 0,
  starThresholds: INITIAL_LEVEL.starThresholds,
  objectives: INITIAL_LEVEL.objectives.map((objective) => ({
    objective,
    current: 0,
    target: objective.target,
    completed: false,
  })),
  combo: 0,
  maxComboRun: 0,
  activeBooster: null,
  busy: false,
  calloutText: null,
  calloutKey: 0,
  rewardCoinsEarned: 0,
  isNewBest: false,
  extraMovesUsed: false,
  cursor: null,
  selected: null,
};

function hasAutostartParam(): boolean {
  if (typeof window === 'undefined') return false;
  return new URLSearchParams(window.location.search).get('autostart') === '1';
}

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<CandyWorldEngine | null>(null);

  const [progress, setProgress] = useState<PersistedProgress>(() => loadProgress());
  const [screen, setScreen] = useState<AppScreen>(() => (hasAutostartParam() ? 'playing' : 'title'));
  const [selectedLevelId, setSelectedLevelId] = useState<number>(() => {
    const p = loadProgress();
    return hasAutostartParam() ? 1 : Math.min(LEVELS.length, p.highestUnlockedLevel);
  });
  const [snapshot, setSnapshot] = useState<GameHudSnapshot>(INITIAL_SNAPSHOT);
  const [showShop, setShowShop] = useState(false);
  const [showWheel, setShowWheel] = useState(false);
  const [showIOSGuide, setShowIOSGuide] = useState(false);
  const [webglLost, setWebglLost] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const {isInstallable, isInstalled, isIOS, install} = usePWAInstall();

  const selectedLevel = useMemo(() => getLevelDef(selectedLevelId), [selectedLevelId]);
  const totalStars = useMemo(() => totalStarsEarned(progress), [progress]);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2400);
  }, []);

  // Mirror screen state to body[data-state]
  useEffect(() => {
    document.body.dataset.state = screen;
  }, [screen]);

  // Persist progress & mute sync
  useEffect(() => {
    saveProgress(progress);
    candyAudio.setMuted(progress.muted);
  }, [progress]);

  const progressRef = useRef(progress);
  progressRef.current = progress;
  const toastRef = useRef(showToast);
  toastRef.current = showToast;

  // Mount Three.js CandyWorldEngine once
  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;
    const init = progressRef.current;
    const startAutostart = hasAutostartParam();
    const initLevel = startAutostart ? LEVELS[0] : getLevelDef(Math.min(LEVELS.length, init.highestUnlockedLevel));
    candyAudio.setMuted(init.muted);

    let engine: CandyWorldEngine | null = null;
    try {
      engine = new CandyWorldEngine(el, initLevel, init.activeTheme, init.cameraAngle, {
        onSnapshot: (snap) => setSnapshot(snap),
        onConsumeBooster: (id) => {
          setProgress((prev) => ({
            ...prev,
            boosters: {
              ...prev.boosters,
              [id]: Math.max(0, (prev.boosters[id] ?? 0) - 1),
            },
          }));
        },
        onToast: (m) => toastRef.current(m),
        onVictory: ({levelId, score, stars, rewardCoins, maxCombo, cleared}) => {
          setScreen('victory');
          setProgress((prev) => {
            const prevStars = prev.levelStars[levelId] ?? 0;
            const prevBest = prev.levelBestScores[levelId] ?? 0;
            return {
              ...prev,
              coins: prev.coins + rewardCoins,
              highestUnlockedLevel: Math.min(LEVELS.length, Math.max(prev.highestUnlockedLevel, levelId + 1)),
              levelStars: {...prev.levelStars, [levelId]: Math.max(prevStars, stars)},
              levelBestScores: {...prev.levelBestScores, [levelId]: Math.max(prevBest, score)},
              totalCandiesCleared: prev.totalCandiesCleared + cleared,
              bestCombo: Math.max(prev.bestCombo, maxCombo),
            };
          });
        },
        onGameOver: ({score, maxCombo, cleared}) => {
          setScreen('gameover');
          setProgress((prev) => ({
            ...prev,
            hearts: Math.max(0, prev.hearts - 1),
            lastHeartRegenAt: prev.hearts >= prev.maxHearts ? Date.now() : prev.lastHeartRegenAt,
            totalCandiesCleared: prev.totalCandiesCleared + cleared,
            bestCombo: Math.max(prev.bestCombo, maxCombo),
            levelBestScores: {
              ...prev.levelBestScores,
              [initLevel.id]: Math.max(prev.levelBestScores[initLevel.id] ?? 0, score),
            },
          }));
        },
        onWebGLContextLost: () => setWebglLost(true),
      });
      engine.setScreen(startAutostart ? 'playing' : 'title');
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

  const launchLevel = useCallback((level: LevelDef) => {
    candyAudio.playClick();
    setSelectedLevelId(level.id);
    setShowShop(false);
    setShowWheel(false);
    (document.activeElement as HTMLElement | null)?.blur?.();
    const prevBest = progressRef.current.levelBestScores[level.id] ?? 0;
    engineRef.current?.loadLevel(level, prevBest, false);
    setScreen('playing');
  }, []);

  const handleStartFromTitle = useCallback(() => {
    const lv = getLevelDef(Math.min(LEVELS.length, progressRef.current.highestUnlockedLevel));
    launchLevel(lv);
  }, [launchLevel]);

  const handleTogglePause = useCallback(() => {
    candyAudio.playClick();
    setScreen((prev) => {
      if (prev === 'playing') {
        engineRef.current?.setScreen('paused');
        return 'paused';
      }
      if (prev === 'paused') {
        engineRef.current?.setScreen('playing');
        return 'playing';
      }
      return prev;
    });
  }, []);

  // Global keyboard shortcuts for Title / Pause / Modals
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (showShop || showWheel || showIOSGuide) {
        if (e.code === 'Escape') {
          setShowShop(false);
          setShowWheel(false);
          setShowIOSGuide(false);
        }
        return;
      }
      if (screen === 'title' && (e.code === 'Enter' || e.code === 'Space')) {
        e.preventDefault();
        handleStartFromTitle();
        return;
      }
      if ((screen === 'playing' || screen === 'paused') && (e.code === 'Escape' || e.code === 'KeyP')) {
        e.preventDefault();
        handleTogglePause();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [screen, showShop, showWheel, showIOSGuide, handleStartFromTitle, handleTogglePause]);

  const handleOpenMap = useCallback(() => {
    candyAudio.playClick();
    setShowShop(false);
    setShowWheel(false);
    engineRef.current?.setScreen('map');
    setScreen('map');
  }, []);

  const handleBackTitle = useCallback(() => {
    candyAudio.playClick();
    engineRef.current?.setScreen('title');
    setScreen('title');
  }, []);

  const handleToggleMute = useCallback(() => {
    setProgress((prev) => {
      const next = !prev.muted;
      candyAudio.setMuted(next);
      if (!next) candyAudio.playClick();
      return {...prev, muted: next};
    });
  }, []);

  const handleToggleCamera = useCallback(() => {
    candyAudio.playClick();
    setProgress((prev) => {
      const next = prev.cameraAngle === 'classic' ? 'tilt' : 'classic';
      engineRef.current?.setCameraAngle(next);
      showToast(next === 'tilt' ? 'Kamera Miring 3D' : 'Kamera Klasik');
      return {...prev, cameraAngle: next};
    });
  }, [showToast]);

  const handleSelectBooster = useCallback((id: BoosterId) => {
    engineRef.current?.setActiveBooster(id);
  }, []);

  const handleBuyBooster = useCallback(
    (id: BoosterId, price: number) => {
      setProgress((prev) => {
        if (prev.coins < price) return prev;
        candyAudio.playBooster();
        return {
          ...prev,
          coins: prev.coins - price,
          boosters: {...prev.boosters, [id]: (prev.boosters[id] ?? 0) + 1},
        };
      });
      showToast('Booster ditambahkan!');
    },
    [showToast],
  );

  const handleBuyHeartRefill = useCallback(() => {
    setProgress((prev) => {
      if (prev.coins < 100 || prev.hearts >= prev.maxHearts) return prev;
      candyAudio.playBooster();
      return {...prev, coins: prev.coins - 100, hearts: prev.maxHearts, lastHeartRegenAt: Date.now()};
    });
    showToast('Nyawa kembali penuh!');
  }, [showToast]);

  const handleSelectOrBuyTheme = useCallback(
    (id: BoardThemeId, price: number) => {
      setProgress((prev) => {
        const owned = prev.unlockedThemes.includes(id);
        if (!owned && prev.coins < price) return prev;
        candyAudio.playBooster();
        engineRef.current?.applyTheme(id);
        return {
          ...prev,
          coins: owned ? prev.coins : prev.coins - price,
          unlockedThemes: owned ? prev.unlockedThemes : [...prev.unlockedThemes, id],
          activeTheme: id,
        };
      });
      showToast('Tema papan 3D diterapkan!');
    },
    [showToast],
  );

  const handleClaimWheelPrize = useCallback(
    (prize: DailyPrize) => {
      setProgress((prev) => {
        const next: PersistedProgress = {...prev, lastDailySpinAt: Date.now()};
        if (prize.kind === 'coins') next.coins += prize.amount;
        else if (prize.kind === 'hearts') next.hearts = next.maxHearts;
        else if (prize.kind === 'booster' && prize.boosterId) {
          next.boosters = {
            ...next.boosters,
            [prize.boosterId]: (next.boosters[prize.boosterId] ?? 0) + prize.amount,
          };
        }
        return next;
      });
      showToast(`Hadiah diterima: ${prize.label}`);
    },
    [showToast],
  );

  const handleBuyExtraMoves = useCallback(() => {
    if (progressRef.current.coins < 150) return;
    setProgress((prev) => ({...prev, coins: prev.coins - 150}));
    engineRef.current?.grantExtraMoves(5);
    setScreen('playing');
  }, []);

  const handleInstallPWA = useCallback(async () => {
    candyAudio.playClick();
    if (isInstallable) {
      await install();
    } else if (isIOS) {
      setShowIOSGuide(true);
    }
  }, [isInstallable, isIOS, install]);

  return (
    <main className="relative h-full w-full overflow-hidden bg-[#210b33]">
      {/* Dedicated isolated WebGL canvas container */}
      <div
        ref={mountRef}
        data-testid="candy-webgl-canvas"
        className="absolute inset-0 h-full w-full"
      />

      {webglLost && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#210b33] p-6 text-center">
          <div className="candy-surface max-w-sm rounded-3xl p-6">
            <h1 className="font-display text-2xl font-bold text-[#fff8ef]">Grafis 3D Terhenti</h1>
            <p className="mt-2 text-sm text-[#e8d5ed]">
              Muat ulang halaman untuk melanjutkan Candy World Saga 3D Premium Max.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="candy-cta-gold mt-4 rounded-2xl px-6 py-2.5 text-sm font-bold"
            >
              Muat Ulang
            </button>
          </div>
        </div>
      )}

      {/* Title Screen */}
      {screen === 'title' && (
        <TitleScreen
          highestUnlockedLevel={progress.highestUnlockedLevel}
          totalStars={totalStars}
          coins={progress.coins}
          canInstallPWA={isInstallable}
          isIOS={isIOS}
          isInstalled={isInstalled}
          onStartPlay={handleStartFromTitle}
          onOpenMap={handleOpenMap}
          onOpenShop={() => {
            candyAudio.playClick();
            setShowShop(true);
          }}
          onInstallPWA={handleInstallPWA}
        />
      )}

      {/* Saga World Map */}
      {screen === 'map' && (
        <SagaMapScreen
          progress={progress}
          selectedLevel={selectedLevel}
          canInstallPWA={isInstallable}
          isIOS={isIOS}
          isInstalled={isInstalled}
          onSelectLevel={(lv) => {
            candyAudio.playClick();
            setSelectedLevelId(lv.id);
          }}
          onLaunchLevel={launchLevel}
          onBackTitle={handleBackTitle}
          onOpenShop={() => {
            candyAudio.playClick();
            setShowShop(true);
          }}
          onOpenWheel={() => {
            candyAudio.playClick();
            setShowWheel(true);
          }}
          onInstallPWA={handleInstallPWA}
        />
      )}

      {/* Playing HUD */}
      {(screen === 'playing' || screen === 'paused' || screen === 'victory' || screen === 'gameover') && (
        <GameHUD
          snapshot={snapshot}
          boosters={progress.boosters}
          muted={progress.muted}
          cameraAngle={progress.cameraAngle}
          onSelectBooster={handleSelectBooster}
          onToggleMute={handleToggleMute}
          onTogglePause={handleTogglePause}
          onRestart={() => launchLevel(getLevelDef(snapshot.levelId))}
          onToggleCamera={handleToggleCamera}
          onOpenShop={() => {
            candyAudio.playClick();
            setShowShop(true);
          }}
        />
      )}

      {/* Status Modals */}
      {screen === 'paused' && (
        <PauseModal
          snapshot={snapshot}
          onResume={() => {
            candyAudio.playClick();
            engineRef.current?.setScreen('playing');
            setScreen('playing');
          }}
          onRestart={() => launchLevel(getLevelDef(snapshot.levelId))}
          onOpenMap={handleOpenMap}
          onOpenTitle={handleBackTitle}
        />
      )}

      {screen === 'victory' && (
        <VictoryModal
          snapshot={snapshot}
          onNextLevel={() => launchLevel(getLevelDef(Math.min(LEVELS.length, snapshot.levelId + 1)))}
          onReplay={() => launchLevel(getLevelDef(snapshot.levelId))}
          onOpenMap={handleOpenMap}
        />
      )}

      {screen === 'gameover' && (
        <GameOverModal
          snapshot={snapshot}
          coins={progress.coins}
          onBuyExtraMoves={handleBuyExtraMoves}
          onRetry={() => launchLevel(getLevelDef(snapshot.levelId))}
          onOpenMap={handleOpenMap}
        />
      )}

      {showShop && (
        <ShopModal
          progress={progress}
          onClose={() => setShowShop(false)}
          onBuyBooster={handleBuyBooster}
          onBuyHeartRefill={handleBuyHeartRefill}
          onSelectOrBuyTheme={handleSelectOrBuyTheme}
        />
      )}

      {showWheel && (
        <DailyWheelModal
          progress={progress}
          onClose={() => setShowWheel(false)}
          onClaimPrize={handleClaimWheelPrize}
        />
      )}

      {showIOSGuide && <IOSInstallGuideModal onClose={() => setShowIOSGuide(false)} />}

      {/* Subtle Toast */}
      {toast && (
        <div className="pointer-events-none fixed left-1/2 top-20 z-50 -translate-x-1/2 rounded-xl border border-[#f5c451]/50 bg-[#2a0c38]/95 px-4 py-2 text-xs font-semibold text-[#ffe8a3] shadow-xl">
          {toast}
        </div>
      )}
    </main>
  );
}
