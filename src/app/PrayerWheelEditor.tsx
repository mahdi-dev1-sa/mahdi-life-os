'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Bell, Clock, RotateCcw } from 'lucide-react';

export interface WheelCfg {
  adhanOffset: number;
  iqamahDelay: number;
}

interface Props {
  isAr: boolean;
  prayers: { nameAr: string; time: string }[];
  settings: Record<string, WheelCfg>;
  defaults: Record<string, WheelCfg>;
  names: Record<string, string>;
  onSet: (prayer: string, patch: Partial<WheelCfg>) => void;
}

const ITEM = 40;
const VISIBLE = 5;
const HEIGHT = ITEM * VISIBLE;
const pad = (n: number) => String(n).padStart(2, '0');
const mod = (n: number) => ((n % 1440) + 1440) % 1440;
const toMin = (hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
};
const fmt = (min: number) => `${pad(Math.floor(mod(min) / 60))}:${pad(mod(min) % 60)}`;

function Wheel({ count, value, onChange }: { count: number; value: number; onChange: (v: number) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const touching = useRef(false);
  const [live, setLive] = useState(value);

  useEffect(() => {
    const el = ref.current;
    if (!el || touching.current) return;
    el.scrollTop = value * ITEM;
    setLive(value);
  }, [value]);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    []
  );

  const onScroll = () => {
    const el = ref.current;
    if (!el) return;
    const i = Math.max(0, Math.min(count - 1, Math.round(el.scrollTop / ITEM)));
    setLive(i);
    touching.current = true;
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      touching.current = false;
      if (i !== value) onChange(i);
    }, 150);
  };

  return (
    <div className="relative" style={{ height: HEIGHT, width: 96 }}>
      <div
        className="absolute inset-x-0 rounded-xl bg-white/5 pointer-events-none"
        style={{ top: ITEM * 2, height: ITEM }}
      />
      <div
        ref={ref}
        onScroll={onScroll}
        dir="ltr"
        className="absolute inset-0 overflow-y-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        style={{
          scrollSnapType: 'y mandatory',
          WebkitMaskImage: 'linear-gradient(transparent, #000 30%, #000 70%, transparent)',
          maskImage: 'linear-gradient(transparent, #000 30%, #000 70%, transparent)',
        }}
      >
        <div style={{ height: ITEM * 2 }} />
        {Array.from({ length: count }, (_, i) => {
          const d = Math.abs(i - live);
          return (
            <div
              key={i}
              style={{
                height: ITEM,
                scrollSnapAlign: 'center',
                fontSize: d === 0 ? 32 : d === 1 ? 22 : 18,
              }}
              className={`flex items-center justify-center tabular-nums ${d === 0 ? 'text-white font-medium' : 'text-slate-500'}`}
            >
              {pad(i)}
            </div>
          );
        })}
        <div style={{ height: ITEM * 2 }} />
      </div>
    </div>
  );
}

export default function PrayerWheelEditor({ isAr, prayers, settings, defaults, names, onSet }: Props) {
  const [tab, setTab] = useState<'adhan' | 'iqama'>('adhan');
  const [selected, setSelected] = useState(prayers[0]?.nameAr);

  const p = prayers.find((x) => x.nameAr === selected) || prayers[0];
  if (!p) return null;

  const cfg = settings[p.nameAr] || defaults[p.nameAr] || { adhanOffset: 0, iqamahDelay: 15 };
  const base = toMin(p.time);
  const adhan = mod(base + cfg.adhanOffset);
  const iqama = mod(adhan + cfg.iqamahDelay);
  const shown = tab === 'adhan' ? adhan : iqama;
  const label = (n: string) => (isAr ? n : names[n] || n);

  const change = (h: number, m: number) => {
    const chosen = h * 60 + m;
    if (tab === 'adhan') {
      const offset = ((chosen - base + 720) % 1440 + 1440) % 1440 - 720;
      onSet(p.nameAr, { adhanOffset: offset });
    } else {
      const delay = mod(chosen - adhan);
      onSet(p.nameAr, { iqamahDelay: delay === 0 ? 1 : delay });
    }
  };

  const tabBtn = (id: 'adhan' | 'iqama', text: string, Icon: typeof Bell) => (
    <button
      key={id}
      type="button"
      onClick={() => setTab(id)}
      className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-full text-xs font-bold border transition-all ${
        tab === id ? 'bg-[#5b3fd6] border-[#9d85ff] text-white' : 'bg-white/5 border-white/10 text-slate-300'
      }`}
    >
      <Icon className="w-4 h-4" />
      {text}
    </button>
  );

  return (
    <div className="mt-4 pt-3 border-t border-slate-800 space-y-3">
      <div className="flex gap-2">
        {tabBtn('adhan', isAr ? 'ضبط الأذان' : 'Adhan', Bell)}
        {tabBtn('iqama', isAr ? 'ضبط الإقامة' : 'Iqamah', Clock)}
      </div>

      <div className="grid grid-cols-5 gap-1.5">
        {prayers.map((x) => (
          <button
            key={x.nameAr}
            type="button"
            onClick={() => setSelected(x.nameAr)}
            className={`py-1.5 rounded-xl text-[11px] border ${
              x.nameAr === p.nameAr
                ? 'bg-[#7c5cff]/30 border-[#9d85ff] text-white font-bold'
                : 'bg-[#0b0a14]/80 border-slate-800 text-slate-400'
            }`}
          >
            {label(x.nameAr)}
          </button>
        ))}
      </div>

      <div className="flex items-center justify-center gap-3 rounded-2xl bg-[#0b0a14]/90 border border-slate-800/80 py-2" dir="ltr">
        <Wheel count={24} value={Math.floor(shown / 60)} onChange={(h) => change(h, shown % 60)} />
        <span className="text-3xl text-white">:</span>
        <Wheel count={60} value={shown % 60} onChange={(m) => change(Math.floor(shown / 60), m)} />
      </div>

      <div className="text-center text-[11px] text-slate-300" dir="auto">
        {isAr
          ? `الأذان ${fmt(adhan)} • الإقامة ${fmt(iqama)} (بعد ${cfg.iqamahDelay} دقيقة) • الأصلي ${fmt(base)}`
          : `Adhan ${fmt(adhan)} • Iqamah ${fmt(iqama)} (+${cfg.iqamahDelay}m) • Original ${fmt(base)}`}
      </div>

      <button
        type="button"
        onClick={() => onSet(p.nameAr, defaults[p.nameAr] || { adhanOffset: 0, iqamahDelay: 15 })}
        className="w-full flex items-center justify-center gap-1.5 py-2 rounded-full text-[11px] bg-white/5 border border-white/10 text-slate-300"
      >
        <RotateCcw className="w-3.5 h-3.5" />
        {isAr ? 'إرجاع الوقت الأصلي' : 'Reset to original'}
      </button>
    </div>
  );
}
