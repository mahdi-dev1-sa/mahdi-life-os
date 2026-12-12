'use client';

import React from 'react';
import { Play, Pause, RotateCcw, Timer } from 'lucide-react';

interface Props {
  seconds: number;
  totalSeconds: number;
  accentHex?: string;
  running: boolean;
  sessions: number;
  isAr: boolean;
  onToggle: () => void;
  onReset: () => void;
}

const R = 70;
const CIRC = 2 * Math.PI * R;

// بطاقة التركيز (بومودورو): حلقة بنفسجية ونقطة متحركة على طرف التقدم
export default function FocusOrbit({ seconds, totalSeconds: total, running, sessions, isAr, onToggle, onReset }: Props) {
  const progress = Math.min(1, Math.max(0, 1 - seconds / total));
  const idle = progress === 0 && !running;
  const shown = idle ? 0.68 : progress;
  const angle = (idle ? 0 : progress) * 2 * Math.PI - Math.PI / 2;
  const px = 100 + R * Math.cos(angle);
  const py = 100 + R * Math.sin(angle);
  const mm = String(Math.floor(seconds / 60)).padStart(2, '0');
  const ss = String(seconds % 60).padStart(2, '0');
  const dots = Math.min(sessions, 4);

  return (
    <section
      className="rounded-[28px] px-5 pt-5 pb-5"
      style={{
        background: 'linear-gradient(180deg, #17142b, #0f0d1f)',
        border: '1.5px solid rgba(124,92,255,.35)',
        boxShadow: '0 0 26px rgba(124,58,237,.18)',
      }}
    >
      <div className="flex items-start justify-between">
        <div>
          <h2 className="text-[15px] font-bold text-white">{isAr ? 'جلسة تركيز بومودورو' : 'Pomodoro Focus Session'}</h2>
          <p className="text-xs text-slate-400 mt-0.5">{isAr ? '25 دقيقة' : '25 minutes'}</p>
        </div>
        <Timer className="w-6 h-6 text-[#a78bfa]" />
      </div>

      <div className="relative mx-auto mt-2 w-[220px] h-[220px]">
        <svg viewBox="0 0 200 200" className="absolute inset-0 w-full h-full overflow-visible" aria-hidden="true">
          <defs>
            <linearGradient id="foArc" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#c084fc" />
              <stop offset="1" stopColor="#7c5cff" />
            </linearGradient>
            <radialGradient id="foDot" cx=".35" cy=".3" r=".8">
              <stop offset="0" stopColor="#e9d5ff" />
              <stop offset="1" stopColor="#8b5cf6" />
            </radialGradient>
          </defs>
          <circle cx="100" cy="100" r={R} fill="none" stroke="rgba(255,255,255,.08)" strokeWidth="9" />
          <circle
            cx="100"
            cy="100"
            r={R}
            fill="none"
            stroke="#a855f7"
            strokeOpacity=".22"
            strokeWidth="19"
            strokeLinecap="round"
            strokeDasharray={`${Math.max(CIRC * shown, 0.01)} ${CIRC}`}
            transform="rotate(-90 100 100)"
            style={{ transition: 'stroke-dasharray .9s linear' }}
          />
          <circle
            cx="100"
            cy="100"
            r={R}
            fill="none"
            stroke="url(#foArc)"
            strokeWidth="9"
            strokeLinecap="round"
            strokeDasharray={`${Math.max(CIRC * shown, 0.01)} ${CIRC}`}
            transform="rotate(-90 100 100)"
            style={{ transition: 'stroke-dasharray .9s linear' }}
          />
          <circle cx={px} cy={py} r="18" fill="#a78bfa" fillOpacity=".3" style={{ transition: 'cx .9s linear, cy .9s linear' }} />
          <circle cx={px} cy={py} r="10" fill="url(#foDot)" style={{ transition: 'cx .9s linear, cy .9s linear' }} />
        </svg>

        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <div
            dir="ltr"
            className="text-[40px] leading-none font-extrabold text-white font-mono"
            style={{ textShadow: '0 0 18px rgba(124,92,255,.6)' }}
          >
            {mm}:{ss}
          </div>
          <p className="mt-2 text-[11px] text-slate-400 max-w-[110px] leading-snug">
            {running ? (isAr ? 'جاري التركيز...' : 'Focusing...') : isAr ? 'اضغط بدء لجلسة 25 دقيقة' : 'Press start for 25 min'}
          </p>
        </div>
      </div>

      <div className="mt-1 flex items-center justify-center gap-3 text-xs text-slate-300">
        <span>{isAr ? `${sessions} جلسات اليوم` : `${sessions} sessions today`}</span>
        <span className="flex gap-2">
          {[0, 1, 2, 3].map((i) => (
            <span
              key={i}
              className="w-2.5 h-2.5 rounded-full"
              style={{
                background: i < dots ? '#a78bfa' : 'rgba(255,255,255,.12)',
                boxShadow: i < dots ? '0 0 8px #a78bfa' : 'none',
              }}
            />
          ))}
        </span>
      </div>

      <div className="mt-4 flex items-center justify-center gap-3">
        <button
          onClick={onReset}
          aria-label="Reset timer"
          className="w-12 h-12 rounded-full border border-[#7c5cff]/50 text-[#a78bfa] flex items-center justify-center active:scale-95 transition-transform"
        >
          <RotateCcw className="w-5 h-5" />
        </button>
        <button
          onClick={onToggle}
          className="px-8 h-12 rounded-full text-white text-sm font-bold flex items-center gap-2 active:scale-95 transition-transform"
          style={{ background: 'linear-gradient(90deg, #9061f9, #7c5cff)', boxShadow: '0 0 22px rgba(124,92,255,.5)' }}
        >
          <span>{running ? (isAr ? 'إيقاف مؤقت' : 'Pause') : isAr ? 'بدء الجلسة' : 'Start Session'}</span>
          {running ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 fill-white" />}
        </button>
      </div>
    </section>
  );
}
