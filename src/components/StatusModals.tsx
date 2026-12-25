import {ArrowRight, Coins, Gift, Heart, Map as MapIcon, Play, RotateCcw, ShoppingBag, Star, X} from 'lucide-react';
import {useState} from 'react';
import {BOARD_THEMES, BOOSTER_DEFS, DAILY_WHEEL_PRIZES, LEVELS} from '../data/levels';
import {BoardThemeId, BoosterId, DailyPrize, GameHudSnapshot, PersistedProgress} from '../types/candy';
import {canSpinDaily} from '../utils/storage';
import {candyAudio} from '../utils/audio';

export function PauseModal({
  snapshot,
  onResume,
  onRestart,
  onOpenMap,
  onOpenTitle,
}: {
  snapshot: GameHudSnapshot;
  onResume: () => void;
  onRestart: () => void;
  onOpenMap: () => void;
  onOpenTitle: () => void;
}) {
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#14041d]/75 p-4">
      <div className="candy-surface animate-modal-rise w-full max-w-sm rounded-3xl p-6 text-center">
        <div className="text-xs font-semibold tracking-wider text-[#f5c451]">
          LEVEL {snapshot.levelId} · {snapshot.worldName}
        </div>
        <h2 className="mt-1 font-display text-3xl font-bold text-[#fff8ef]">Permainan Dijeda</h2>
        <div className="mt-4 flex justify-center gap-6 border-y border-white/10 py-3 text-sm tabular-nums">
          <div>
            <div className="text-[11px] text-[#e3cce8]">Skor</div>
            <div className="font-mono text-lg font-bold text-[#ffe38a]">
              {snapshot.score.toLocaleString('id-ID')}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-[#e3cce8]">Sisa Langkah</div>
            <div className="font-mono text-lg font-bold text-white">{snapshot.movesLeft}</div>
          </div>
        </div>
        <div className="mt-5 flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onResume}
            className="candy-cta-gold inline-flex w-full items-center justify-center gap-2 rounded-2xl py-3 font-display text-lg font-bold"
          >
            <Play className="h-4 w-4 fill-current" />
            Lanjutkan
          </button>
          <button
            type="button"
            onClick={onRestart}
            className="candy-cta-berry inline-flex w-full items-center justify-center gap-2 rounded-2xl py-2.5 text-sm font-semibold"
          >
            <RotateCcw className="h-4 w-4" />
            Ulangi Level
          </button>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={onOpenMap}
              className="rounded-xl border border-white/15 bg-[#361342] py-2.5 text-xs font-semibold text-[#fff8ef] hover:bg-[#491958]"
            >
              Peta Saga
            </button>
            <button
              type="button"
              onClick={onOpenTitle}
              className="rounded-xl border border-white/15 bg-[#361342] py-2.5 text-xs font-semibold text-[#fff8ef] hover:bg-[#491958]"
            >
              Beranda
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export function VictoryModal({
  snapshot,
  onNextLevel,
  onReplay,
  onOpenMap,
}: {
  snapshot: GameHudSnapshot;
  onNextLevel: () => void;
  onReplay: () => void;
  onOpenMap: () => void;
}) {
  const hasNext = snapshot.levelId < LEVELS.length;
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#14041d]/78 p-4">
      <div className="candy-surface animate-modal-rise w-full max-w-sm rounded-3xl p-6 text-center">
        <div className="text-xs font-bold tracking-wider text-[#6ee7b7]">
          {snapshot.isNewBest ? 'REKOR BARU TERCAPAI!' : 'MISI SELESAI'}
        </div>
        <h2 className="mt-1 font-display text-3xl font-bold text-[#ffe37a]">
          Level {snapshot.levelId} Lulus!
        </h2>
        <div className="mt-4 flex items-center justify-center gap-2">
          {[1, 2, 3].map((idx) => (
            <Star
              key={idx}
              className={`h-11 w-11 ${
                idx <= Math.max(1, snapshot.starsEarned)
                  ? 'fill-[#ffd15c] text-[#fff3b0] drop-shadow-[0_4px_12px_rgba(255,209,92,0.6)]'
                  : 'fill-[#2b1038] text-white/25'
              }`}
            />
          ))}
        </div>

        <div className="mt-5 grid grid-cols-3 gap-2 border-y border-white/10 py-3 tabular-nums">
          <div>
            <div className="text-[11px] text-[#e3cce8]">Skor</div>
            <div className="font-mono text-base font-bold text-[#ffe38a]">
              {snapshot.score.toLocaleString('id-ID')}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-[#e3cce8]">Kombo Maks</div>
            <div className="font-mono text-base font-bold text-white">×{snapshot.maxComboRun}</div>
          </div>
          <div>
            <div className="text-[11px] text-[#e3cce8]">Hadiah</div>
            <div className="font-mono text-base font-bold text-[#ffd15c]">
              +{snapshot.rewardCoinsEarned}
            </div>
          </div>
        </div>

        <div className="mt-5 flex flex-col gap-2.5">
          {hasNext ? (
            <button
              type="button"
              data-start="true"
              onClick={onNextLevel}
              className="candy-cta-gold inline-flex w-full items-center justify-center gap-2 rounded-2xl py-3 font-display text-lg font-bold"
            >
              Level Berikutnya
              <ArrowRight className="h-5 w-5" />
            </button>
          ) : (
            <button
              type="button"
              onClick={onOpenMap}
              className="candy-cta-gold inline-flex w-full items-center justify-center gap-2 rounded-2xl py-3 font-display text-lg font-bold"
            >
              <MapIcon className="h-5 w-5" />
              Kembali ke Peta Juara
            </button>
          )}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={onReplay}
              className="candy-cta-berry rounded-xl py-2.5 text-xs font-semibold"
            >
              Main Ulang
            </button>
            <button
              type="button"
              onClick={onOpenMap}
              className="rounded-xl border border-white/15 bg-[#361342] py-2.5 text-xs font-semibold text-[#fff8ef] hover:bg-[#491958]"
            >
              Peta Saga
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export function GameOverModal({
  snapshot,
  coins,
  onBuyExtraMoves,
  onRetry,
  onOpenMap,
}: {
  snapshot: GameHudSnapshot;
  coins: number;
  onBuyExtraMoves: () => void;
  onRetry: () => void;
  onOpenMap: () => void;
}) {
  const canAfford = coins >= 150 && !snapshot.extraMovesUsed;
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#14041d]/78 p-4">
      <div className="candy-surface animate-modal-rise w-full max-w-sm rounded-3xl p-6 text-center">
        <div className="text-xs font-bold tracking-wider text-[#fb7185]">LANGKAH HABIS</div>
        <h2 className="mt-1 font-display text-3xl font-bold text-[#fff8ef]">Hampir Berhasil!</h2>
        <div className="mt-4 grid grid-cols-2 gap-3 border-y border-white/10 py-3 tabular-nums">
          <div>
            <div className="text-[11px] text-[#e3cce8]">Skor Akhir</div>
            <div className="font-mono text-lg font-bold text-[#ffe38a]">
              {snapshot.score.toLocaleString('id-ID')}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-[#e3cce8]">Target</div>
            <div className="font-mono text-lg font-bold text-white">
              {snapshot.objectives.filter((o) => o.completed).length}/{snapshot.objectives.length}
            </div>
          </div>
        </div>

        <div className="mt-5 flex flex-col gap-2.5">
          {!snapshot.extraMovesUsed && (
            <button
              type="button"
              disabled={!canAfford}
              onClick={onBuyExtraMoves}
              className="candy-cta-gold inline-flex w-full items-center justify-center gap-2 rounded-2xl py-3 font-display text-base font-bold disabled:opacity-50"
            >
              <Coins className="h-4 w-4" />
              +5 Langkah (150 Koin)
            </button>
          )}
          <button
            type="button"
            data-start="true"
            onClick={onRetry}
            className="candy-cta-berry inline-flex w-full items-center justify-center gap-2 rounded-2xl py-3 text-sm font-bold"
          >
            <RotateCcw className="h-4 w-4" />
            Coba Lagi Level {snapshot.levelId}
          </button>
          <button
            type="button"
            onClick={onOpenMap}
            className="rounded-xl border border-white/15 bg-[#361342] py-2.5 text-xs font-semibold text-[#fff8ef] hover:bg-[#491958]"
          >
            Kembali ke Peta Saga
          </button>
        </div>
      </div>
    </div>
  );
}

export function ShopModal({
  progress,
  onClose,
  onBuyBooster,
  onBuyHeartRefill,
  onSelectOrBuyTheme,
}: {
  progress: PersistedProgress;
  onClose: () => void;
  onBuyBooster: (id: BoosterId, price: number) => void;
  onBuyHeartRefill: () => void;
  onSelectOrBuyTheme: (id: BoardThemeId, price: number) => void;
}) {
  const [tab, setTab] = useState<'boosters' | 'themes'>('boosters');

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#14041d]/80 p-4">
      <div className="candy-surface animate-modal-rise flex max-h-[88vh] w-full max-w-lg flex-col rounded-3xl p-5 sm:p-6">
        <div className="flex items-center justify-between gap-3 border-b border-white/10 pb-3">
          <div className="flex items-center gap-2">
            <ShoppingBag className="h-5 w-5 text-[#ffd15c]" />
            <h2 className="font-display text-2xl font-bold text-[#fff8ef]">Toko Permen</h2>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5 font-mono text-sm font-bold text-[#ffe38a] tabular-nums">
              <Coins className="h-4 w-4" />
              {progress.coins.toLocaleString('id-ID')}
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup toko"
              className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#3c154a] text-white hover:bg-[#521e63]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Segmented tabs */}
        <div className="mt-4 flex gap-1.5 rounded-xl bg-[#1f082b] p-1">
          <button
            type="button"
            onClick={() => setTab('boosters')}
            className={`flex-1 rounded-lg py-2 text-xs font-bold transition ${
              tab === 'boosters' ? 'bg-[#742c6b] text-white' : 'text-[#d9c3df] hover:text-white'
            }`}
          >
            Booster & Nyawa
          </button>
          <button
            type="button"
            onClick={() => setTab('themes')}
            className={`flex-1 rounded-lg py-2 text-xs font-bold transition ${
              tab === 'themes' ? 'bg-[#742c6b] text-white' : 'text-[#d9c3df] hover:text-white'
            }`}
          >
            Tema Papan 3D
          </button>
        </div>

        <div className="mt-4 space-y-2.5 overflow-y-auto no-scrollbar pr-1">
          {tab === 'boosters' ? (
            <>
              <div className="flex items-center justify-between gap-3 rounded-2xl border border-white/10 bg-[#321242] p-3.5">
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#e11d48]/25 text-[#ff8fa3]">
                    <Heart className="h-5 w-5 fill-current" />
                  </span>
                  <div>
                    <div className="text-sm font-bold text-white">Isi Penuh Nyawa ({progress.hearts}/{progress.maxHearts})</div>
                    <div className="text-xs text-[#dcc6e3]">Langsung pulihkan ke 5 nyawa penuh</div>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={progress.hearts >= progress.maxHearts || progress.coins < 100}
                  onClick={onBuyHeartRefill}
                  className="candy-cta-gold rounded-xl px-3.5 py-2 font-mono text-xs font-bold disabled:opacity-45 whitespace-nowrap shrink-0"
                >
                  100 Koin
                </button>
              </div>

              {BOOSTER_DEFS.map((b) => (
                <div
                  key={b.id}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-white/10 bg-[#321242] p-3.5"
                >
                  <div>
                    <div className="flex items-center gap-2 text-sm font-bold text-white">
                      <span>{b.name}</span>
                      <span className="font-mono text-xs text-[#ffe184] tabular-nums">
                        Dimiliki: {progress.boosters[b.id] ?? 0}
                      </span>
                    </div>
                    <div className="text-xs text-[#dcc6e3]">{b.shortDesc}</div>
                  </div>
                  <button
                    type="button"
                    disabled={progress.coins < b.price}
                    onClick={() => onBuyBooster(b.id, b.price)}
                    className="candy-cta-gold rounded-xl px-3.5 py-2 font-mono text-xs font-bold disabled:opacity-45 whitespace-nowrap shrink-0"
                  >
                    {b.price} Koin
                  </button>
                </div>
              ))}
            </>
          ) : (
            BOARD_THEMES.map((t) => {
              const owned = progress.unlockedThemes.includes(t.id);
              const active = progress.activeTheme === t.id;
              return (
                <div
                  key={t.id}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-white/10 bg-[#321242] p-3.5"
                >
                  <div className="flex items-center gap-3">
                    <div className="flex h-11 w-11 shrink-0 overflow-hidden rounded-xl border border-[#f5c451]/60">
                      <span className="h-full w-1/2" style={{backgroundColor: t.swatchPrimary}} />
                      <span className="h-full w-1/2" style={{backgroundColor: t.swatchAccent}} />
                    </div>
                    <div>
                      <div className="text-sm font-bold text-white">{t.name}</div>
                      <div className="text-xs text-[#dcc6e3]">{t.desc}</div>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={!owned && progress.coins < t.price}
                    onClick={() => onSelectOrBuyTheme(t.id, t.price)}
                    className={`rounded-xl px-3.5 py-2 text-xs font-bold whitespace-nowrap shrink-0 disabled:opacity-45 ${
                      active
                        ? 'bg-[#10b981] text-[#052e16]'
                        : owned
                        ? 'candy-cta-berry'
                        : 'candy-cta-gold font-mono'
                    }`}
                  >
                    {active ? 'Dipakai' : owned ? 'Pakai' : `${t.price} Koin`}
                  </button>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}

export function DailyWheelModal({
  progress,
  onClose,
  onClaimPrize,
}: {
  progress: PersistedProgress;
  onClose: () => void;
  onClaimPrize: (prize: DailyPrize) => void;
}) {
  const ready = canSpinDaily(progress);
  const [spinning, setSpinning] = useState(false);
  const [rotation, setRotation] = useState(0);
  const [won, setWon] = useState<DailyPrize | null>(null);

  const sliceAngle = 360 / DAILY_WHEEL_PRIZES.length;

  const handleSpin = () => {
    if (!ready || spinning) return;
    setSpinning(true);
    candyAudio.playTick();
    const targetIndex = Math.floor(Math.random() * DAILY_WHEEL_PRIZES.length);
    const fullSpins = 5 * 360;
    const stopAngle = fullSpins + (360 - targetIndex * sliceAngle - sliceAngle / 2);
    setRotation(stopAngle);
    window.setTimeout(() => {
      setSpinning(false);
      const prize = DAILY_WHEEL_PRIZES[targetIndex];
      setWon(prize);
      candyAudio.playVictory();
      onClaimPrize(prize);
    }, 2800);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#14041d]/80 p-4">
      <div className="candy-surface animate-modal-rise w-full max-w-sm rounded-3xl p-6 text-center">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Gift className="h-5 w-5 text-[#ffd15c]" />
            <h2 className="font-display text-2xl font-bold text-[#fff8ef]">Roda Hadiah</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup roda hadiah"
            className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#3c154a] text-white hover:bg-[#521e63]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="relative mx-auto mt-5 h-60 w-60">
          {/* Top pointer triangle */}
          <div className="absolute left-1/2 top-[-10px] z-10 h-0 w-0 -translate-x-1/2 border-l-[10px] border-r-[10px] border-t-[18px] border-l-transparent border-r-transparent border-t-[#ffe066]" />

          <svg
            viewBox="0 0 200 200"
            className="h-full w-full rounded-full border-4 border-[#f5c451] shadow-xl"
            style={{
              transform: `rotate(${rotation}deg)`,
              transition: spinning ? 'transform 2.7s cubic-bezier(0.14, 0.85, 0.2, 1)' : 'none',
            }}
          >
            {DAILY_WHEEL_PRIZES.map((p, i) => {
              const start = (i * sliceAngle - 90) * (Math.PI / 180);
              const end = ((i + 1) * sliceAngle - 90) * (Math.PI / 180);
              const x1 = 100 + 96 * Math.cos(start);
              const y1 = 100 + 96 * Math.sin(start);
              const x2 = 100 + 96 * Math.cos(end);
              const y2 = 100 + 96 * Math.sin(end);
              const mid = (start + end) / 2;
              const tx = 100 + 58 * Math.cos(mid);
              const ty = 100 + 58 * Math.sin(mid);
              return (
                <g key={p.id}>
                  <path
                    d={`M 100 100 L ${x1} ${y1} A 96 96 0 0 1 ${x2} ${y2} Z`}
                    fill={p.color}
                    stroke="#fff3c4"
                    strokeWidth="1.5"
                  />
                  <text
                    x={tx}
                    y={ty}
                    textAnchor="middle"
                    dominantBaseline="middle"
                    fill="#fff"
                    fontSize="8.5"
                    fontWeight="700"
                    transform={`rotate(${(i + 0.5) * sliceAngle}, ${tx}, ${ty})`}
                  >
                    {p.label}
                  </text>
                </g>
              );
            })}
            <circle cx="100" cy="100" r="16" fill="#ffd15c" stroke="#3b1605" strokeWidth="2.5" />
          </svg>
        </div>

        {won ? (
          <div className="mt-4 text-sm font-bold text-[#6ee7b7]">
            Selamat! Kamu mendapatkan {won.label}!
          </div>
        ) : !ready ? (
          <div className="mt-4 text-xs text-[#dcc6e3]">
            Roda hadiah harian sudah diputar. Kembali lagi nanti!
          </div>
        ) : null}

        <button
          type="button"
          disabled={!ready || spinning || won !== null}
          onClick={handleSpin}
          className="candy-cta-gold mt-5 w-full rounded-2xl py-3 font-display text-lg font-bold disabled:opacity-50"
        >
          {spinning ? 'Memutar...' : won ? 'Hadiah Diterima' : 'Putar Sekarang!'}
        </button>
      </div>
    </div>
  );
}

export function IOSInstallGuideModal({onClose}: {onClose: () => void}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#14041d]/80 p-4">
      <div className="candy-surface animate-modal-rise w-full max-w-sm rounded-3xl p-6 text-center">
        <h2 className="font-display text-2xl font-bold text-[#fff8ef]">Pasang Candy Saga</h2>
        <p className="mt-2 text-sm leading-relaxed text-[#e8d5ed]">
          1. Ketuk tombol <strong>Bagikan (Share)</strong> di bilah Safari.
          <br />
          2. Gulir ke bawah lalu pilih <strong>Tambahkan ke Layar Utama</strong>.
        </p>
        <button
          type="button"
          onClick={onClose}
          className="candy-cta-gold mt-5 w-full rounded-2xl py-2.5 text-sm font-bold"
        >
          Mengerti
        </button>
      </div>
    </div>
  );
}
