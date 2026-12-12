'use client';

import React, { useEffect, useState } from 'react';
import FocusOrbit from './FocusOrbit';

interface Props {
  sessions: number;
  isAr: boolean;
  accentHex?: string;
  onComplete: () => void;
}

const TOTAL = 25 * 60;

// المؤقت يملك حالته الخاصة: تغيّر الثواني يعيد رسم هذه البطاقة فقط، لا الصفحة كلها
export default function FocusTimer({ sessions, isAr, accentHex, onComplete }: Props) {
  const [seconds, setSeconds] = useState(TOTAL);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    if (!running) return;
    // نحسب من ساعة الهاتف حتى لا يتأخر المؤقت في الخلفية
    const end = Date.now() + seconds * 1000;
    const id = setInterval(() => {
      const left = Math.max(0, Math.round((end - Date.now()) / 1000));
      if (left > 0) {
        setSeconds(left);
        return;
      }
      clearInterval(id);
      setRunning(false);
      setSeconds(TOTAL);
      onComplete();
    }, 1000);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running]);

  return (
    <FocusOrbit
      seconds={seconds}
      totalSeconds={TOTAL}
      running={running}
      sessions={sessions}
      isAr={isAr}
      accentHex={accentHex}
      onToggle={() => setRunning(!running)}
      onReset={() => {
        setRunning(false);
        setSeconds(TOTAL);
      }}
    />
  );
}
