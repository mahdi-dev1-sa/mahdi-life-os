'use client';

import React, { useEffect, useState } from 'react';
import { Bell, BellOff, Moon, SlidersHorizontal, Volume2 } from 'lucide-react';
import { getPrayerSummary } from '@/lib/prayer';
import { testNativeAlarm, TestKind } from './prayerAlarms';

export interface PrayerCfg {
  adhanOffset: number;
  iqamahDelay: number;
}

interface Props {
  isAr: boolean;
  settings: Record<string, PrayerCfg>;
  names: Record<string, string>;
  alarmEnabled: boolean;
  showEditor: boolean;
  onAdjust?: (prayer: string, field: 'adhanOffset' | 'iqamahDelay', delta: number) => void;
  onToggleAlarm: () => void;
  onToggleEditor: () => void;
  onPreview: (title: string, subtitle: string) => void;
}

const DEFAULT_CFG: PrayerCfg = { adhanOffset: 0, iqamahDelay: 15 };
const LIME = '#a3e635';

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

export default function PrayerTimerCard({
  isAr,
  settings,
  names,
  alarmEnabled,
  showEditor,
  onToggleAlarm,
  onToggleEditor,
  onPreview,
}: Props) {
  const [now, setNow] = useState<Date | null>(null);
  const [testMsg, setTestMsg] = useState('');
  const [testBusy, setTestBusy] = useState(false);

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
      className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold whitespace-nowrap"
      style={{ backgroundColor: LIME, color: '#10210a' }}
    >
      {isAr ? 'متبقي:' : 'Left:'} <span dir="ltr">{remainText}</span>
    </span>
  );

  const mutedPill = (text: string) => (
    <span className="inline-flex px-3 py-1 rounded-full text-xs whitespace-nowrap bg-white/10 text-slate-300 border border-white/10">
      {text}
    </span>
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

      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 mb-4">
        <div className="flex flex-col items-start gap-2">
          <span className="text-xs text-slate-300">{isAr ? 'الأذان' : 'Adhan'}</span>
          <span className="text-3xl font-extrabold text-white leading-none" dir="ltr">{adhanStr}</span>
          {phase === 'adhan' ? countdownBadge : mutedPill(isAr ? `أذان ${slotLabel}` : `${slotLabel} Adhan`)}
        </div>

        <div className="w-px self-stretch bg-white/10" />

        <div className="flex flex-col items-start gap-2">
          <span className="text-xs text-slate-300">{isAr ? 'الإقامة' : 'Iqamah'}</span>
          <span className="text-3xl font-extrabold text-white leading-none" dir="ltr">{iqamaStr}</span>
          {phase === 'iqama' ? countdownBadge : mutedPill(isAr ? `إقامة ${slotLabel}` : `${slotLabel} Iqamah`)}
        </div>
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

      {showEditor && (
        <div className="mt-4 pt-3 border-t border-white/10 space-y-2">
          <div className="text-[11px] text-slate-400">
            {isAr ? 'اختبار إشعارات الأذان خارج التطبيق (تجريبي)' : 'Native adhan notification tests (experimental)'}
          </div>
          <div className="grid grid-cols-2 gap-2">
            {(
              [
                ['check', isAr ? '1) فحص الإشعارات' : '1) Check'],
                ['clear', isAr ? '2) حذف المجدول القديم' : '2) Clear old'],
                ['plain', isAr ? '3) اختبار بصوت عادي' : '3) Plain sound'],
                ['adhan', isAr ? '4) اختبار بصوت الأذان' : '4) Adhan sound'],
                ['service', isAr ? '5) أذان بالخدمة الصوتية' : '5) Adhan service'],
              ] as [TestKind, string][]
            ).map(([kind, text]) => (
              <button
                key={kind}
                disabled={testBusy}
                onClick={async () => {
                  setTestBusy(true);
                  setTestMsg(isAr ? 'جارٍ التنفيذ...' : 'Running...');
                  setTestMsg(await testNativeAlarm(kind, isAr));
                  setTestBusy(false);
                }}
                className="py-2 px-2 rounded-xl text-xs bg-white/10 border border-white/15 text-slate-100 active:scale-95 disabled:opacity-50"
              >
                {text}
              </button>
            ))}
          </div>
          {testMsg && (
            <div className="text-[11px] text-slate-200 break-words" dir="auto">
              {testMsg}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
