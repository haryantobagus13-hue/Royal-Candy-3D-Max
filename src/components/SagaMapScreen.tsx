import {ArrowLeft, Coins, Download, Gift, Heart, Lock, Play, ShoppingBag, Star} from 'lucide-react';
import {LEVELS} from '../data/levels';
import {LevelDef, PersistedProgress} from '../types/candy';
import {canSpinDaily, formatMsCountdown, HEART_REGEN_MS, totalStarsEarned} from '../utils/storage';
import {BrandLogoLockup} from './BrandLogo';
import {useEffect, useState} from 'react';

interface SagaMapScreenProps {
  progress: PersistedProgress;
  selectedLevel: LevelDef;
  canInstallPWA: boolean;
  isIOS: boolean;
  isInstalled: boolean;
  onSelectLevel: (level: LevelDef) => void;
  onLaunchLevel: (level: LevelDef) => void;
  onBackTitle: () => void;
  onOpenShop: () => void;
  onOpenWheel: () => void;
  onInstallPWA: () => void;
}

const WORLD_ACCENTS: Record<1 | 2 | 3, {bg: string; label: string}> = {
  1: {bg: '#e11d48', label: 'Dunia 1 · Lembah Makaron'},
  2: {bg: '#d97706', label: 'Dunia 2 · Bukit Karamel'},
  3: {bg: '#7c3aed', label: 'Dunia 3 · Istana Kristal'},
};

