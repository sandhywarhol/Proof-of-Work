"use client";

import { useState } from "react";
import { useNewsStore } from "@/store/newsStore";
import { usePlayerStore } from "@/store/playerStore";
import { NewsEffect, NewsEffectType, NewsCategory, NewsBias } from "@/types/world";
import { Plus, Trash2, Send, ArrowLeft, Clock, Zap, Eye } from "lucide-react";
import Link from "next/link";

// ─── Helpers ──────────────────────────────────────────────────────────────────

const CATEGORIES: NewsCategory[] = [
  'Technology', 'AI', 'Web3', 'Startup', 'Investment',
  'Politics', 'Economy', 'Creator Economy', 'Education',
  'Community', 'Health', 'Global Affairs', 'Entertainment', 'Gossip',
];

const BIASES: NewsBias[] = ['Positive', 'Negative', 'Neutral', 'Sensational', 'Rumor'];

const BIAS_COLOR: Record<NewsBias, string> = {
  Positive: 'text-emerald-400 bg-emerald-400/10 border-emerald-400/30',
  Negative: 'text-red-400 bg-red-400/10 border-red-400/30',
  Neutral: 'text-zinc-400 bg-zinc-400/10 border-zinc-400/30',
  Sensational: 'text-amber-400 bg-amber-400/10 border-amber-400/30',
  Rumor: 'text-purple-400 bg-purple-400/10 border-purple-400/30',
};

type EffectInput = {
  type: NewsEffectType;
  targetId: string;
  targetSector: string;
  // For multiplier effects: stored as percentage change string e.g. "+20" or "-15"
  // For playerMorale: stored as direct number string e.g. "-5"
  valueStr: string;
};

const EFFECT_META: Record<NewsEffectType, { label: string; hasTarget: boolean; hasSector: boolean; isAbsolute: boolean; help: string }> = {
  marketPrice:          { label: 'Harga Aset Spesifik',     hasTarget: true,  hasSector: false, isAbsolute: false, help: 'ID aset (eth, btc, dsb). Contoh: +20 = naik 20%' },
  marketSector:         { label: 'Harga Per Sektor',         hasTarget: false, hasSector: true,  isAbsolute: false, help: 'Contoh sektor: AI, Web3, DeFi. Contoh: -15 = turun 15%' },
  projectSuccessRate:   { label: 'Tingkat Sukses Project',   hasTarget: false, hasSector: false, isAbsolute: false, help: '+20 = chance sukses naik 20%, -10 = turun 10%' },
  projectRevenue:       { label: 'Revenue Project Harian',   hasTarget: false, hasSector: false, isAbsolute: false, help: '+30 = revenue naik 30% per hari' },
  fundingChance:        { label: 'Peluang Dapat Funding',    hasTarget: false, hasSector: false, isAbsolute: false, help: '+50 = investor pitch lebih mudah 50%' },
  npcMoodShift:         { label: 'Mood NPC',                 hasTarget: true,  hasSector: true,  isAbsolute: false, help: 'Target: personality trait NPC. Sektor: mood tujuan (stressed/happy/dsb)' },
  hiringPool:           { label: 'Jumlah Pelamar',           hasTarget: false, hasSector: false, isAbsolute: false, help: '+20 = lebih banyak pelamar, -30 = lebih sedikit' },
  salaryExpectation:    { label: 'Ekspektasi Gaji NPC',      hasTarget: false, hasSector: false, isAbsolute: false, help: '+15 = NPC minta gaji 15% lebih tinggi' },
  livingCostMultiplier: { label: 'Biaya Hidup Player',       hasTarget: false, hasSector: false, isAbsolute: false, help: '+10 = biaya hidup harian naik 10%' },
  spawnOpportunity:     { label: 'Spawn Opportunity',        hasTarget: true,  hasSector: false, isAbsolute: false, help: 'ID opportunity yang akan muncul untuk player' },
  skillXpMultiplier:    { label: 'Kecepatan Belajar Skill',  hasTarget: true,  hasSector: false, isAbsolute: false, help: 'Target: kategori skill. +25 = XP 25% lebih cepat' },
  playerMorale:         { label: 'Morale / Kebahagiaan',     hasTarget: false, hasSector: false, isAbsolute: true,  help: 'Angka langsung per hari: -5 = happiness turun 5/hari' },
};

