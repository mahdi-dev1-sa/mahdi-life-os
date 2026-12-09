import React from 'react';
import { Sparkles } from 'lucide-react';

const FRAME =
  'M58 42 C92 22 142 38 190 32 C236 28 246 70 238 108 C232 142 262 176 232 212 C204 244 170 214 126 226 C82 240 36 232 34 190 C32 156 10 128 24 98 C34 76 36 56 58 42 Z';

const ORBS = [
  { pos: 'top-1 right-3 w-5 h-5', color: '#f0805a' },
  { pos: 'top-16 left-0 w-6 h-6', color: '#14532d' },
  { pos: 'bottom-14 right-0 w-9 h-9', color: '#f0805a' },
  { pos: 'bottom-0 left-24 w-4 h-4', color: '#8b6eff' },
];

interface Props {
  src: string;
  failed: boolean;
  onError: () => void;
  label: string;
  badgeSide: string;
}

export default function ProfileHero({ src, failed, onError, label, badgeSide }: Props) {
  return (
    <div className="relative w-64 h-64">
      <svg viewBox="0 0 260 260" className="absolute inset-0 w-full h-full overflow-visible">
        <defs>
          <linearGradient id="glassA" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#8b6eff" />
            <stop offset="0.35" stopColor="#8ee6c4" />
            <stop offset="0.65" stopColor="#ffd9c7" />
            <stop offset="1" stopColor="#1f9d68" />
          </linearGradient>
          <linearGradient id="glassB" x1="1" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#f5a283" />
            <stop offset="0.5" stopColor="#2fb67c" />
            <stop offset="1" stopColor="#f5a283" />
          </linearGradient>
          <clipPath id="profileClip">
            <path d={FRAME} />
          </clipPath>
        </defs>

        <g fill="none" stroke="rgba(255,255,255,0.28)" strokeWidth="0.8">
          <ellipse cx="130" cy="132" rx="136" ry="82" transform="rotate(-24 130 132)" />
          <ellipse cx="130" cy="132" rx="132" ry="66" transform="rotate(28 130 132)" />
        </g>

        <path d={FRAME} fill="url(#glassB)" opacity="0.55" transform="rotate(14 130 130)" />
        <path d={FRAME} fill="#090812" />
        {failed ? (
          <text x="130" y="150" textAnchor="middle" fontSize="56" fill="#c4b5fd">
            M
          </text>
        ) : (
          <image
            href={src}
            x="28"
            y="30"
            width="204"
            height="272"
            preserveAspectRatio="xMidYMin slice"
            clipPath="url(#profileClip)"
            onError={onError}
          />
        )}
        <path d={FRAME} fill="none" stroke="url(#glassA)" strokeWidth="11" opacity="0.85" />
        <path d={FRAME} fill="none" stroke="rgba(255,255,255,0.75)" strokeWidth="1.4" />
      </svg>

      {ORBS.map((orb) => (
        <span
          key={orb.pos}
          className={`absolute rounded-full shadow-lg ${orb.pos}`}
          style={{
            background: `radial-gradient(circle at 32% 28%, #ffffffcc 0%, ${orb.color} 42%, ${orb.color} 70%, #00000055 100%)`,
          }}
        />
      ))}

      <div
        className={`absolute bottom-4 ${badgeSide} z-10 px-3 py-2 rounded-2xl bg-white/75 backdrop-blur-md border border-white/60 shadow-[0_8px_20px_rgba(0,0,0,0.5)] flex items-center gap-2`}
      >
        <span className="text-xs font-bold text-slate-900 leading-tight w-16">
          {label}
        </span>
        <Sparkles className="w-4 h-4 text-slate-900 shrink-0" />
      </div>
    </div>
  );
}
