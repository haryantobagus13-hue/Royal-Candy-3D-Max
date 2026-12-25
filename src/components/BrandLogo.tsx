import {useState} from 'react';
import {APP_ICON_URL, APP_NAME} from '../data/levels';

interface BrandEmblemProps {
  size?: number;
  className?: string;
}

export function BrandEmblem({size = 64, className = ''}: BrandEmblemProps) {
  const [imgFailed, setImgFailed] = useState(false);

  if (imgFailed) {
    return (
      <div
        className={`shrink-0 overflow-hidden rounded-[22%] border-2 border-[#f5c451] bg-[#360d42] shadow-lg ${className}`}
        style={{width: size, height: size}}
        aria-label={APP_NAME}
      >
        <svg viewBox="0 0 128 128" className="h-full w-full">
          <rect width="128" height="128" fill="#360d42" />
          <path
            d="M64 102 C64 102 24 76 24 50 C24 37 34 29 45 29 C53 29 60 34 64 41 C68 34 75 29 83 29 C94 29 104 37 104 50 C104 76 64 102 64 102 Z"
            fill="#e11d48"
            stroke="#f5c451"
            strokeWidth="4"
          />
          <path d="M46 31 L50 18 L59 25 L64 14 L69 25 L78 18 L82 31 Z" fill="#f5c451" />
        </svg>
      </div>
    );
  }

  return (
    <img
      src={APP_ICON_URL}
      alt={APP_NAME}
      width={size}
      height={size}
      referrerPolicy="no-referrer"
      onError={() => setImgFailed(true)}
      className={`shrink-0 rounded-[22%] border-2 border-[#f5c451]/85 object-cover shadow-[0_10px_28px_rgba(20,4,26,0.55)] ${className}`}
      style={{width: size, height: size}}
    />
  );
}

export function BrandLogoLockup({compact = false}: {compact?: boolean}) {
  if (compact) {
    return (
      <div className="flex items-center gap-2.5">
        <BrandEmblem size={38} />
        <div className="leading-none">
          <div className="font-display text-sm font-bold tracking-tight text-[#fff8ef] whitespace-nowrap">
            Candy World Saga
          </div>
          <div className="mt-0.5 text-[10px] font-semibold tracking-[0.14em] text-[#f5c451] whitespace-nowrap">
            3D PREMIUM MAX
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-start md:items-start">
      <div className="mb-3 flex items-center gap-3.5">
        <BrandEmblem size={76} className="sm:h-[88px] sm:w-[88px]" />
        <div className="h-12 w-[2px] rounded-full bg-[#f5c451]/45" aria-hidden="true" />
        <svg
          viewBox="0 0 380 120"
          className="h-[68px] w-auto sm:h-[84px]"
          role="img"
          aria-label={APP_NAME}
        >
          <defs>
            <linearGradient id="cwGoldText" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#fff7d6" />
              <stop offset="50%" stopColor="#ffd15c" />
              <stop offset="100%" stopColor="#d98218" />
            </linearGradient>
            <linearGradient id="cwBerryText" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="55%" stopColor="#ffe4f1" />
              <stop offset="100%" stopColor="#f59fc3" />
            </linearGradient>
            <filter id="cwShadow" x="-10%" y="-10%" width="120%" height="140%">
              <feDropShadow dx="0" dy="4" stdDeviation="2.5" floodColor="#230724" floodOpacity="0.88" />
            </filter>
          </defs>
          <g filter="url(#cwShadow)">
            <text
              x="2"
              y="46"
              fontFamily="Fredoka, Plus Jakarta Sans, sans-serif"
              fontSize="44"
              fontWeight="700"
              fill="url(#cwBerryText)"
              stroke="#480c36"
              strokeWidth="5"
              paintOrder="stroke fill"
              letterSpacing="0.5"
            >
              Candy World
            </text>
            <text
              x="2"
              y="88"
              fontFamily="Fredoka, Plus Jakarta Sans, sans-serif"
              fontSize="38"
              fontWeight="700"
              fill="url(#cwGoldText)"
              stroke="#3b1605"
              strokeWidth="5"
              paintOrder="stroke fill"
              letterSpacing="1"
            >
              Saga 3D
            </text>
            <text
              x="160"
              y="86"
              fontFamily="Plus Jakarta Sans, sans-serif"
              fontSize="16"
              fontWeight="800"
              fill="#fff8ef"
              stroke="#3a0f32"
              strokeWidth="3.5"
              paintOrder="stroke fill"
              letterSpacing="2.4"
            >
              PREMIUM MAX
            </text>
          </g>
          <rect x="2" y="102" width="246" height="4" rx="2" fill="url(#cwGoldText)" opacity="0.92" />
        </svg>
      </div>
    </div>
  );
}
