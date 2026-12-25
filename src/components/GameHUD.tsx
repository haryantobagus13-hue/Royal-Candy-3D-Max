import {Pause, Play, RotateCcw, UserCheck} from 'lucide-react';
import {GameMode, GameSnapshot} from '../types/game';

interface GameHUDProps {
  snapshot: GameSnapshot;
  bestKlasik: number;
  bestWaktu: number;
  onStart: (mode?: GameMode) => void;
  onSelectMode: (mode: GameMode) => void;
  onTogglePause: () => void;
  onOpenCharacter: () => void;
  onDrop: () => void;
}

export function GameHUD({
  snapshot,
  bestKlasik,
  bestWaktu,
  onStart,
  onSelectMode,
  onTogglePause,
  onOpenCharacter,
  onDrop,
}: GameHUDProps) {
  const bestForMode = snapshot.mode === 'waktu' ? bestWaktu : bestKlasik;

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between">
      {/* Fullscreen tap area during active gameplay */}
      {snapshot.phase === 'playing' && (
        <div
          className="pointer-events-auto absolute inset-0 z-0 cursor-pointer"
          onPointerDown={(e) => {
            if (e.button !== 0 && e.pointerType === 'mouse') return;
            onDrop();
          }}
          aria-label="Ketuk untuk menjatuhkan balok"
        />
      )}

      {/* Top centered live score readout (unobstructed center viewport) */}
      <div className="relative z-10 flex flex-col items-center pt-16 sm:pt-[72px] px-4">
        {snapshot.phase === 'idle' ? (
          <div className="text-center max-w-md mt-2">
            <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-[0.02em] text-[#f5f0e6] [text-wrap:balance]">
              Menara Presisi &amp; Atelier 3D
            </h1>
            <p className="mt-2 text-sm text-[#c7c1b4]">
              Tumpuk lapisan batu dengan ketepatan tinggi dan rancang karakter pendampingmu.
            </p>
          </div>
        ) : (
          <div className="flex flex-col items-center">
            <div className="font-mono text-5xl sm:text-6xl font-semibold tracking-tight text-[#f5f0e6] tabular-nums leading-none drop-shadow-[0_2px_18px_rgba(0,0,0,0.65)]">
              {snapshot.floors}
            </div>
            <div className="mt-2 flex items-center gap-2.5 text-xs text-[#cdc7ba] tabular-nums">
              <span>Skor {snapshot.score.toLocaleString('id-ID')}</span>
              <span aria-hidden="true">·</span>
              <span>Rekor {bestForMode}</span>
              {snapshot.mode === 'waktu' && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className={snapshot.timeLeft <= 10 ? 'text-[#f08b75] font-semibold' : 'text-[#e6c785]'}>
                    {Math.ceil(snapshot.timeLeft)} dtk
                  </span>
                </>
              )}
              {snapshot.combo >= 2 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-[#e6c785] font-semibold">Kombo ×{snapshot.combo}</span>
                </>
              )}
            </div>

            {/* Pause button pinned subtly below score */}
            {snapshot.phase === 'playing' && (
              <button
                onPointerDown={(e) => e.stopPropagation()}
                onClick={(e) => {
                  e.stopPropagation();
                  onTogglePause();
                }}
                className="pointer-events-auto mt-3 flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#12151c]/82 border border-white/10 text-[12px] text-[#dcd6c9] hover:border-[#d4af63]/60 hover:text-[#f4efe4] transition-colors"
              >
                <Pause className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Jeda</span>
              </button>
            )}
          </div>
        )}

        {/* Transient precision floating feedback */}
        {snapshot.feedbackText && snapshot.phase === 'playing' && (
          <div
            key={snapshot.feedbackKey}
            className="animate-float-feedback pointer-events-none absolute top-[156px] sm:top-[168px] left-1/2 font-mono text-sm sm:text-base font-semibold tracking-[0.14em] text-[#f2d084] whitespace-nowrap drop-shadow-[0_2px_12px_rgba(0,0,0,0.85)]"
          >
            {snapshot.feedbackText}
          </div>
        )}
      </div>

      {/* Bottom anchored controls (never covering central 3D tower!) */}
      <div className="relative z-10 flex flex-col items-center pb-5 sm:pb-7 px-4">
        {snapshot.phase === 'idle' && (
          <div className="pointer-events-auto animate-dock-in w-full max-w-md rounded-2xl bg-[#11141a]/92 border border-white/12 p-4 shadow-[0_18px_48px_rgba(0,0,0,0.45)]">
            {/* Mode Segmented Control */}
            <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[#0a0c10] border border-white/8">
              <button
                onClick={() => onSelectMode('klasik')}
                className={`py-2 text-xs sm:text-sm font-medium rounded-lg whitespace-nowrap transition-colors ${
                  snapshot.mode === 'klasik'
                    ? 'bg-[#202530] text-[#f4efe4]'
                    : 'text-[#9e988c] hover:text-[#f4efe4]'
                }`}
              >
                Klasik · Rekor {bestKlasik}
              </button>
              <button
                onClick={() => onSelectMode('waktu')}
                className={`py-2 text-xs sm:text-sm font-medium rounded-lg whitespace-nowrap transition-colors ${
                  snapshot.mode === 'waktu'
                    ? 'bg-[#202530] text-[#f4efe4]'
                    : 'text-[#9e988c] hover:text-[#f4efe4]'
                }`}
              >
                Waktu 60d · Rekor {bestWaktu}
              </button>
            </div>

            <div className="mt-3 flex items-center gap-2.5">
              <button
                onClick={() => onStart()}
                className="flex-1 flex items-center justify-center gap-2 py-3 px-5 rounded-xl bg-[#d4af63] text-[#111318] text-sm font-semibold whitespace-nowrap hover:bg-[#e5c57f] active:scale-[0.98] transition-all"
              >
                <Play className="w-4 h-4 fill-current" aria-hidden="true" />
                <span>Mulai Bermain</span>
              </button>
              <button
                onClick={onOpenCharacter}
                className="flex items-center justify-center gap-1.5 py-3 px-4 rounded-xl bg-[#1b1f28] border border-white/10 text-[#ebe5d9] text-sm font-medium whitespace-nowrap hover:border-[#d4af63]/60 transition-colors"
                title="Ubah gaya rambut, pakaian, dan aksesori karakter"
              >
                <UserCheck className="w-4 h-4" aria-hidden="true" />
                <span>Karakter</span>
              </button>
            </div>

            <p className="mt-2.5 text-center text-[11px] text-[#9b9588]">
              Ketuk layar atau tekan Spasi saat balok sejajar dengan menara
            </p>
          </div>
        )}

        {snapshot.phase === 'playing' && (
          <div className="text-[12px] text-[#b8b2a5] tracking-wide">
            Ketuk di mana saja atau tekan Spasi
          </div>
        )}

        {snapshot.phase === 'paused' && (
          <div className="pointer-events-auto animate-dock-in w-full max-w-sm rounded-2xl bg-[#11141a]/94 border border-white/12 p-5 text-center shadow-[0_20px_54px_rgba(0,0,0,0.55)]">
            <h2 className="font-display text-3xl font-bold text-[#f4efe4]">Permainan Dijeda</h2>
            <p className="mt-1 text-xs text-[#b5afa2] tabular-nums">
              Lantai {snapshot.floors} · Skor {snapshot.score.toLocaleString('id-ID')}
            </p>
            <div className="mt-4 flex items-center gap-2.5">
              <button
                onClick={onTogglePause}
                className="flex-1 py-2.5 px-4 rounded-xl bg-[#d4af63] text-[#111318] text-sm font-semibold hover:bg-[#e5c57f] transition-colors"
              >
                Lanjutkan
              </button>
              <button
                onClick={() => onStart()}
                className="py-2.5 px-4 rounded-xl bg-[#1b1f28] border border-white/10 text-[#ebe5d9] text-sm font-medium hover:border-white/25 transition-colors"
              >
                Ulangi
              </button>
            </div>
          </div>
        )}

        {snapshot.phase === 'gameover' && (
          <div className="pointer-events-auto animate-dock-in w-full max-w-sm rounded-2xl bg-[#11141a]/94 border border-white/12 p-5 text-center shadow-[0_20px_56px_rgba(0,0,0,0.55)]">
            <p className="text-xs font-medium text-[#d4af63]">
              {snapshot.isNewRecord ? 'Rekor Pribadi Baru' : snapshot.mode === 'waktu' ? 'Waktu Habis' : 'Sesi Selesai'}
            </p>
            <div className="mt-1 font-mono text-5xl font-semibold text-[#f5f0e6] tabular-nums leading-none">
              {snapshot.floors}
              <span className="ml-1.5 font-sans text-base font-normal text-[#aba598]">lantai</span>
            </div>
            <div className="mt-3 flex items-center justify-center gap-2.5 text-xs text-[#c7c1b4] tabular-nums">
              <span>Skor {snapshot.score.toLocaleString('id-ID')}</span>
              <span aria-hidden="true">·</span>
              <span>Kombo {snapshot.bestComboRun}×</span>
              <span aria-hidden="true">·</span>
              <span className="text-[#e6c785]">+{snapshot.lastEarnedCoins} Koin</span>
            </div>

            <div className="mt-4 flex items-center gap-2.5">
              <button
                onClick={() => onStart()}
                className="flex-1 flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-[#d4af63] text-[#111318] text-sm font-semibold hover:bg-[#e5c57f] transition-colors"
              >
                <RotateCcw className="w-4 h-4" aria-hidden="true" />
                <span>Main Lagi</span>
              </button>
              <button
                onClick={onOpenCharacter}
                className="py-3 px-4 rounded-xl bg-[#1b1f28] border border-white/10 text-[#ebe5d9] text-sm font-medium hover:border-[#d4af63]/60 transition-colors"
              >
                Karakter
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
