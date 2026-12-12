'use client';

import React, { useEffect, useRef, useState } from 'react';
import { User } from 'lucide-react';
import { getPrayerSummary } from '@/lib/prayer';

// افتتاحية الدخول: صورتك في حلقة بنفسجية، تحية حسب الوقت، والصلاة القادمة
// النجوم تتحرك تلقائياً، ولا تنتقل الشاشة إلى شاشة الرمز إلا بعد لمس الشاشة

const PRAYER_EN: Record<string, string> = {
  'الفجر': 'Fajr',
  'الظهر': 'Dhuhr',
  'العصر': 'Asr',
  'المغرب': 'Maghrib',
  'العشاء': 'Isha',
};

const toMin = (t: string) => {
  const [h, m] = t.split(':').map(Number);
  return h * 60 + m;
};

function buildTexts(isAr: boolean) {
  const now = new Date();
  const hour = now.getHours();

  // نفس تقسيم الأوقات ونصوص التحية المستخدمة في الشاشة الرئيسية
  let greeting: string;
  if (hour >= 5 && hour < 15) greeting = isAr ? 'صباح الخير، مهدي' : 'Good Morning, Mahdi';
  else if (hour >= 15 && hour < 18) greeting = isAr ? 'طاب مساؤك، مهدي' : 'Good Evening, Mahdi';
  else greeting = isAr ? 'مساء الخير، مهدي' : 'Good Night, Mahdi';

  let prayerLine = '';
  try {
    const raw = localStorage.getItem('lifeos_prayer_settings');
    const settings: Record<string, { adhanOffset?: number }> = raw ? JSON.parse(raw) : {};
    const offset = (n: string) => settings[n]?.adhanOffset || 0;
    const nowMin = now.getHours() * 60 + now.getMinutes();

    let best: { name: string; at: number } | undefined;
    for (const p of getPrayerSummary(now).allToday) {
      const at = toMin(p.time) + offset(p.nameAr);
      if (at > nowMin) {
        best = { name: p.nameAr, at };
        break;
      }
    }
    if (!best) {
      const tomorrow = new Date(now);
      tomorrow.setDate(tomorrow.getDate() + 1);
      const p = getPrayerSummary(tomorrow).allToday[0];
      best = { name: p.nameAr, at: toMin(p.time) + offset(p.nameAr) + 1440 };
    }

    const diff = Math.max(0, best.at - nowMin);
    const h = Math.floor(diff / 60);
    const m = diff % 60;
    const name = isAr ? best.name : PRAYER_EN[best.name] || best.name;
    const when = isAr ? (h > 0 ? `${h} س ${m} د` : `${m} د`) : h > 0 ? `${h}h ${m}m` : `${m} min`;
    prayerLine = isAr ? `الصلاة القادمة: ${name} بعد ${when}` : `Next prayer: ${name} in ${when}`;
  } catch {
    prayerLine = '';
  }

  return { greeting, prayerLine };
}

