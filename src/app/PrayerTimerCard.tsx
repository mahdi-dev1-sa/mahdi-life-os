'use client';

import React, { useEffect, useState } from 'react';
import { Bell, BellOff, Minus, Moon, Plus, SlidersHorizontal, Volume2 } from 'lucide-react';
import { getPrayerSummary } from '@/lib/prayer';

export interface PrayerCfg {
  adhanOffset: number;
  iqamahDelay: number;
}

type Field = 'adhanOffset' | 'iqamahDelay';

interface Props {
  isAr: boolean;
  settings: Record<string, PrayerCfg>;
  names: Record<string, string>;
  alarmEnabled: boolean;
  showEditor: boolean;
  onAdjust: (prayer: string, field: Field, delta: number) => void;
  onToggleAlarm: () => void;
  onToggleEditor: () => void;
  onPreview: (title: string, subtitle: string) => void;
}

const DEFAULT_CFG: PrayerCfg = { adhanOffset: 0, iqamahDelay: 15 };
const LIME = '#a3e635';
const VIOLET = '#b9a6ff';

const toMin = (hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
};

const fmt = (min: number) => {
  const m = ((min % 1440) + 1440) % 1440;
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
};

const pad = (n: number) => String(n).padStart(2, '0');

interface Slot {
  nameAr: string;
  adhan: number; // دقائق منذ منتصف الليل (قد تتجاوز 1440 لفجر الغد)
  iqama: number;
}

function AnalogClock({ min, color, glow, isAr }: { min: number; color: string; glow: boolean; isAr: boolean }) {
  const m = ((min % 1440) + 1440) % 1440;
  const hourDeg = ((m % 720) / 720) * 360;
  const minDeg = (m % 60) * 6;
  const digits = isAr ? ['١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩', '١٠', '١١', '١٢'] : ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12'];

  return (
    <svg
      viewBox="0 0 100 100"
      className="w-full h-full"
      style={glow ? { filter: `drop-shadow(0 0 7px ${color}66)` } : undefined}
    >
      <circle cx="50" cy="50" r="48" fill="#0d0b1a" stroke={color} strokeOpacity={glow ? 0.9 : 0.4} strokeWidth="2" />
      {Array.from({ length: 60 }).map((_, i) => {
        const long = i % 5 === 0;
        return (
          <line
            key={i}
            x1="50"
            y1="4"
            x2="50"
            y2={long ? 11 : 7}
            stroke={color}
            strokeWidth={long ? 2 : 0.8}
            strokeOpacity={long ? 1 : 0.5}
            transform={`rotate(${i * 6} 50 50)`}
          />
        );
      })}
      {digits.map((d, i) => {
        const a = ((i + 1) * 30 * Math.PI) / 180;
        return (
          <text
            key={i}
            x={50 + 31 * Math.sin(a)}
            y={50 - 31 * Math.cos(a) + 2.5}
            textAnchor="middle"
            fontSize="7"
            fill="#e2e8f0"
            fillOpacity="0.85"
          >
            {d}
          </text>
        );
      })}
      <line x1="50" y1="50" x2="50" y2="29" stroke={color} strokeWidth="4" strokeLinecap="round" transform={`rotate(${hourDeg} 50 50)`} />
      <line x1="50" y1="50" x2="50" y2="17" stroke="#ffffff" strokeWidth="2.5" strokeLinecap="round" transform={`rotate(${minDeg} 50 50)`} />
      <circle cx="50" cy="50" r="3.5" fill={color} />
    </svg>
  );
}

