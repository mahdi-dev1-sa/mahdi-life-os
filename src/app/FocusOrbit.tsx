'use client';

import { useMemo } from 'react';
import { Play, Pause, RotateCcw } from 'lucide-react';

interface FocusOrbitProps {
  seconds: number;
  totalSeconds: number;
  running: boolean;
  sessions: number;
  sessionsGoal?: number;
  isAr: boolean;
  accentHex: string;
  onToggle: () => void;
  onReset: () => void;
}

const R = 108;
const CIRC = 2 * Math.PI * R;

export default function FocusOrbit({
  seconds,
  totalSeconds,
  running,
  sessions,
  sessionsGoal = 4,
  isAr,
  accentHex,
  onToggle,
  onReset,
}: FocusOrbitProps) {
  const stars = useMemo(
    () =>
      Array.from({ length: 26 }, (_, i) => ({
        id: i,
        x: (i * 37) % 100,
        y: (i * 53) % 100,
        s: 1 + (i % 3),
        d: 2 + (i % 5),
      })),
    []
  );

  const progress = Math.min(1, Math.max(0, 1 - seconds / totalSeconds));
  const mm = String(Math.floor(seconds / 60)).padStart(2, '0');
  const ss = String(seconds % 60).padStart(2, '0');
  const dots = Math.max(sessionsGoal, sessions);

  return (
    <section
      aria-label={isAr ? 'جلسة تركيز' : 'Focus session'}
      className="relative overflow-hidden rounded-3xl border border-[#7c5cff]/40 bg-gradient-to-b from-[#12123a] via-[#0b0d24] to-[#05060f] p-5 text-white shadow-[0_0_30px_rgba(124,92,255,0.22)]"
    >
      <style>{`
        @keyframes fo-twinkle { 0%,100% { opacity:.15 } 50% { opacity:1 } }
        @media (prefers-reduced-motion: reduce) { .fo-star { animation: none !important } }
      `}</style>

      {stars.map((s) => (
        <span
          key={s.id}
          aria-hidden
          className="fo-star pointer-events-none absolute rounded-full bg-white"
          style={{
            left: `${s.x}%`,
            top: `${s.y}%`,
            width: s.s,
            height: s.s,
            animation: `fo-twinkle ${s.d}s ease-in-out infinite`,
          }}
        />
      ))}

      <div className="relative mx-auto h-[250px] w-[250px]">
        <svg viewBox="0 0 260 260" className="absolute inset-0 h-full w-full" aria-hidden>
          <defs>
            <linearGradient id="fo-ring" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#7dd3fc" />
              <stop offset="100%" stopColor="#a78bfa" />
            </linearGradient>
          </defs>
          <circle cx="130" cy="130" r={R} fill="none" stroke="rgba(255,255,255,.08)" strokeWidth="8" />
          <circle
            cx="130"
            cy="130"
            r={R}
            fill="none"
            stroke="url(#fo-ring)"
            strokeWidth="8"
            strokeLinecap="round"
            strokeDasharray={CIRC}
            strokeDashoffset={CIRC * (1 - progress)}
            transform="rotate(-90 130 130)"
            style={{ transition: 'stroke-dashoffset 1s linear' }}
          />
        </svg>

        <div
          aria-hidden
          className="absolute inset-0"
          style={{ transform: `rotate(${progress * 360}deg)`, transition: 'transform 1s linear' }}
        >
          <span
            className="absolute left-1/2 top-[14px] h-5 w-5 -translate-x-1/2 rounded-full"
            style={{
              background: 'radial-gradient(circle at 30% 30%, #fde68a, #f59e0b 60%, #b45309)',
              boxShadow: '0 0 18px rgba(245,158,11,.7)',
            }}
          />
        </div>

        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <div dir="ltr" className="font-mono text-5xl font-extrabold tracking-wider drop-shadow-[0_0_20px_rgba(124,92,255,0.5)]">
            {mm}:{ss}
          </div>
          <p className="mt-1 text-[11px] text-slate-300">
            {running
              ? isAr ? 'جاري التركيز... أبقِ ذهنك صافياً' : 'Focusing... keep your mind clear'
              : isAr ? 'اضغط بدء لجلسة 25 دقيقة' : 'Press start for 25 minutes'}
          </p>
        </div>
      </div>

      <div className="relative mt-3 flex items-center justify-center gap-2.5" aria-label={isAr ? 'الجلسات المنجزة' : 'Completed sessions'}>
        {Array.from({ length: dots }, (_, i) => (
          <span
            key={i}
            className="h-2.5 w-2.5 rounded-full"
            style={
              i < sessions
                ? { backgroundColor: accentHex, boxShadow: `0 0 8px ${accentHex}` }
                : { backgroundColor: 'rgba(255,255,255,.15)' }
            }
          />
        ))}
        <span className="mx-2 text-[11px] text-slate-300">
          {isAr ? `${sessions} جلسات اليوم` : `${sessions} sessions today`}
        </span>
      </div>

      <div className="relative mt-4 flex items-center justify-center gap-3">
        <button
          type="button"
          onClick={onToggle}
          className="flex items-center gap-2 rounded-full bg-gradient-to-r from-[#8b6eff] to-[#6d4aff] px-6 py-2.5 text-xs font-bold text-white shadow-[0_0_20px_rgba(124,92,255,0.45)] transition-transform active:scale-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
        >
          {running ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
          <span>{running ? (isAr ? 'إيقاف مؤقت' : 'Pause') : isAr ? 'بدء الجلسة' : 'Start Focus'}</span>
        </button>
        <button
          type="button"
          onClick={onReset}
          aria-label={isAr ? 'إعادة ضبط المؤقت' : 'Reset timer'}
          className="flex h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-white/5 text-slate-300 transition-colors hover:bg-white/15 focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
        >
          <RotateCcw className="h-4 w-4" />
        </button>
      </div>
    </section>
  );
}
