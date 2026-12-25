import {useState} from 'react';
import {Check, Coins, Lock} from 'lucide-react';
import {LIGHTING_MOODS, TOWER_FINISHES} from '../data/catalog';
import {LightingMood, MissionProgress, TowerFinishId} from '../types/game';

interface CollectionSheetProps {
  coins: number;
  unlockedFinishes: TowerFinishId[];
  activeFinish: TowerFinishId;
  lightingMood: LightingMood;
  missions: MissionProgress[];
  onSelectFinish: (id: TowerFinishId) => void;
  onUnlockFinish: (id: TowerFinishId, price: number) => void;
  onSelectMood: (mood: LightingMood) => void;
  onClaimMission: (id: string, reward: number) => void;
}

export function CollectionSheet({
  coins,
  unlockedFinishes,
  activeFinish,
  lightingMood,
  missions,
  onSelectFinish,
  onUnlockFinish,
  onSelectMood,
  onClaimMission,
}: CollectionSheetProps) {
  const [tab, setTab] = useState<'material' | 'suasana' | 'misi'>('material');

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-20 flex flex-col items-center px-3 sm:px-6 pb-4 sm:pb-6">
      <div className="pointer-events-auto animate-dock-in w-full max-w-[920px] rounded-2xl bg-[#11141a]/94 border border-white/12 shadow-[0_22px_56px_rgba(0,0,0,0.58)] overflow-hidden">
        <div className="flex items-center justify-between gap-2 px-4 py-2.5 border-b border-white/8">
          <div className="flex items-center gap-1">
            {[
              {id: 'material' as const, label: 'Material Menara'},
              {id: 'suasana' as const, label: 'Suasana'},
              {id: 'misi' as const, label: 'Misi'},
            ].map((t) => (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={`px-3 py-1.5 text-xs sm:text-[13px] font-medium rounded-lg whitespace-nowrap transition-colors ${
                  tab === t.id ? 'bg-[#232833] text-[#f4efe4]' : 'text-[#9e988c] hover:text-[#f4efe4]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-1.5 font-mono text-xs text-[#e6c785] tabular-nums shrink-0">
            <Coins className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{coins.toLocaleString('id-ID')}</span>
          </div>
        </div>

        <div className="px-4 sm:px-5 py-4 max-h-[38vh] overflow-y-auto">
          {tab === 'material' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
              {TOWER_FINISHES.map((finish) => {
                const unlocked = unlockedFinishes.includes(finish.id);
                const active = activeFinish === finish.id;
                const canAfford = coins >= finish.price;

                return (
                  <button
                    key={finish.id}
                    onClick={() => {
                      if (unlocked) onSelectFinish(finish.id);
                      else if (canAfford) onUnlockFinish(finish.id, finish.price);
                    }}
                    disabled={!unlocked && !canAfford}
                    className={`flex flex-col text-left p-3 rounded-xl border transition-colors ${
                      active
                        ? 'bg-[#232833] border-[#d4af63]'
                        : unlocked
                        ? 'bg-[#171a22] border-white/8 hover:border-white/25'
                        : canAfford
                        ? 'bg-[#171a22] border-white/10 hover:border-[#d4af63]/60'
                        : 'bg-[#13161c] border-white/6 opacity-60 cursor-not-allowed'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <span
                        className="w-6 h-6 rounded-md border shrink-0"
                        style={{backgroundColor: finish.baseHex, borderColor: finish.trimHex}}
                      />
                      <span className="text-xs font-semibold text-[#f4efe4] truncate">{finish.name}</span>
                    </div>
                    <p className="mt-1.5 text-[11px] text-[#9f998c] line-clamp-2">{finish.subtitle}</p>
                    <div className="mt-auto pt-2.5 flex items-center gap-1 text-[11px] font-medium tabular-nums">
                      {active ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-[#d4af63]" />
                          <span className="text-[#d4af63]">Dipakai</span>
                        </>
                      ) : unlocked ? (
                        <span className="text-[#cbc5b8]">Gunakan</span>
                      ) : (
                        <>
                          <Lock className="w-3 h-3 text-[#b5afa2]" />
                          <span className={canAfford ? 'text-[#e6c785]' : 'text-[#8e887b]'}>
                            {finish.price} Koin
                          </span>
                        </>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {tab === 'suasana' && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {LIGHTING_MOODS.map((m) => {
                const active = lightingMood === m.id;
                return (
                  <button
                    key={m.id}
                    onClick={() => onSelectMood(m.id)}
                    className={`flex items-center gap-3 p-3.5 rounded-xl border text-left transition-colors ${
                      active
                        ? 'bg-[#232833] border-[#d4af63]'
                        : 'bg-[#171a22] border-white/8 hover:border-white/25'
                    }`}
                  >
                    <span
                      className="w-10 h-10 rounded-lg border border-white/15 shrink-0"
                      style={{
                        background: `linear-gradient(135deg, ${m.keyColor} 0%, ${m.bgHex} 70%)`,
                      }}
                    />
                    <div>
                      <div className="text-sm font-semibold text-[#f4efe4]">{m.name}</div>
                      <div className="text-xs text-[#9e988c]">
                        {active ? 'Pencahayaan aktif' : 'Terapkan suasana studio'}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {tab === 'misi' && (
            <div className="divide-y divide-white/8">
              {missions.map((m) => {
                const done = m.current >= m.target;
                const pct = Math.min(100, Math.round((m.current / m.target) * 100));
                return (
                  <div key={m.id} className="flex items-center justify-between gap-4 py-3 first:pt-0 last:pb-0">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-medium text-[#f4efe4] truncate">{m.title}</span>
                        <span className="text-xs text-[#9e988c] tabular-nums shrink-0">
                          {m.current}/{m.target}
                        </span>
                      </div>
                      <p className="text-xs text-[#9e988c] mt-0.5">{m.description}</p>
                      <div className="mt-2 h-1 w-full max-w-xs rounded-full bg-white/10 overflow-hidden">
                        <div className="h-full bg-[#d4af63] transition-all" style={{width: `${pct}%`}} />
                      </div>
                    </div>
                    <div className="shrink-0">
                      {m.claimed ? (
                        <span className="text-xs text-[#8f897c]">Diklaim</span>
                      ) : done ? (
                        <button
                          onClick={() => onClaimMission(m.id, m.reward)}
                          className="px-3.5 py-2 rounded-lg bg-[#d4af63] text-[#111318] text-xs font-semibold hover:bg-[#e5c57f] transition-colors whitespace-nowrap"
                        >
                          Klaim +{m.reward}
                        </button>
                      ) : (
                        <span className="font-mono text-xs text-[#e6c785] tabular-nums">+{m.reward}</span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