function parseEffectValue(meta: typeof EFFECT_META[NewsEffectType], valueStr: string): number {
  const raw = parseFloat(valueStr);
  if (isNaN(raw)) return 1;
  if (meta.isAbsolute) return raw;
  return 1 + raw / 100;
}

// ─── Effect Row Builder ───────────────────────────────────────────────────────

function EffectRow({
  effect,
  onChange,
  onRemove,
}: {
  effect: EffectInput;
  onChange: (e: EffectInput) => void;
  onRemove: () => void;
}) {
  const meta = EFFECT_META[effect.type];

  return (
    <div className="flex flex-wrap gap-3 items-start bg-white/5 border border-white/10 rounded-2xl p-4">
      {/* Type picker */}
      <div className="flex-1 min-w-[220px]">
        <label className="text-[10px] text-zinc-500 font-bold uppercase tracking-widest mb-1 block">Tipe Efek</label>
        <select
          value={effect.type}
          onChange={(e) => onChange({ ...effect, type: e.target.value as NewsEffectType, targetId: '', targetSector: '', valueStr: '' })}
          className="w-full bg-zinc-800 border border-white/10 rounded-xl px-3 py-2 text-white text-sm"
        >
          {(Object.keys(EFFECT_META) as NewsEffectType[]).map((t) => (
            <option key={t} value={t}>{EFFECT_META[t].label}</option>
          ))}
        </select>
      </div>

      {/* Target ID (if applicable) */}
      {meta.hasTarget && (
        <div className="flex-1 min-w-[140px]">
          <label className="text-[10px] text-zinc-500 font-bold uppercase tracking-widest mb-1 block">
            {effect.type === 'npcMoodShift' ? 'Trait NPC' : effect.type === 'skillXpMultiplier' ? 'Kategori Skill' : 'Target ID'}
          </label>
          <input
            type="text"
            value={effect.targetId}
            onChange={(e) => onChange({ ...effect, targetId: e.target.value })}
            placeholder={effect.type === 'marketPrice' ? 'eth, btc, bnb...' : effect.type === 'spawnOpportunity' ? 'opp_id...' : 'trait / kategori...'}
            className="w-full bg-zinc-800 border border-white/10 rounded-xl px-3 py-2 text-white text-sm placeholder:text-zinc-600"
          />
        </div>
      )}

      {/* Target Sector (if applicable) */}
      {meta.hasSector && (
        <div className="flex-1 min-w-[140px]">
          <label className="text-[10px] text-zinc-500 font-bold uppercase tracking-widest mb-1 block">
            {effect.type === 'npcMoodShift' ? 'Mood Tujuan' : 'Sektor'}
          </label>
          <input
            type="text"
            value={effect.targetSector}
            onChange={(e) => onChange({ ...effect, targetSector: e.target.value })}
            placeholder={effect.type === 'npcMoodShift' ? 'stressed, happy...' : 'AI, Web3, DeFi...'}
            className="w-full bg-zinc-800 border border-white/10 rounded-xl px-3 py-2 text-white text-sm placeholder:text-zinc-600"
          />
        </div>
      )}

      {/* Value */}
      {effect.type !== 'spawnOpportunity' && (
        <div className="w-32">
          <label className="text-[10px] text-zinc-500 font-bold uppercase tracking-widest mb-1 block">
            {meta.isAbsolute ? 'Nilai (/hari)' : 'Perubahan (%)'}
          </label>
          <div className="relative">
            <input
              type="number"
              value={effect.valueStr}
              onChange={(e) => onChange({ ...effect, valueStr: e.target.value })}
              placeholder={meta.isAbsolute ? '-5' : '+20'}
              className="w-full bg-zinc-800 border border-white/10 rounded-xl px-3 py-2 text-white text-sm placeholder:text-zinc-600 pr-8"
            />
            {!meta.isAbsolute && (
              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 text-xs">%</span>
            )}
          </div>
        </div>
      )}

      <div className="flex items-end pb-0.5">
        <button onClick={onRemove} className="p-2 text-zinc-600 hover:text-red-400 transition-colors">
          <Trash2 size={16} />
        </button>
      </div>

      {/* Help text */}
      <div className="w-full text-[11px] text-zinc-600 -mt-1">{meta.help}</div>
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function AdminNewsPage() {
  const { postAdminNews, deleteAdminNews, adminNews, activeEffects } = useNewsStore();
  const { day } = usePlayerStore();

  const [headline, setHeadline] = useState('');
  const [body, setBody] = useState('');
  const [category, setCategory] = useState<NewsCategory>('Technology');
  const [bias, setBias] = useState<NewsBias>('Neutral');
  const [delayDays, setDelayDays] = useState(1);
  const [durationDays, setDurationDays] = useState(3);
  const [effects, setEffects] = useState<EffectInput[]>([]);
  const [posted, setPosted] = useState(false);
  const [preview, setPreview] = useState(false);

  const addEffect = () =>
    setEffects((prev) => [...prev, { type: 'projectRevenue', targetId: '', targetSector: '', valueStr: '' }]);

  const updateEffect = (i: number, e: EffectInput) =>
    setEffects((prev) => prev.map((x, idx) => (idx === i ? e : x)));

  const removeEffect = (i: number) =>
    setEffects((prev) => prev.filter((_, idx) => idx !== i));

  const handlePost = () => {
    if (!headline.trim()) return;

    const builtEffects: NewsEffect[] = effects
      .filter((e) => e.valueStr !== '' || e.type === 'spawnOpportunity')
      .map((e) => {
        const meta = EFFECT_META[e.type];
        const built: NewsEffect = {
          type: e.type,
          value: parseEffectValue(meta, e.valueStr),
          label: meta.label,
        };
        if (e.targetId) built.targetId = e.targetId;
        if (e.targetSector) built.targetSector = e.targetSector;
        return built;
      });

    postAdminNews(
      {
        headline: { id: headline, en: headline },
        body: { id: body, en: body },
        category,
        bias,
        effectDelayDays: delayDays,
        effectDurationDays: durationDays,
        effects: builtEffects,
        isTrue: true,
      },
      day
    );

    setHeadline('');
    setBody('');
    setEffects([]);
    setPosted(true);
    setTimeout(() => setPosted(false), 3000);
  };

  return (
    <div className="p-8 max-w-4xl mx-auto">
      <div className="flex items-center gap-4 mb-8">
        <Link href="/admin" className="text-zinc-500 hover:text-white transition-colors">
          <ArrowLeft size={20} />
        </Link>
        <div>
          <h1 className="text-2xl font-black text-white">News Maker</h1>
          <p className="text-zinc-500 text-sm">Hari game sekarang: <span className="text-emerald-400 font-bold">Day {day}</span></p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-8">
        {/* ── Form ── */}
        <div className="lg:col-span-3 flex flex-col gap-6">
          {/* Headline */}
          <div>
            <label className="text-[10px] text-zinc-500 font-bold uppercase tracking-widest mb-2 block">Headline Berita</label>
            <input
              type="text"
              value={headline}
              onChange={(e) => setHeadline(e.target.value)}
              placeholder="Tulis headline yang menarik perhatian..."
              className="w-full bg-zinc-900 border border-white/10 rounded-2xl px-4 py-3 text-white placeholder:text-zinc-600 focus:border-emerald-500/50 focus:outline-none"
            />
          </div>

          {/* Body */}
          <div>
            <label className="text-[10px] text-zinc-500 font-bold uppercase tracking-widest mb-2 block">Isi Berita</label>
            <textarea
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Detail berita, analisa, atau konteks situasi..."
              rows={4}
              className="w-full bg-zinc-900 border border-white/10 rounded-2xl px-4 py-3 text-white placeholder:text-zinc-600 focus:border-emerald-500/50 focus:outline-none resize-none"
            />
          </div>

          {/* Category + Bias */}
          <div className="flex gap-4">
            <div className="flex-1">
              <label className="text-[10px] text-zinc-500 font-bold uppercase tracking-widest mb-2 block">Kategori</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as NewsCategory)}
                className="w-full bg-zinc-900 border border-white/10 rounded-2xl px-4 py-3 text-white"
              >
                {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div className="flex-1">
              <label className="text-[10px] text-zinc-500 font-bold uppercase tracking-widest mb-2 block">Tone Berita</label>
              <select
                value={bias}
                onChange={(e) => setBias(e.target.value as NewsBias)}
                className="w-full bg-zinc-900 border border-white/10 rounded-2xl px-4 py-3 text-white"
              >
                {BIASES.map((b) => <option key={b} value={b}>{b}</option>)}
              </select>
            </div>
          </div>

          {/* Delay + Duration */}
          <div className="flex gap-4">
            <div className="flex-1">
              <label className="text-[10px] text-zinc-500 font-bold uppercase tracking-widest mb-2 flex items-center gap-1">
                <Clock size={10} /> Delay Efek (hari)
              </label>
              <input
                type="number"
                min={0}
                max={7}
                value={delayDays}
                onChange={(e) => setDelayDays(parseInt(e.target.value) || 0)}
                className="w-full bg-zinc-900 border border-white/10 rounded-2xl px-4 py-3 text-white"
              />
              <p className="text-[11px] text-zinc-600 mt-1">Efek mulai hari ke-{day + delayDays}</p>
            </div>
            <div className="flex-1">
              <label className="text-[10px] text-zinc-500 font-bold uppercase tracking-widest mb-2 flex items-center gap-1">
                <Zap size={10} /> Durasi (hari)
              </label>
              <input
                type="number"
                min={1}
                max={30}
                value={durationDays}
                onChange={(e) => setDurationDays(parseInt(e.target.value) || 1)}
                className="w-full bg-zinc-900 border border-white/10 rounded-2xl px-4 py-3 text-white"
              />
              <p className="text-[11px] text-zinc-600 mt-1">Berakhir hari ke-{day + delayDays + durationDays}</p>
            </div>
          </div>

          {/* Effects Builder */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <label className="text-[10px] text-zinc-500 font-bold uppercase tracking-widest flex items-center gap-1">
                <Zap size={10} /> Efek ke Game ({effects.length})
              </label>
              <button
                onClick={addEffect}
                className="flex items-center gap-1.5 text-xs text-emerald-400 hover:text-emerald-300 font-bold transition-colors"
              >
                <Plus size={14} /> Tambah Efek
              </button>
            </div>
            <div className="flex flex-col gap-3">
              {effects.length === 0 && (
                <div className="text-center py-6 text-zinc-600 text-sm border border-dashed border-white/10 rounded-2xl">
                  Berita tanpa efek hanya tampil di feed — tidak mengubah game.
                </div>
              )}
              {effects.map((e, i) => (
                <EffectRow
                  key={i}
                  effect={e}
                  onChange={(updated) => updateEffect(i, updated)}
                  onRemove={() => removeEffect(i)}
                />
              ))}
            </div>
          </div>

          {/* Post Button */}
          <button
            onClick={handlePost}
            disabled={!headline.trim()}
            className="flex items-center justify-center gap-2 w-full py-4 rounded-2xl font-black text-sm uppercase tracking-widest transition-all
              bg-emerald-500 hover:bg-emerald-400 text-black disabled:opacity-30 disabled:cursor-not-allowed"
          >
            <Send size={16} />
            {posted ? '✓ Berhasil Dipost!' : `Post Berita — Efek Mulai Hari ${day + delayDays}`}
          </button>
        </div>

        {/* ── Sidebar: Active Effects + History ── */}
        <div className="lg:col-span-2 flex flex-col gap-6">

          {/* Active Effects Monitor */}
          <div className="bg-zinc-900 border border-white/5 rounded-3xl p-5">
            <h3 className="text-xs font-black text-zinc-400 uppercase tracking-widest mb-4">Efek Aktif Sekarang</h3>
            {activeEffects.filter(e => e.activeSince <= day && e.activeUntil > day).length === 0 ? (
              <p className="text-zinc-600 text-xs">Tidak ada efek yang sedang berjalan.</p>
            ) : (
              <div className="flex flex-col gap-2">
                {activeEffects
                  .filter(e => e.activeSince <= day && e.activeUntil > day)
                  .map((ae, i) => {
                    const meta = EFFECT_META[ae.effect.type];
                    const isMultiplier = !meta.isAbsolute && ae.effect.type !== 'spawnOpportunity';
                    const displayVal = isMultiplier
                      ? `${ae.effect.value >= 1 ? '+' : ''}${((ae.effect.value - 1) * 100).toFixed(0)}%`
                      : `${ae.effect.value > 0 ? '+' : ''}${ae.effect.value}`;
                    return (
                      <div key={i} className="flex items-center justify-between gap-2 bg-white/5 rounded-xl px-3 py-2">
                        <div className="flex-1 min-w-0">
                          <div className="text-[11px] text-white font-bold truncate">{meta.label}</div>
                          <div className="text-[10px] text-zinc-500 truncate">{ae.newsHeadline}</div>
                        </div>
                        <span className={`text-xs font-black tabular-nums ${ae.effect.value >= 1 || (meta.isAbsolute && ae.effect.value >= 0) ? 'text-emerald-400' : 'text-red-400'}`}>
                          {displayVal}
                        </span>
                        <span className="text-[10px] text-zinc-600 whitespace-nowrap">→d{ae.activeUntil}</span>
                      </div>
                    );
                  })}
              </div>
            )}
          </div>

          {/* Pending Effects */}
          {activeEffects.filter(e => e.activeSince > day).length > 0 && (
            <div className="bg-zinc-900 border border-amber-500/20 rounded-3xl p-5">
              <h3 className="text-xs font-black text-amber-400 uppercase tracking-widest mb-4">Menunggu Aktif</h3>
              <div className="flex flex-col gap-2">
                {activeEffects
                  .filter(e => e.activeSince > day)
                  .map((ae, i) => (
                    <div key={i} className="flex items-center justify-between gap-2 bg-white/5 rounded-xl px-3 py-2">
                      <div className="flex-1 min-w-0">
                        <div className="text-[11px] text-white font-bold truncate">{EFFECT_META[ae.effect.type].label}</div>
                        <div className="text-[10px] text-zinc-500 truncate">{ae.newsHeadline}</div>
                      </div>
                      <span className="text-[10px] text-amber-400 whitespace-nowrap">mulai d{ae.activeSince}</span>
                    </div>
                  ))}
              </div>
            </div>
          )}

          {/* Posted News History */}
          <div className="bg-zinc-900 border border-white/5 rounded-3xl p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xs font-black text-zinc-400 uppercase tracking-widest">Riwayat Post ({adminNews.length})</h3>
              <button onClick={() => setPreview(!preview)} className="text-[10px] text-zinc-500 hover:text-white flex items-center gap-1 transition-colors">
                <Eye size={10} /> {preview ? 'Sembunyikan' : 'Tampilkan'}
              </button>
            </div>
            {preview && (
              <div className="flex flex-col gap-3 max-h-[400px] overflow-y-auto">
                {adminNews.length === 0 && (
                  <p className="text-zinc-600 text-xs">Belum ada berita yang dipost.</p>
                )}
                {adminNews.map((n) => (
                  <div key={n.id} className="bg-white/5 rounded-2xl p-3">
                    <div className="flex items-start justify-between gap-2 mb-1">
                      <p className="text-xs text-white font-bold leading-snug flex-1">{n.headline.id}</p>
                      <button
                        onClick={() => deleteAdminNews(n.id)}
                        className="text-zinc-600 hover:text-red-400 transition-colors shrink-0"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${BIAS_COLOR[n.bias]}`}>{n.bias}</span>
                      <span className="text-[10px] text-zinc-600">{n.category}</span>
                      <span className="text-[10px] text-zinc-600">Day {n.day}</span>
                      {n.effects && n.effects.length > 0 && (
                        <span className="text-[10px] text-amber-400">{n.effects.length} efek</span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