export default function PrayerTimerCard({
  isAr,
  settings,
  names,
  alarmEnabled,
  showEditor,
  onAdjust,
  onToggleAlarm,
  onToggleEditor,
  onPreview,
}: Props) {
  const [now, setNow] = useState<Date | null>(null);

  // تحديث كل ثانية ليعمل العدّاد طوال اليوم
  useEffect(() => {
    setNow(new Date());
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  if (!now) return null;

  const cfgOf = (nameAr: string) => settings[nameAr] || DEFAULT_CFG;
  const toSlot = (nameAr: string, time: string, shift = 0): Slot => {
    const cfg = cfgOf(nameAr);
    const adhan = toMin(time) + cfg.adhanOffset + shift;
    return { nameAr, adhan, iqama: adhan + cfg.iqamahDelay };
  };

  const today = getPrayerSummary(now).allToday;
  const slots = today.map((p) => toSlot(p.nameAr, p.time));

  const tomorrowDate = new Date(now);
  tomorrowDate.setDate(tomorrowDate.getDate() + 1);
  const tomorrowFajr = getPrayerSummary(tomorrowDate).allToday[0];

  const nowSec = now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds();

  // الصلاة الجارية (بين الأذان والإقامة) أو الصلاة القادمة، وفجر الغد بعد العشاء
  let slot: Slot | undefined = slots.find((s) => nowSec >= s.adhan * 60 && nowSec < s.iqama * 60);
  let phase: 'adhan' | 'iqama' = 'iqama';
  if (!slot) {
    phase = 'adhan';
    slot = slots.find((s) => s.adhan * 60 > nowSec);
  }
  if (!slot) {
    slot = toSlot(tomorrowFajr.nameAr, tomorrowFajr.time, 1440);
  }

  const target = phase === 'iqama' ? slot.iqama : slot.adhan;
  const remainSec = Math.max(0, target * 60 - nowSec);
  const rh = Math.floor(remainSec / 3600);
  const rm = Math.floor((remainSec % 3600) / 60);
  const rs = remainSec % 60;
  const remainText = rh > 0 ? `${rh}:${pad(rm)}:${pad(rs)}` : `${pad(rm)}:${pad(rs)}`;

  const label = (n: string) => (isAr ? n : names[n] || n);
  const slotLabel = label(slot.nameAr);
  const adhanStr = fmt(slot.adhan);
  const iqamaStr = fmt(slot.iqama);

  const countdownBadge = (
    <span
      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold whitespace-nowrap"
      style={{ backgroundColor: LIME, color: '#10210a' }}
    >
      {isAr ? 'متبقي:' : 'Left:'} <span dir="ltr">{remainText}</span>
    </span>
  );

  const mutedPill = (text: string) => (
    <span className="inline-flex px-2.5 py-1 rounded-full text-[11px] whitespace-nowrap bg-white/10 text-slate-300 border border-white/10">
      {text}
    </span>
  );

  const adjustBtn = (pos: string, onClick: () => void, plus: boolean, color: string) => (
    <button
      onClick={onClick}
      aria-label={plus ? '+1' : '-1'}
      className={`absolute ${pos} w-6 h-6 rounded-full flex items-center justify-center bg-[#1b1830] border border-white/15 active:scale-90 transition-transform`}
      style={{ color }}
    >
      {plus ? <Plus className="w-3.5 h-3.5" /> : <Minus className="w-3.5 h-3.5" />}
    </button>
  );

  const adhanCol = (
    <div className="flex items-center gap-2 min-w-0">
      <div className="flex flex-col items-start gap-1.5 min-w-0">
        <span className="text-xs text-slate-300">{isAr ? 'الأذان' : 'Adhan'}</span>
        <span className="text-2xl font-extrabold text-white leading-none" dir="ltr">{adhanStr}</span>
        {phase === 'adhan' ? countdownBadge : mutedPill(isAr ? `أذان ${slotLabel}` : `${slotLabel} Adhan`)}
      </div>
      <div className="relative w-[76px] h-[76px] shrink-0">
        <AnalogClock min={slot.adhan} color={VIOLET} glow={phase === 'adhan'} isAr={isAr} />
        {adjustBtn('-top-1.5 -left-1.5', () => onAdjust(slot!.nameAr, 'adhanOffset', 1), true, VIOLET)}
        {adjustBtn('-bottom-1.5 -left-1.5', () => onAdjust(slot!.nameAr, 'adhanOffset', -1), false, VIOLET)}
      </div>
    </div>
  );

  const iqamaCol = (
    <div className="flex items-center gap-2 min-w-0">
      <div className="flex flex-col items-start gap-1.5 min-w-0">
        <span className="text-xs text-slate-300">{isAr ? 'الإقامة' : 'Iqamah'}</span>
        <span className="text-2xl font-extrabold text-white leading-none" dir="ltr">{iqamaStr}</span>
        {phase === 'iqama' ? countdownBadge : mutedPill(isAr ? `إقامة ${slotLabel}` : `${slotLabel} Iqamah`)}
      </div>
      <div className="relative w-[76px] h-[76px] shrink-0">
        <AnalogClock min={slot.iqama} color={LIME} glow={phase === 'iqama'} isAr={isAr} />
        {adjustBtn('-top-1.5 -left-1.5', () => onAdjust(slot!.nameAr, 'iqamahDelay', 1), true, LIME)}
        {adjustBtn('-bottom-1.5 -left-1.5', () => onAdjust(slot!.nameAr, 'iqamahDelay', -1), false, LIME)}
      </div>
    </div>
  );

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-1.5 text-sm font-semibold text-white">
          <Moon className="w-4 h-4 text-[#a3e635]" />
          <span>
            {phase === 'iqama' ? (isAr ? 'الصلاة الحالية:' : 'Current prayer:') : isAr ? 'الصلاة القادمة:' : 'Next prayer:'}{' '}
            <b>{slotLabel}</b>
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={onToggleEditor}
            className={`w-9 h-9 rounded-full border flex items-center justify-center transition-all ${
              showEditor ? 'bg-[#7c5cff] border-[#9d85ff] text-white' : 'bg-white/10 border-white/15 text-slate-200'
            }`}
          >
            <SlidersHorizontal className="w-4 h-4" />
          </button>
          <button
            onClick={() =>
              onPreview(
                isAr ? `معاينة أذان ${slotLabel}` : `${slotLabel} Adhan Preview`,
                `Adhan ${adhanStr} • Iqamah ${iqamaStr}`
              )
            }
            className="w-9 h-9 rounded-full bg-white/10 border border-white/15 text-slate-200 flex items-center justify-center"
          >
            <Volume2 className="w-4 h-4" />
          </button>
          <button
            onClick={onToggleAlarm}
            className={`w-11 h-11 rounded-full flex items-center justify-center border transition-all ${
              alarmEnabled
                ? 'bg-[#5b3fd6] border-[#9d85ff] text-white shadow-[0_0_18px_rgba(124,92,255,0.55)]'
                : 'bg-slate-900/70 border-slate-700 text-slate-500'
            }`}
          >
            {alarmEnabled ? <Bell className="w-5 h-5" /> : <BellOff className="w-5 h-5" />}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 mb-4">
        {adhanCol}
        <div className="w-px self-stretch bg-white/10" />
        {iqamaCol}
      </div>

      <div className="grid grid-cols-5 gap-1.5 text-center">
        {slots.map((s) => {
          const active = s.nameAr === slot!.nameAr;
          return (
            <div
              key={s.nameAr}
              className={`py-2 px-1 rounded-2xl text-[10px] leading-tight transition-all ${
                active
                  ? 'bg-[#7c5cff]/30 border border-[#9d85ff] text-white font-bold shadow-[0_0_12px_rgba(124,92,255,0.35)]'
                  : 'bg-[#0b0a14]/80 border border-slate-800/80 text-slate-400'
              }`}
            >
              <div>{label(s.nameAr)}</div>
              <div dir="ltr" className="mt-0.5 text-[11px]">{fmt(s.adhan)}</div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