export function SagaMapScreen({
  progress,
  selectedLevel,
  canInstallPWA,
  isIOS,
  isInstalled,
  onSelectLevel,
  onLaunchLevel,
  onBackTitle,
  onOpenShop,
  onOpenWheel,
  onInstallPWA,
}: SagaMapScreenProps) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const t = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, []);

  const stars = totalStarsEarned(progress);
  const wheelReady = canSpinDaily(progress, now);
  const nextHeartMs =
    progress.hearts < progress.maxHearts
      ? Math.max(0, HEART_REGEN_MS - (now - progress.lastHeartRegenAt))
      : 0;

  // Build SVG connecting path across level nodes
  const pathD = LEVELS.map((lv, i) => {
    const cmd = i === 0 ? 'M' : 'L';
    return `${cmd} ${lv.mapPos.x} ${lv.mapPos.y}`;
  }).join(' ');

  return (
    <div className="fixed inset-0 z-30 flex flex-col" style={{background: 'radial-gradient(circle at 50% 25%, #5a226a 0%, #2d103d 55%, #190726 100%)'}}>
      {/* Top Bar */}
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[#f5c451]/30 bg-[#230b32]/95 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBackTitle}
            aria-label="Kembali ke layar utama"
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#f5c451]/40 bg-[#40184e] text-[#fff8ef] hover:bg-[#522063]"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <BrandLogoLockup compact />
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:gap-4 text-xs sm:text-sm font-semibold tabular-nums">
          <div className="flex items-center gap-1.5 text-[#ff8fa3]">
            <Heart className="h-4 w-4 fill-current" />
            <span>{progress.hearts}/{progress.maxHearts}</span>
            {nextHeartMs > 0 && (
              <span className="font-mono text-[11px] text-[#ffe1a6]">{formatMsCountdown(nextHeartMs)}</span>
            )}
          </div>
          <span aria-hidden="true" className="text-white/25">·</span>
          <div className="flex items-center gap-1.5 text-[#ffd15c]">
            <Star className="h-4 w-4 fill-current" />
            <span>{stars}/36</span>
          </div>
          <span aria-hidden="true" className="text-white/25">·</span>
          <div className="flex items-center gap-1.5 text-[#ffe7a3]">
            <Coins className="h-4 w-4" />
            <span>{progress.coins.toLocaleString('id-ID')}</span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenWheel}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold whitespace-nowrap shrink-0 transition ${
              wheelReady
                ? 'candy-cta-gold'
                : 'border border-[#f5c451]/35 bg-[#3c154a] text-[#fff8ef]/80'
            }`}
          >
            <Gift className="h-3.5 w-3.5" />
            {wheelReady ? 'Putar Hadiah!' : 'Roda Harian'}
          </button>
          <button
            type="button"
            onClick={onOpenShop}
            className="candy-cta-berry inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold whitespace-nowrap shrink-0"
          >
            <ShoppingBag className="h-3.5 w-3.5 text-[#f5c451]" />
            Toko
          </button>
          {!isInstalled && (canInstallPWA || isIOS) && (
            <button
              type="button"
              onClick={onInstallPWA}
              aria-label="Pasang APK"
              className="hidden sm:inline-flex items-center gap-1.5 rounded-xl border border-[#f5c451]/45 bg-[#361342] px-3 py-2 text-xs font-semibold text-[#ffe082] hover:bg-[#491958] whitespace-nowrap shrink-0"
            >
              <Download className="h-3.5 w-3.5" />
              Pasang APK
            </button>
          )}
        </div>
      </header>

      {/* Main Split: Saga Path Map + Selected Level Card */}
      <div className="grid flex-1 grid-cols-1 gap-4 overflow-hidden p-4 sm:p-6 lg:grid-cols-[1fr_340px]">
        {/* Interactive Saga Winding Path */}
        <div className="relative overflow-y-auto no-scrollbar rounded-3xl border border-[#f5c451]/30 bg-[#2d103b]/85 p-4 shadow-inner">
          <div className="relative mx-auto h-[580px] w-full max-w-3xl sm:h-[640px]">
            {/* World region horizontal bands */}
            <div className="pointer-events-none absolute inset-x-0 top-[2%] rounded-2xl border border-purple-400/20 bg-purple-900/25 px-3 py-1.5 text-[11px] font-bold tracking-wider text-purple-200">
              {WORLD_ACCENTS[3].label}
            </div>
            <div className="pointer-events-none absolute inset-x-0 top-[33%] rounded-2xl border border-amber-400/20 bg-amber-900/20 px-3 py-1.5 text-[11px] font-bold tracking-wider text-amber-200">
              {WORLD_ACCENTS[2].label}
            </div>
            <div className="pointer-events-none absolute inset-x-0 top-[66%] rounded-2xl border border-rose-400/20 bg-rose-900/20 px-3 py-1.5 text-[11px] font-bold tracking-wider text-rose-200">
              {WORLD_ACCENTS[1].label}
            </div>

            <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="pointer-events-none absolute inset-0 h-full w-full">
              <path
                d={pathD}
                fill="none"
                stroke="#f5c451"
                strokeWidth="1.4"
                strokeDasharray="2.5 2"
                strokeLinecap="round"
                opacity="0.7"
              />
            </svg>

            {LEVELS.map((lv) => {
              const unlocked = lv.id <= progress.highestUnlockedLevel;
              const lvStars = progress.levelStars[lv.id] ?? 0;
              const isSelected = selectedLevel.id === lv.id;

              return (
                <button
                  key={lv.id}
                  type="button"
                  disabled={!unlocked}
                  onClick={() => onSelectLevel(lv)}
                  style={{left: `${lv.mapPos.x}%`, top: `${lv.mapPos.y}%`, transform: 'translate(-50%, -50%)'}}
                  aria-label={`Level ${lv.id}: ${lv.title}${unlocked ? '' : ' (Terkunci)'}`}
                  className={`absolute flex h-12 w-12 sm:h-14 sm:w-14 flex-col items-center justify-center rounded-full border-2 transition-all ${
                    !unlocked
                      ? 'cursor-not-allowed border-white/20 bg-[#2a1536] text-white/40'
                      : isSelected
                      ? 'scale-110 border-[#fff8d6] bg-[#e11d48] text-white shadow-[0_0_0_5px_rgba(245,196,81,0.45),0_10px_22px_rgba(0,0,0,0.5)]'
                      : 'border-[#f5c451] bg-[#642068] text-[#fff8ef] hover:scale-105 hover:bg-[#822784]'
                  }`}
                >
                  {unlocked ? (
                    <>
                      <span className="font-display text-base sm:text-lg font-bold leading-none tabular-nums">
                        {lv.id}
                      </span>
                      <span className="mt-0.5 flex gap-0.5">
                        {[1, 2, 3].map((idx) => (
                          <Star
                            key={idx}
                            className={`h-2.5 w-2.5 ${
                              idx <= lvStars
                                ? 'fill-[#ffd15c] text-[#ffd15c]'
                                : 'fill-transparent text-white/40'
                            }`}
                          />
                        ))}
                      </span>
                    </>
                  ) : (
                    <Lock className="h-4 w-4" />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Selected Level Preview Panel */}
        <aside className="candy-surface flex flex-col justify-between rounded-3xl p-5 sm:p-6">
          <div>
            <div className="text-xs font-semibold tracking-wider text-[#f5c451]">
              {selectedLevel.worldName} · Level {selectedLevel.id}
            </div>
            <h2 className="mt-1 font-display text-2xl font-bold text-[#fff8ef]">
              {selectedLevel.title}
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-[#ecdcf0]">
              {selectedLevel.subtitle}
            </p>

            {/* Star Score Targets */}
            <div className="mt-5 flex items-center justify-between border-y border-white/10 py-3 text-xs tabular-nums">
              {[0, 1, 2].map((i) => {
                const earned = (progress.levelStars[selectedLevel.id] ?? 0) > i;
                return (
                  <div key={i} className="flex flex-col items-center gap-1">
                    <Star
                      className={`h-5 w-5 ${
                        earned ? 'fill-[#ffd15c] text-[#ffd15c]' : 'fill-transparent text-white/30'
                      }`}
                    />
                    <span className="font-mono text-[11px] text-[#f5e6d5]">
                      {selectedLevel.starThresholds[i].toLocaleString('id-ID')}
                    </span>
                  </div>
                );
              })}
            </div>

            {/* Objectives List */}
            <div className="mt-5">
              <div className="text-xs font-semibold text-[#ffe29e]">Target Misi</div>
              <ul className="mt-2.5 space-y-2 text-sm text-[#fff8ef]">
                {selectedLevel.objectives.map((obj, idx) => (
                  <li key={idx} className="flex items-center justify-between border-b border-white/10 pb-1.5 tabular-nums">
                    <span>
                      {obj.kind === 'score' && 'Capai Skor'}
                      {obj.kind === 'jelly' && 'Bersihkan Jeli'}
                      {obj.kind === 'frosting' && 'Hancurkan Krim Gula'}
                      {obj.kind === 'ingredient' && 'Turunkan Mahkota'}
                      {obj.kind === 'collect' && `Kumpulkan ${obj.color === 'ruby' ? 'Stroberi' : obj.color === 'amber' ? 'Lemon' : obj.color === 'emerald' ? 'Mint' : obj.color === 'sapphire' ? 'Bluberi' : obj.color === 'amethyst' ? 'Anggur' : 'Persik'}`}
                    </span>
                    <span className="font-mono font-bold text-[#ffd15c]">
                      {obj.target.toLocaleString('id-ID')}
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-4 flex items-center justify-between text-xs text-[#e3cee8] tabular-nums">
              <span>Batas Langkah: <strong className="text-white">{selectedLevel.moves}</strong></span>
              <span>Hadiah: <strong className="text-[#ffd15c]">{selectedLevel.rewardCoins} Koin</strong></span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onLaunchLevel(selectedLevel)}
            disabled={progress.hearts <= 0}
            className="candy-cta-gold mt-6 inline-flex w-full items-center justify-center gap-2 rounded-2xl px-6 py-3.5 font-display text-lg font-bold transition-all disabled:opacity-50"
          >
            <Play className="h-5 w-5 fill-current" />
            {progress.hearts > 0 ? `Main Level ${selectedLevel.id}` : 'Nyawa Habis (Isi di Toko)'}
          </button>
        </aside>
      </div>
    </div>
  );
}