export default function Intro({ onDone }: { onDone: () => void }) {
  const [leaving, setLeaving] = useState(false);
  const [isAr, setIsAr] = useState(true);
  const [texts, setTexts] = useState({ greeting: '', prayerLine: '' });
  const [avatarSrc, setAvatarSrc] = useState('/avatar.jpg');
  const [avatarFailed, setAvatarFailed] = useState(false);
  const doneRef = useRef(onDone);
  const tappedRef = useRef(false);

  useEffect(() => {
    doneRef.current = onDone;
  });

  useEffect(() => {
    const ar = localStorage.getItem('lifeos_lang') !== 'en';
    setIsAr(ar);
    setTexts(buildTexts(ar));
  }, []);

  // لا انتقال تلقائي: اللمسة هي الوحيدة التي تفتح شاشة الرمز
  const proceed = () => {
    if (tappedRef.current) return;
    tappedRef.current = true;
    setLeaving(true);
    setTimeout(() => doneRef.current(), 450);
  };

  return (
    <div
      onClick={proceed}
      className="fixed inset-0 z-50 flex flex-col items-center justify-center overflow-hidden px-6"
      style={{
        background: 'radial-gradient(ellipse at 50% 32%, #1b1236 0%, #0c0a1a 55%, #07080d 100%)',
        opacity: leaving ? 0 : 1,
        transition: 'opacity 0.45s ease',
      }}
    >
      <style>{`
        @keyframes in-twinkle { 0%, 100% { opacity: .15 } 50% { opacity: .95 } }
        @keyframes in-drift-a { from { transform: translate(0, 0) } to { transform: translate(26px, -46px) } }
        @keyframes in-drift-b { from { transform: translate(0, 0) } to { transform: translate(-34px, -28px) } }
        @keyframes in-drift-c { from { transform: translate(0, 0) } to { transform: translate(16px, 54px) } }
        @keyframes in-shoot {
          0% { opacity: 0; transform: translate(0, 0) rotate(-32deg) }
          4% { opacity: 1 }
          14% { opacity: 0; transform: translate(-260px, 160px) rotate(-32deg) }
          100% { opacity: 0; transform: translate(-260px, 160px) rotate(-32deg) }
        }
        @keyframes in-pop { from { opacity: 0; transform: scale(.7) } to { opacity: 1; transform: scale(1) } }
        @keyframes in-rise { from { opacity: 0; transform: translateY(14px) } to { opacity: 1; transform: translateY(0) } }
        @keyframes in-pulse { 0%, 100% { box-shadow: 0 0 26px rgba(124,92,255,.45) } 50% { box-shadow: 0 0 46px rgba(124,92,255,.8) } }
        @keyframes in-hint { 0%, 100% { opacity: .35 } 50% { opacity: .95 } }
      `}</style>

      {Array.from({ length: 64 }).map((_, i) => {
        const big = i % 6 === 0;
        const drift = ['in-drift-a', 'in-drift-b', 'in-drift-c'][i % 3];
        return (
          <span
            key={i}
            className="absolute rounded-full bg-white"
            style={{
              left: `${(i * 37 + 11) % 100}%`,
              top: `${(i * 53 + 7) % 96}%`,
              width: big ? 3 : 2,
              height: big ? 3 : 2,
              opacity: 0.15,
              animation: `in-twinkle ${2 + (i % 5) * 0.5}s ease-in-out ${(i % 7) * 0.25}s infinite, ${drift} ${9 + (i % 7) * 2}s ease-in-out ${(i % 4) * 0.5}s infinite alternate`,
            }}
          />
        );
      })}

      {[0, 1, 2].map((i) => (
        <span
          key={`s${i}`}
          className="absolute h-px w-24 rounded-full"
          style={{
            left: `${70 + i * 8}%`,
            top: `${8 + i * 17}%`,
            background: 'linear-gradient(to left, rgba(255,255,255,.95), transparent)',
            opacity: 0,
            animation: `in-shoot ${6 + i * 2}s linear ${1 + i * 2.5}s infinite`,
          }}
        />
      ))}

      <div
        className="w-36 h-36 rounded-full p-[3px] bg-gradient-to-tr from-[#7c5cff] to-purple-300 relative z-10"
        style={{ animation: 'in-pop .7s ease-out both, in-pulse 2s ease-in-out .7s infinite' }}
      >
        <div className="w-full h-full rounded-full bg-[#131524] flex items-center justify-center overflow-hidden text-[#a78bfa]">
          {!avatarFailed ? (
            <img
              src={avatarSrc}
              alt="Mahdi"
              onError={() => {
                if (avatarSrc === '/avatar.jpg') setAvatarSrc('/avatar.png');
                else setAvatarFailed(true);
              }}
              className="w-full h-full object-cover object-top"
            />
          ) : (
            <User className="w-14 h-14" />
          )}
        </div>
      </div>

      <div dir={isAr ? 'rtl' : 'ltr'} className="mt-8 text-center relative z-10">
        <h1
          className="text-2xl font-bold text-white"
          style={{ animation: 'in-rise .7s ease-out .5s both' }}
        >
          {texts.greeting}
        </h1>

        {texts.prayerLine && (
          <div
            className="mt-3 flex items-center justify-center gap-2 text-sm text-slate-300"
            style={{ animation: 'in-rise .7s ease-out .9s both' }}
          >
            <svg viewBox="0 0 24 24" className="w-4 h-4 shrink-0" aria-hidden="true">
              <path d="M15 3a9 9 0 1 0 6 15.7A7.5 7.5 0 0 1 15 3z" fill="#f2d38a" />
            </svg>
            <span>{texts.prayerLine}</span>
          </div>
        )}
      </div>

      <p
        dir={isAr ? 'rtl' : 'ltr'}
        className="absolute bottom-10 left-0 right-0 text-center text-xs text-slate-400 z-10"
        style={{ animation: 'in-hint 2.4s ease-in-out 1.4s infinite', opacity: 0 }}
      >
        {isAr ? 'المس الشاشة للمتابعة' : 'Tap anywhere to continue'}
      </p>
    </div>
  );
}
