import {useState} from 'react';
import {Coins, Download, Volume2, VolumeX} from 'lucide-react';
import {AppView} from '../types/game';
import {usePWAInstall} from '../hooks/usePWAInstall';

interface TopBarProps {
  activeView: AppView;
  onChangeView: (view: AppView) => void;
  coins: number;
  muted: boolean;
  onToggleMute: () => void;
  claimableCount: number;
}

const NAV_ITEMS: {id: AppView; label: string}[] = [
  {id: 'game', label: 'Mainkan'},
  {id: 'character', label: 'Karakter'},
  {id: 'collection', label: 'Menara'},
];

export function TopBar({
  activeView,
  onChangeView,
  coins,
  muted,
  onToggleMute,
  claimableCount,
}: TopBarProps) {
  const {isInstallable, isInstalled, isIOS, install} = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  return (
    <>
      <header className="pointer-events-auto fixed top-0 left-0 right-0 z-30 flex items-center justify-between gap-4 px-4 sm:px-7 py-3.5 bg-gradient-to-b from-[#0b0d12]/88 via-[#0b0d12]/55 to-transparent">
        {/* Zone 1: Brand wordmark only */}
        <button
          onClick={() => onChangeView('game')}
          className="font-display text-2xl sm:text-[26px] font-bold tracking-[0.06em] text-[#f4efe4] whitespace-nowrap shrink-0 hover:text-[#e6c785] transition-colors"
          aria-label="Kembali ke beranda Aurea"
        >
          Aurea
        </button>

        {/* Zone 2: Concise single-line navigation links */}
        <nav className="flex items-center gap-4 sm:gap-7" aria-label="Navigasi utama">
          {NAV_ITEMS.map((item) => {
            const active = activeView === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onChangeView(item.id)}
                className={`relative py-1.5 text-[13px] sm:text-sm font-medium whitespace-nowrap shrink-0 transition-colors ${
                  active ? 'text-[#f4efe4]' : 'text-[#b5afa2] hover:text-[#f4efe4]'
                }`}
              >
                {item.label}
                {item.id === 'collection' && claimableCount > 0 && (
                  <span className="ml-1.5 font-mono text-[11px] text-[#e0b96b] tabular-nums">
                    ({claimableCount})
                  </span>
                )}
                {active && (
                  <span className="absolute left-0 right-0 -bottom-0.5 h-[1.5px] bg-[#d4af63]" />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Coins + Audio + Install */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            onClick={() => onChangeView('collection')}
            className="flex items-center gap-1.5 text-[13px] font-mono font-medium text-[#e6c785] tabular-nums whitespace-nowrap shrink-0 hover:text-[#f5ddb0] transition-colors"
            title="Koin Aurea — ketuk untuk melihat koleksi & misi"
          >
            <Coins className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>{coins.toLocaleString('id-ID')}</span>
          </button>

          <button
            onClick={onToggleMute}
            className="flex items-center justify-center w-9 h-9 rounded-full bg-[#151820]/85 border border-white/10 text-[#e9e4d9] hover:border-[#d4af63]/60 hover:text-[#f4efe4] transition-colors shrink-0"
            aria-label={muted ? 'Nyalakan suara' : 'Matikan suara'}
            title={muted ? 'Nyalakan suara' : 'Matikan suara'}
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>

          {!isInstalled && (isInstallable || isIOS) && (
            <button
              onClick={() => {
                if (isInstallable) void install();
                else setShowIOSGuide(true);
              }}
              className="hidden sm:flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#d4af63] text-[#111318] text-xs font-semibold whitespace-nowrap shrink-0 hover:bg-[#e5c57f] transition-colors"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Pasang</span>
            </button>
          )}
        </div>
      </header>

      {showIOSGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
          onClick={() => setShowIOSGuide(false)}
        >
          <div
            className="w-full max-w-sm rounded-xl bg-[#14171f] border border-white/12 p-6 text-[#f4efe4]"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="font-display text-2xl font-bold text-[#f4efe4]">Pasang di Layar Utama</h3>
            <p className="mt-2.5 text-sm leading-relaxed text-[#c4beb1]">
              1. Ketuk tombol <strong className="text-[#f4efe4]">Bagikan</strong> di bilah bawah Safari.<br />
              2. Gulir ke bawah lalu pilih <strong className="text-[#f4efe4]">Tambahkan ke Layar Utama</strong>.
            </p>
            <button
              onClick={() => setShowIOSGuide(false)}
              className="mt-5 w-full rounded-lg bg-[#d4af63] py-2.5 text-sm font-semibold text-[#111318] hover:bg-[#e5c57f] transition-colors"
            >
              Mengerti
            </button>
          </div>
        </div>
      )}
    </>
  );
}
