import {useState} from 'react';
import {ChevronDown, ChevronUp, RotateCcw, Shuffle} from 'lucide-react';
import {
  AURA_OPTIONS,
  EYE_COLORS,
  EYEWEAR_OPTIONS,
  FABRIC_TEXTURES,
  HAIR_COLORS,
  HAIR_STYLES,
  HEAD_OPTIONS,
  NECK_OPTIONS,
  OUTFIT_COLORS,
  OUTFITS,
  POSE_OPTIONS,
  SKIN_TONES,
  TRIM_COLORS,
  WRIST_OPTIONS,
} from '../data/catalog';
import {CharacterCameraPreset, CharacterConfig} from '../types/game';

type CustomTab = 'rambut' | 'pakaian' | 'aksesori' | 'wajah' | 'pose';

interface CharacterDockProps {
  config: CharacterConfig;
  onChange: (next: CharacterConfig) => void;
  onRandomize: () => void;
  onReset: () => void;
  onCameraPreset: (preset: CharacterCameraPreset) => void;
}

const TABS: {id: CustomTab; label: string}[] = [
  {id: 'rambut', label: 'Rambut'},
  {id: 'pakaian', label: 'Pakaian'},
  {id: 'aksesori', label: 'Aksesori'},
  {id: 'wajah', label: 'Wajah'},
  {id: 'pose', label: 'Pose'},
];

const CAMERA_PRESETS: {id: CharacterCameraPreset; label: string}[] = [
  {id: 'tubuh', label: 'Tubuh'},
  {id: 'wajah', label: 'Wajah'},
  {id: 'aksesori', label: 'Detail'},
];

