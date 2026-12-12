'use client';

import React, { useEffect, useState } from 'react';

export type DayView = 'focus' | 'morning' | 'all' | 'evening';

interface Props {
  isAr: boolean;
  view: DayView;
  onViewChange: (v: DayView) => void;
  done: number;
  total: number;
}

interface Day {
  num: string;
  name: string;
  today: boolean;
}

// التاريخ يُقرأ بعد التحميل فقط (قيود Next.js على new Date أثناء البناء)
function buildDays(isAr: boolean): Day[] {
  const now = new Date();
  const fmt = new Intl.DateTimeFormat(isAr ? 'ar-DZ-u-nu-latn' : 'en-US', { weekday: isAr ? 'long' : 'short' });
  const out: Day[] = [];
  for (let i = 1; i >= -6; i--) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i);
    out.push({
      num: String(d.getDate()),
      name: isAr ? fmt.format(d).replace(/^ال/, '') : fmt.format(d),
      today: i === 0,
    });
  }
  return out;
}

export default function DayHeader({ isAr, view, onViewChange, done, total }: Props) {
  const [days, setDays] = useState<Day[]>([]);
  useEffect(() => {
    setDays(buildDays(isAr));
  }, [isAr]);

  const chips: { id: DayView; ar: string; en: string }[] = [
    { id: 'focus', ar: 'جلسة تركيز', en: 'Focus' },
    { id: 'morning', ar: 'الصباح', en: 'Morning' },
    { id: 'all', ar: 'طوال اليوم', en: 'All day' },
    { id: 'evening', ar: 'المساء', en: 'Evening' },
  ];

  return (
    <div className="space-y-3">
      <style>{`
        @keyframes dh-glow { 0%,100% { opacity:.55; transform:scale(1) } 50% { opacity:.95; transform:scale(1.08) } }
        @keyframes dh-bird { 0%,100% { transform:translate(0,0) } 50% { transform:translate(6px,-5px) } }
      `}</style>

      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold text-white">{isAr ? 'اليوم • التركيز والمهام' : 'Today • Focus & Tasks'}</h1>
        <span className="px-3 py-1 rounded-full border border-[#7c5cff]/50 bg-[#7c5cff]/15 text-xs font-bold text-[#c4b5fd]" dir="ltr">
          {done}/{total}
        </span>
      </div>

      <div className="flex justify-between gap-1" dir="rtl">
        {days.map((d, i) => (
          <div
            key={i}
            className="flex flex-col items-center justify-center rounded-full w-[11.5%] min-w-[38px] py-2.5 gap-1.5"
            style={
              d.today
                ? { background: 'linear-gradient(180deg,#8b5cf6,#6d4aff)', boxShadow: '0 0 18px rgba(124,92,255,.55)' }
                : undefined
            }
          >
            <span className={`text-[10.5px] ${d.today ? 'text-white font-bold' : 'text-slate-400'}`}>{d.name}</span>
            <span className={`text-sm font-semibold ${d.today ? 'text-white' : 'text-slate-300'}`} dir="ltr">
              {d.num}
            </span>
          </div>
        ))}
      </div>

      <div className="relative w-full h-[150px] overflow-hidden" aria-hidden="true"
        style={{ WebkitMaskImage: 'radial-gradient(ellipse 78% 85% at 50% 60%, #000 55%, transparent 100%)', maskImage: 'radial-gradient(ellipse 78% 85% at 50% 60%, #000 55%, transparent 100%)' }}>
        <svg viewBox="0 0 400 150" preserveAspectRatio="xMidYMax slice" className="absolute inset-0 w-full h-full">
          <defs>
            <radialGradient id="dhMoon" cx=".35" cy=".3" r=".8">
              <stop offset="0" stopColor="#e9d5ff" />
              <stop offset="1" stopColor="#8b5cf6" />
            </radialGradient>
            <radialGradient id="dhHalo" cx=".5" cy=".5" r=".5">
              <stop offset="0" stopColor="#a78bfa" stopOpacity=".55" />
              <stop offset="1" stopColor="#a78bfa" stopOpacity="0" />
            </radialGradient>
            <linearGradient id="dhHill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#3b2578" />
              <stop offset="1" stopColor="#120c2c" />
            </linearGradient>
            <linearGradient id="dhFade" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#0b0a1a" stopOpacity="0" />
              <stop offset="1" stopColor="#0b0a1a" stopOpacity=".9" />
            </linearGradient>
          </defs>

          <g style={{ transformOrigin: '200px 52px', animation: 'dh-glow 5s ease-in-out infinite' }}>
            <circle cx="200" cy="52" r="42" fill="url(#dhHalo)" />
          </g>
          <circle cx="200" cy="52" r="16" fill="url(#dhMoon)" />

          <path d="M0 100 Q40 50 90 78 Q130 40 175 76 Q215 52 260 80 Q310 44 360 78 Q385 66 400 84 L400 150 L0 150Z" fill="#1a1238" opacity=".85" />
          <path d="M0 112 Q70 84 150 104 Q230 126 300 98 Q360 80 400 100 L400 150 L0 150Z" fill="url(#dhHill)" />

          {[[52, 88, 1], [330, 82, 1.35], [252, 104, 0.8]].map(([x, y, s], i) => (
            <g key={i} transform={`translate(${x} ${y}) scale(${s})`}>
              <rect x="-1.5" y="10" width="3" height="16" fill="#2a1a5c" />
              <ellipse cx="0" cy="2" rx="13" ry="16" fill="#4c2d9e" />
              <ellipse cx="3" cy="0" rx="3" ry="2" fill="#a78bfa" transform="rotate(-30 3 0)" />
              <ellipse cx="-4" cy="7" rx="2.5" ry="1.6" fill="#a78bfa" transform="rotate(25 -4 7)" />
            </g>
          ))}

          <g style={{ animation: 'dh-bird 6s ease-in-out infinite' }}>
            <path d="M150 72 q6 -8 14 0 q-7 -3 -14 0z" fill="#b794ff" />
            <path d="M222 100 q8 -12 20 -2 q-10 -4 -20 2z" fill="#c4b5fd" />
            <path d="M118 36 q4 -5 9 0 q-5 -2 -9 0z" fill="#8b6bd6" />
          </g>
          <rect x="0" y="110" width="400" height="40" fill="url(#dhFade)" />
        </svg>
      </div>

      <div className="flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none]" dir="rtl">
        {chips.map((c) => {
          const active = c.id === view;
          return (
            <button
              key={c.id}
              onClick={() => onViewChange(c.id)}
              className="shrink-0 px-5 py-2.5 rounded-full text-sm font-semibold transition-all active:scale-95"
              style={
                active
                  ? { background: 'linear-gradient(90deg,#9061f9,#7c5cff)', color: '#fff', boxShadow: '0 0 16px rgba(124,92,255,.5)' }
                  : { border: '1px solid rgba(255,255,255,.14)', color: '#cbd5e1', background: 'rgba(255,255,255,.03)' }
              }
            >
              {isAr ? c.ar : c.en}
            </button>
          );
        })}
      </div>
    </div>
  );
}
