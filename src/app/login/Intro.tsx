'use client';

import React, { useEffect, useRef, useState } from 'react';

// افتتاحية دخول التطبيق: حلقة تُرسم ثم دوائر متداخلة ثم هلال، وبعدها العنوان
// تنتهي بعد نحو 3.5 ثانية، ويمكن تخطيها بالضغط في أي مكان
export default function Intro({ onDone }: { onDone: () => void }) {
  const [leaving, setLeaving] = useState(false);
  const doneRef = useRef(onDone);

  useEffect(() => {
    doneRef.current = onDone;
  });

  useEffect(() => {
    const t1 = setTimeout(() => setLeaving(true), 3000);
    const t2 = setTimeout(() => doneRef.current(), 3500);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, []);

  const skip = () => {
    setLeaving(true);
    setTimeout(() => doneRef.current(), 300);
  };

  const box = { transformBox: 'fill-box', transformOrigin: 'center' } as React.CSSProperties;

  return (
    <div
      onClick={skip}
      className="fixed inset-0 z-50 bg-[#07080d] flex flex-col items-center justify-center overflow-hidden"
      style={{ opacity: leaving ? 0 : 1, transition: 'opacity 0.5s ease' }}
    >
      <style>{`
        @keyframes li-tick { from { opacity: 0 } to { opacity: .9 } }
        @keyframes li-draw { from { stroke-dashoffset: 541 } to { stroke-dashoffset: 0 } }
        @keyframes li-pop { from { opacity: 0; transform: scale(.6) } to { opacity: 1; transform: scale(1) } }
        @keyframes li-rise { from { opacity: 0; transform: translateY(14px) } to { opacity: 1; transform: translateY(0) } }
        @keyframes li-spin { from { transform: rotate(0deg) } to { transform: rotate(25deg) } }
        @keyframes li-glow { 0%, 100% { opacity: .55 } 50% { opacity: 1 } }
        .li-a { animation-fill-mode: both; animation-timing-function: ease-out; }
      `}</style>

      <div className="absolute top-[18%] right-[-20%] w-72 h-72 bg-[#7c5cff]/25 rounded-full blur-[110px]" />
      <div className="absolute bottom-[12%] left-[-20%] w-72 h-72 bg-purple-800/25 rounded-full blur-[110px]" />

      <svg viewBox="0 0 200 200" className="w-56 h-56 relative z-10">
        <defs>
          <linearGradient id="li-grad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#a78bfa" />
            <stop offset="100%" stopColor="#f2d38a" />
          </linearGradient>
        </defs>

        <g className="li-a" style={{ ...box, animation: 'li-spin 3.4s linear both' }}>
          {Array.from({ length: 60 }).map((_, i) => (
            <line
              key={i}
              x1="100"
              y1="6"
              x2="100"
              y2={i % 5 === 0 ? 17 : 12}
              stroke={i % 5 === 0 ? '#f2d38a' : '#a78bfa'}
              strokeWidth={i % 5 === 0 ? 2 : 1}
              transform={`rotate(${i * 6} 100 100)`}
              className="li-a"
              style={{ animation: `li-tick .35s ease-out ${0.2 + i * 0.012}s both` }}
            />
          ))}
        </g>

        <circle
          cx="100"
          cy="100"
          r="86"
          fill="none"
          stroke="url(#li-grad)"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeDasharray="541"
          transform="rotate(-90 100 100)"
          className="li-a"
          style={{ animation: 'li-draw 1.3s ease-out 0.1s both' }}
        />

        {[64, 46, 30].map((r, i) => (
          <circle
            key={r}
            cx="100"
            cy="100"
            r={r}
            fill="none"
            stroke="#a78bfa"
            strokeOpacity={0.55 - i * 0.1}
            strokeWidth="1.2"
            className="li-a"
            style={{ ...box, animation: `li-pop .6s ease-out ${0.6 + i * 0.2}s both` }}
          />
        ))}

        <g className="li-a" style={{ ...box, animation: 'li-pop .7s ease-out 1.1s both' }}>
          <path d="M 108 78 A 24 24 0 1 0 108 122 A 19 19 0 1 1 108 78 Z" fill="#f2d38a" />
          <circle cx="121" cy="88" r="2.4" fill="#f2d38a" style={{ animation: 'li-glow 1.6s ease-in-out 1.6s infinite' }} />
        </g>
      </svg>

      <h1
        className="li-a mt-6 text-3xl font-bold tracking-wide text-white font-serif relative z-10"
        style={{ animation: 'li-rise .7s ease-out 1.5s both' }}
      >
        Mahdi Life OS
      </h1>
      <p
        className="li-a mt-2 text-sm text-slate-400 relative z-10"
        style={{ animation: 'li-rise .7s ease-out 1.9s both' }}
      >
        خطوات صغيرة، إنجازات كبيرة
      </p>
    </div>
  );
}