export function CharacterDock({
  config,
  onChange,
  onRandomize,
  onReset,
  onCameraPreset,
}: CharacterDockProps) {
  const [activeTab, setActiveTab] = useState<CustomTab>('rambut');
  const [collapsed, setCollapsed] = useState(false);
  const [activePreset, setActivePreset] = useState<CharacterCameraPreset>('tubuh');

  const update = <K extends keyof CharacterConfig>(key: K, value: CharacterConfig[K]) => {
    onChange({...config, [key]: value});
  };

  const handleTab = (tab: CustomTab) => {
    setActiveTab(tab);
    setCollapsed(false);
    if (tab === 'rambut' || tab === 'wajah') {
      setActivePreset('wajah');
      onCameraPreset('wajah');
    } else if (tab === 'aksesori') {
      setActivePreset('aksesori');
      onCameraPreset('aksesori');
    } else {
      setActivePreset('tubuh');
      onCameraPreset('tubuh');
    }
  };

  const handlePreset = (p: CharacterCameraPreset) => {
    setActivePreset(p);
    onCameraPreset(p);
  };

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-20 flex flex-col items-center px-3 sm:px-6 pb-3 sm:pb-5">
      {/* Subtle framing instruction + Camera presets sitting just above dock */}
      <div className="pointer-events-auto mb-2 flex items-center gap-2">
        <div className="flex items-center gap-1 p-1 rounded-xl bg-[#11141a]/88 border border-white/10">
          {CAMERA_PRESETS.map((p) => (
            <button
              key={p.id}
              onClick={() => handlePreset(p.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg whitespace-nowrap transition-colors ${
                activePreset === p.id
                  ? 'bg-[#d4af63] text-[#111318]'
                  : 'text-[#bdb7aa] hover:text-[#f4efe4]'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>

        <button
          onClick={() => setCollapsed((v) => !v)}
          className="flex items-center gap-1 px-3 py-2 rounded-xl bg-[#11141a]/88 border border-white/10 text-xs font-medium text-[#d5cfc2] hover:border-[#d4af63]/60 hover:text-[#f4efe4] transition-colors whitespace-nowrap"
          aria-expanded={!collapsed}
        >
          {collapsed ? (
            <>
              <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Tampilkan Panel</span>
            </>
          ) : (
            <>
              <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Sembunyikan</span>
            </>
          )}
        </button>
      </div>

      {/* Collapsible Unified Bottom Customization Dock (no side-panel occlusion!) */}
      {!collapsed && (
        <div className="pointer-events-auto animate-dock-in w-full max-w-[920px] rounded-2xl bg-[#11141a]/94 border border-white/12 shadow-[0_22px_56px_rgba(0,0,0,0.58)] overflow-hidden">
          {/* Header Row: Tabs + Randomize / Reset */}
          <div className="flex items-center justify-between gap-2 px-3 sm:px-4 py-2.5 border-b border-white/8 overflow-x-auto no-scrollbar">
            <div className="flex items-center gap-1">
              {TABS.map((t) => (
                <button
                  key={t.id}
                  onClick={() => handleTab(t.id)}
                  className={`px-3 py-1.5 text-xs sm:text-[13px] font-medium rounded-lg whitespace-nowrap shrink-0 transition-colors ${
                    activeTab === t.id
                      ? 'bg-[#232833] text-[#f4efe4]'
                      : 'text-[#9e988c] hover:text-[#f4efe4]'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                onClick={onRandomize}
                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#1b1f28] border border-white/10 text-xs text-[#e0dacd] hover:border-[#d4af63]/60 transition-colors whitespace-nowrap"
                title="Acak kombinasi karakter"
              >
                <Shuffle className="w-3.5 h-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Acak</span>
              </button>
              <button
                onClick={onReset}
                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#1b1f28] border border-white/10 text-xs text-[#e0dacd] hover:border-white/25 transition-colors whitespace-nowrap"
                title="Kembalikan ke tampilan bawaan"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Bawaan</span>
              </button>
            </div>
          </div>

          {/* Active Category Options */}
          <div className="px-3.5 sm:px-5 py-3.5 max-h-[34vh] overflow-y-auto space-y-3.5">
            {activeTab === 'rambut' && (
              <>
                <div>
                  <div className="text-[11px] font-medium text-[#9f998c] mb-2">Gaya Rambut</div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2">
                    {HAIR_STYLES.map((style) => (
                      <button
                        key={style.id}
                        onClick={() => update('hairStyle', style.id)}
                        className={`px-3 py-2 rounded-xl text-xs font-medium border whitespace-nowrap transition-colors ${
                          config.hairStyle === style.id
                            ? 'bg-[#252a36] border-[#d4af63] text-[#f5efe4]'
                            : 'bg-[#171a22] border-white/8 text-[#b9b3a6] hover:border-white/25 hover:text-[#f4efe4]'
                        }`}
                      >
                        {style.name}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] font-medium text-[#9f998c] mb-2">Warna Rambut</div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    {HAIR_COLORS.map((c) => {
                      const active = config.hairColor.toLowerCase() === c.hex.toLowerCase();
                      return (
                        <button
                          key={c.id}
                          onClick={() => update('hairColor', c.hex)}
                          className={`flex items-center gap-2 px-3 py-1.5 rounded-lg border text-xs transition-colors ${
                            active
                              ? 'border-[#d4af63] bg-[#222630] text-[#f4efe4]'
                              : 'border-white/8 bg-[#171a22] text-[#b5afa2] hover:border-white/25'
                          }`}
                        >
                          <span
                            className="w-3.5 h-3.5 rounded-full border border-white/25 shrink-0"
                            style={{backgroundColor: c.hex}}
                          />
                          <span className="whitespace-nowrap">{c.name}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </>
            )}

            {activeTab === 'pakaian' && (
              <>
                <div>
                  <div className="text-[11px] font-medium text-[#9f998c] mb-2">Model Busana</div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2">
                    {OUTFITS.map((o) => (
                      <button
                        key={o.id}
                        onClick={() => update('outfit', o.id)}
                        className={`text-left px-3 py-2 rounded-xl border transition-colors ${
                          config.outfit === o.id
                            ? 'bg-[#252a36] border-[#d4af63] text-[#f5efe4]'
                            : 'bg-[#171a22] border-white/8 text-[#b9b3a6] hover:border-white/25 hover:text-[#f4efe4]'
                        }`}
                      >
                        <div className="text-xs font-medium whitespace-nowrap truncate">{o.name}</div>
                        <div className="text-[10px] text-[#8f897c] truncate mt-0.5">{o.desc}</div>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
                  <div>
                    <div className="text-[11px] font-medium text-[#9f998c] mb-2">Warna Kain</div>
                    <div className="flex flex-wrap gap-2">
                      {OUTFIT_COLORS.map((c) => {
                        const active = config.outfitColor.toLowerCase() === c.hex.toLowerCase();
                        return (
                          <button
                            key={c.id}
                            onClick={() => update('outfitColor', c.hex)}
                            title={c.name}
                            aria-label={c.name}
                            className={`w-8 h-8 rounded-full border-2 transition-transform ${
                              active ? 'border-[#d4af63] scale-110' : 'border-white/20 hover:scale-105'
                            }`}
                            style={{backgroundColor: c.hex}}
                          />
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <div className="text-[11px] font-medium text-[#9f998c] mb-2">Aksen Logam</div>
                    <div className="flex flex-wrap gap-2">
                      {TRIM_COLORS.map((c) => {
                        const active = config.trimColor.toLowerCase() === c.hex.toLowerCase();
                        return (
                          <button
                            key={c.id}
                            onClick={() => update('trimColor', c.hex)}
                            title={c.name}
                            aria-label={c.name}
                            className={`w-8 h-8 rounded-full border-2 transition-transform ${
                              active ? 'border-[#f4efe4] scale-110' : 'border-white/20 hover:scale-105'
                            }`}
                            style={{backgroundColor: c.hex}}
                          />
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <div className="text-[11px] font-medium text-[#9f998c] mb-2">Tekstur Material</div>
                    <div className="flex gap-1.5">
                      {FABRIC_TEXTURES.map((ft) => (
                        <button
                          key={ft.id}
                          onClick={() => update('fabricTexture', ft.id)}
                          className={`flex-1 py-2 px-2 rounded-lg text-xs font-medium border whitespace-nowrap transition-colors ${
                            config.fabricTexture === ft.id
                              ? 'bg-[#252a36] border-[#d4af63] text-[#f4efe4]'
                              : 'bg-[#171a22] border-white/8 text-[#b5afa2] hover:border-white/25'
                          }`}
                        >
                          {ft.name}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </>
            )}

            {activeTab === 'aksesori' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                <div>
                  <div className="text-[11px] font-medium text-[#9f998c] mb-1.5">Kacamata</div>
                  <div className="flex flex-wrap gap-1.5">
                    {EYEWEAR_OPTIONS.map((o) => (
                      <button
                        key={o.id}
                        onClick={() => update('eyewear', o.id)}
                        className={`px-2.5 py-1.5 rounded-lg text-xs border whitespace-nowrap transition-colors ${
                          config.eyewear === o.id
                            ? 'bg-[#252a36] border-[#d4af63] text-[#f4efe4]'
                            : 'bg-[#171a22] border-white/8 text-[#b5afa2] hover:border-white/25'
                        }`}
                      >
                        {o.name}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="text-[11px] font-medium text-[#9f998c] mb-1.5">Leher</div>
                  <div className="flex flex-wrap gap-1.5">
                    {NECK_OPTIONS.map((o) => (
                      <button
                        key={o.id}
                        onClick={() => update('neckAccessory', o.id)}
                        className={`px-2.5 py-1.5 rounded-lg text-xs border whitespace-nowrap transition-colors ${
                          config.neckAccessory === o.id
                            ? 'bg-[#252a36] border-[#d4af63] text-[#f4efe4]'
                            : 'bg-[#171a22] border-white/8 text-[#b5afa2] hover:border-white/25'
                        }`}
                      >
                        {o.name}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="text-[11px] font-medium text-[#9f998c] mb-1.5">Kepala &amp; Telinga</div>
                  <div className="flex flex-wrap gap-1.5">
                    {HEAD_OPTIONS.map((o) => (
                      <button
                        key={o.id}
                        onClick={() => update('headAccessory', o.id)}
                        className={`px-2.5 py-1.5 rounded-lg text-xs border whitespace-nowrap transition-colors ${
                          config.headAccessory === o.id
                            ? 'bg-[#252a36] border-[#d4af63] text-[#f4efe4]'
                            : 'bg-[#171a22] border-white/8 text-[#b5afa2] hover:border-white/25'
                        }`}
                      >
                        {o.name}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="text-[11px] font-medium text-[#9f998c] mb-1.5">Pergelangan</div>
                  <div className="flex flex-wrap gap-1.5">
                    {WRIST_OPTIONS.map((o) => (
                      <button
                        key={o.id}
                        onClick={() => update('wristAccessory', o.id)}
                        className={`px-2.5 py-1.5 rounded-lg text-xs border whitespace-nowrap transition-colors ${
                          config.wristAccessory === o.id
                            ? 'bg-[#252a36] border-[#d4af63] text-[#f4efe4]'
                            : 'bg-[#171a22] border-white/8 text-[#b5afa2] hover:border-white/25'
                        }`}
                      >
                        {o.name}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="text-[11px] font-medium text-[#9f998c] mb-1.5">Aura Karakter</div>
                  <div className="flex flex-wrap gap-1.5">
                    {AURA_OPTIONS.map((o) => (
                      <button
                        key={o.id}
                        onClick={() => update('aura', o.id)}
                        className={`px-2.5 py-1.5 rounded-lg text-xs border whitespace-nowrap transition-colors ${
                          config.aura === o.id
                            ? 'bg-[#252a36] border-[#d4af63] text-[#f4efe4]'
                            : 'bg-[#171a22] border-white/8 text-[#b5afa2] hover:border-white/25'
                        }`}
                      >
                        {o.name}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'wajah' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <div className="text-[11px] font-medium text-[#9f998c] mb-2">Warna Kulit</div>
                  <div className="flex flex-wrap gap-2.5">
                    {SKIN_TONES.map((c) => {
                      const active = config.skinTone.toLowerCase() === c.hex.toLowerCase();
                      return (
                        <button
                          key={c.id}
                          onClick={() => update('skinTone', c.hex)}
                          className={`flex items-center gap-2 px-3 py-1.5 rounded-lg border text-xs transition-colors ${
                            active
                              ? 'border-[#d4af63] bg-[#222630] text-[#f4efe4]'
                              : 'border-white/8 bg-[#171a22] text-[#b5afa2] hover:border-white/25'
                          }`}
                        >
                          <span
                            className="w-4 h-4 rounded-full border border-white/25 shrink-0"
                            style={{backgroundColor: c.hex}}
                          />
                          <span>{c.name}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <div className="text-[11px] font-medium text-[#9f998c] mb-2">Warna Iris Mata</div>
                  <div className="flex flex-wrap gap-2.5">
                    {EYE_COLORS.map((c) => {
                      const active = config.eyeColor.toLowerCase() === c.hex.toLowerCase();
                      return (
                        <button
                          key={c.id}
                          onClick={() => update('eyeColor', c.hex)}
                          className={`flex items-center gap-2 px-3 py-1.5 rounded-lg border text-xs transition-colors ${
                            active
                              ? 'border-[#d4af63] bg-[#222630] text-[#f4efe4]'
                              : 'border-white/8 bg-[#171a22] text-[#b5afa2] hover:border-white/25'
                          }`}
                        >
                          <span
                            className="w-4 h-4 rounded-full border border-white/25 shrink-0"
                            style={{backgroundColor: c.hex}}
                          />
                          <span>{c.name}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'pose' && (
              <div className="flex flex-wrap items-center gap-2.5">
                {POSE_OPTIONS.map((p) => (
                  <button
                    key={p.id}
                    onClick={() => update('pose', p.id)}
                    className={`flex-1 min-w-[120px] py-3 px-4 rounded-xl border text-sm font-medium whitespace-nowrap transition-colors ${
                      config.pose === p.id
                        ? 'bg-[#252a36] border-[#d4af63] text-[#f5efe4]'
                        : 'bg-[#171a22] border-white/8 text-[#b5afa2] hover:border-white/25 hover:text-[#f4efe4]'
                    }`}
                  >
                    {p.name}
                  </button>
                ))}
                <p className="w-full text-[11px] text-[#9b9588]">
                  Seret layar untuk memutar karakter 360° dan gulir atau cubit untuk memperbesar detail.
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
