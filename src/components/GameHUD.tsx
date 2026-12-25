import {
  Camera,
  Crown,
  Hammer,
  Pause,
  RotateCcw,
  Shuffle,
  Sparkles,
  Star,
  Volume2,
  VolumeX,
  ArrowLeftRight,
} from 'lucide-react';
import {BOOSTER_DEFS, CANDY_META} from '../data/levels';
import {BoosterId, CameraAngleId, GameHudSnapshot} from '../types/candy';

interface GameHUDProps {
  snapshot: GameHudSnapshot;
  boosters: Record<BoosterId, number>;
  muted: boolean;
  cameraAngle: CameraAngleId;
  onSelectBooster: (id: BoosterId) => void;
  onToggleMute: () => void;
  onTogglePause: () => void;
  onRestart: () => void;
  onToggleCamera: () => void;
  onOpenShop: () => void;
}

function BoosterIcon({id}: {id: BoosterId}) {
  if (id === 'hammer') return <Hammer className="h-4 w-4" />;
  if (id === 'shuffle') return <Shuffle className="h-4 w-4" />;
  if (id === 'free-swap') return <ArrowLeftRight className="h-4 w-4" />;
  return <Sparkles className="h-4 w-4" />;
}

export function GameHUD({
  snapshot,
  boosters,
  muted,
  cameraAngle,
  onSelectBooster,
  onToggleMute,
  onTogglePause,
  onRestart,
  onToggleCamera,
  onOpenShop,
}: GameHUDProps) {
  const maxThreshold = snapshot.starThresholds[2];
  const scorePct = Math.min(100, Math.round((snapshot.score / Math.max(1, maxThreshold)) * 100));

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-2.5 sm:p-4">
      {/* Top Perimeter Compact HUD Strip */}
      <div className="pointer-events-auto mx-auto flex w-full max-w-[960px] flex-wrap items-center justify-between gap-2 rounded-2xl px-3 py-2 sm:px-4 sm:py-2.5 candy-surface">
        {/* Level + Moves Hero */}
        <div className="flex items-center gap-3">
          <div className="flex flex-col leading-none">
            <span className="text-[10px] font-semibold tracking-wider text-[#f5c451]">
              LEVEL {snapshot.levelId}
            </span>
            <span className="mt-0.5 font-display text-2xl sm:text-3xl font-bold leading-none tabular-nums text-[#fff8ef]">
              {snapshot.movesLeft}
            </span>
            <span className="text-[9px] font-medium tracking-wider text-[#e5cfe8]">
              LANGKAH
            </span>
          </div>

          <div className="h-9 w-px bg-white/15" aria-hidden="true" />

          {/* Score + 3-Star Bar */}
          <div className="flex min-w-[110px] flex-col sm:min-w-[155px]">
            <div className="flex items-baseline justify-between gap-2 leading-none">
              <span className="text-[10px] font-semibold tracking-wider text-[#e5cfe8]">SKOR</span>
              <span
                className="font-mono text-base sm:text-lg font-bold tabular-nums text-[#ffe38a]"
                aria-label={`Skor ${snapshot.score}`}
              >
                {snapshot.score.toLocaleString('id-ID')}
              </span>
            </div>
            <div className="relative mt-1.5 h-2.5 w-full overflow-hidden rounded-full bg-[#1a0724]">
              <div
                className="h-full rounded-full transition-all duration-200"
                style={{
                  width: `${scorePct}%`,
                  background: 'linear-gradient(90deg, #e11d48 0%, #f59e0b 55%, #ffe066 100%)',
                }}
              />
            </div>
            <div className="mt-1 flex items-center justify-end gap-1">
              {[1, 2, 3].map((s) => (
                <Star
                  key={s}
                  className={`h-3 w-3 ${
                    s <= snapshot.starsEarned
                      ? 'fill-[#ffd15c] text-[#ffd15c]'
                      : 'fill-transparent text-white/30'
                  }`}
                />
              ))}
            </div>
          </div>
        </div>

        {/* Live Objectives Readout */}
        <div className="flex flex-wrap items-center gap-2.5 sm:gap-3.5 text-xs font-semibold tabular-nums">
          {snapshot.objectives.map((op, i) => {
            const label =
              op.objective.kind === 'score'
                ? 'Skor'
                : op.objective.kind === 'jelly'
                ? 'Jeli'
                : op.objective.kind === 'frosting'
                ? 'Krim'
                : op.objective.kind === 'ingredient'
                ? 'Mahkota'
                : CANDY_META[op.objective.color].label.split(' ')[0];
            const dotColor =
              op.objective.kind === 'collect'
                ? CANDY_META[op.objective.color].hex
                : op.objective.kind === 'jelly'
                ? '#38bdf8'
                : op.objective.kind === 'frosting'
                ? '#fff3e8'
                : '#f5c451';

            return (
              <div
                key={i}
                className={`flex items-center gap-1.5 ${
                  op.completed ? 'text-[#6ee7b7]' : 'text-[#fff8ef]'
                }`}
              >
                {op.objective.kind === 'ingredient' ? (
                  <Crown className="h-3.5 w-3.5 text-[#ffd15c]" />
                ) : (
                  <span
                    className="inline-block h-2.5 w-2.5 rounded-full border border-white/50"
                    style={{backgroundColor: dotColor}}
                    aria-hidden="true"
                  />
                )}
                <span>{label}</span>
                <span className="font-mono text-[#ffe38a]">
                  {op.current}/{op.target}
                </span>
              </div>
            );
          })}
        </div>

        {/* Utility Icon Buttons */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleCamera();
            }}
            aria-label={`Sudut kamera: ${cameraAngle === 'classic' ? 'Klasik' : 'Miring 3D'}`}
            title="Ganti sudut kamera 3D"
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/15 bg-[#461b54] text-[#fff8ef] hover:bg-[#5e2470]"
          >
            <Camera className="h-4 w-4" />
          </button>
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleMute();
            }}
            aria-label={muted ? 'Nyalakan suara' : 'Bisukan suara'}
            title={muted ? 'Nyalakan suara' : 'Bisukan suara'}
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/15 bg-[#461b54] text-[#fff8ef] hover:bg-[#5e2470]"
          >
            {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </button>
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onRestart();
            }}
            aria-label="Ulangi level"
            title="Ulangi level"
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/15 bg-[#461b54] text-[#fff8ef] hover:bg-[#5e2470]"
          >
            <RotateCcw className="h-4 w-4" />
          </button>
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onTogglePause();
            }}
            aria-label="Jeda permainan"
            title="Jeda (Esc / P)"
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#f5c451]/45 bg-[#5b226b] text-[#ffe18a] hover:bg-[#722b85]"
          >
            <Pause className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Floating Combo Callout */}
      {snapshot.calloutText && (
        <div
          key={snapshot.calloutKey}
          className="animate-candy-callout pointer-events-none fixed left-1/2 top-[24%] z-30 whitespace-nowrap font-display text-3xl sm:text-5xl font-bold text-[#ffe37a] text-stroke-gold"
        >
          {snapshot.calloutText}
        </div>
      )}

      {/* Bottom Compact 4-Slot Booster Dock */}
      <div className="pointer-events-auto mx-auto flex w-fit max-w-[96vw] flex-col items-center gap-1.5">
        {snapshot.activeBooster && (
          <div className="rounded-lg bg-[#2a0c35]/95 px-3 py-1 text-xs font-semibold text-[#ffe078] border border-[#f5c451]/40">
            {snapshot.activeBooster === 'hammer' && 'Klik permen atau blok krim di papan untuk menghancurkannya'}
            {snapshot.activeBooster === 'free-swap' && 'Tukar 2 permen bersebelahan mana saja tanpa syarat cocok'}
            {snapshot.activeBooster === 'spawn-bomb' && 'Klik 1 permen normal untuk diubah menjadi Bom Pelangi'}
          </div>
        )}
        <div className="candy-surface flex items-center gap-1.5 sm:gap-2 rounded-2xl px-2.5 py-2">
          {BOOSTER_DEFS.map((b) => {
            const count = boosters[b.id] ?? 0;
            const active = snapshot.activeBooster === b.id;
            return (
              <button
                key={b.id}
                type="button"
                onClick={() => (count > 0 ? onSelectBooster(b.id) : onOpenShop())}
                title={b.shortDesc}
                aria-label={`${b.name} (${count} tersedia)`}
                className={`flex items-center gap-2 rounded-xl border px-2.5 py-2 sm:px-3.5 text-left transition-all whitespace-nowrap shrink-0 ${
                  active
                    ? 'border-[#ffe38a] bg-[#a21caf] text-white scale-[1.03]'
                    : count > 0
                    ? 'border-white/15 bg-[#3e164c] text-[#fff8ef] hover:border-[#f5c451]/60 hover:bg-[#521e63]'
                    : 'border-white/10 bg-[#260e31] text-white/50 hover:text-white/80'
                }`}
              >
                <span
                  className="flex h-7 w-7 items-center justify-center rounded-lg text-white"
                  style={{backgroundColor: b.accent}}
                >
                  <BoosterIcon id={b.id} />
                </span>
                <span className="hidden sm:flex flex-col leading-tight">
                  <span className="text-xs font-bold">{b.name}</span>
                  <span className="font-mono text-[10px] text-[#ffe184] tabular-nums">
                    {count > 0 ? `×${count}` : 'Beli'}
                  </span>
                </span>
                <span className="font-mono text-[11px] font-bold text-[#ffe184] tabular-nums sm:hidden">
                  {count > 0 ? count : '+'}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
