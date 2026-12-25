import {Download, Map as MapIcon, Play, ShoppingBag, Star} from 'lucide-react';
import {BrandLogoLockup} from './BrandLogo';

interface TitleScreenProps {
  highestUnlockedLevel: number;
  totalStars: number;
  coins: number;
  canInstallPWA: boolean;
  isIOS: boolean;
  isInstalled: boolean;
  onStartPlay: () => void;
  onOpenMap: () => void;
  onOpenShop: () => void;
  onInstallPWA: () => void;
}

export function TitleScreen({
  highestUnlockedLevel,
  totalStars,
  coins,
  canInstallPWA,
  isIOS,
  isInstalled,
  onStartPlay,
  onOpenMap,
  onOpenShop,
  onInstallPWA,
}: TitleScreenProps) {
  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-5 sm:p-8 lg:p-12">
      {/* Asymmetric desktop negative-space hero lockup */}
      <div className="flex flex-1 flex-col justify-center">
        <div className="pointer-events-auto max-w-md rounded-3xl p-6 sm:p-7" style={{background: 'linear-gradient(155deg, rgba(44, 15, 56, 0.86) 0%, rgba(28, 9, 38, 0.78) 100%)', border: '1.5px solid rgba(245, 196, 81, 0.36)', boxShadow: '0 22px 54px rgba(14, 3, 20, 0.5)'}}>
          <BrandLogoLockup />

          <p className="mt-2 max-w-[38ch] text-sm leading-relaxed text-[#f7e9dc] sm:text-[15px]">
            Susun permen permata 3D, ledakkan kombo Bom Pelangi, dan taklukkan 12 level kerajaan manis penuh tantangan.
          </p>

          {/* Compact unboxed player progress line */}
          <div className="mt-4 flex flex-wrap items-center gap-3 text-xs font-medium text-[#ffe3a3] tabular-nums">
            <span className="flex items-center gap-1">
              <Star className="h-3.5 w-3.5 fill-[#f5c451] text-[#f5c451]" />
              {totalStars} / 36 Bintang
            </span>
            <span aria-hidden="true" className="text-white/40">·</span>
            <span>Level {highestUnlockedLevel}</span>
            <span aria-hidden="true" className="text-white/40">·</span>
            <span>{coins.toLocaleString('id-ID')} Koin</span>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <button
              type="button"
              data-start="true"
              onClick={onStartPlay}
              className="candy-cta-gold inline-flex items-center justify-center gap-2.5 rounded-2xl px-7 py-3.5 font-display text-lg font-bold tracking-wide transition-all whitespace-nowrap shrink-0"
            >
              <Play className="h-5 w-5 fill-current" />
              Mulai Bermain
            </button>

            <button
              type="button"
              onClick={onOpenMap}
              className="candy-cta-berry inline-flex items-center justify-center gap-2 rounded-2xl px-5 py-3.5 text-sm font-semibold transition-all whitespace-nowrap shrink-0"
            >
              <MapIcon className="h-4 w-4 text-[#f5c451]" />
              Peta Saga
            </button>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-4 text-xs font-semibold text-[#f3d9f5]">
            <button
              type="button"
              onClick={onOpenShop}
              className="inline-flex items-center gap-1.5 hover:text-[#ffd978] transition-colors whitespace-nowrap shrink-0"
            >
              <ShoppingBag className="h-3.5 w-3.5" />
              Toko & Tema Papan
            </button>

            {!isInstalled && (canInstallPWA || isIOS) && (
              <button
                type="button"
                onClick={onInstallPWA}
                className="inline-flex items-center gap-1.5 text-[#ffe184] hover:text-white transition-colors whitespace-nowrap shrink-0"
              >
                <Download className="h-3.5 w-3.5" />
                {isIOS ? 'Pasang di iPhone' : 'Pasang APK / App'}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Borderless control hint line in bottom safe margin */}
      <div className="text-center md:text-left text-xs font-semibold tracking-wide text-[#fff8ef]/90" style={{textShadow: '0 2px 10px rgba(14,2,20,0.95), 0 0 2px rgba(14,2,20,1)'}}>
        Geser atau klik permen · Panah + Spasi keyboard · Enter mulai · Esc jeda
      </div>
    </div>
  );
}
