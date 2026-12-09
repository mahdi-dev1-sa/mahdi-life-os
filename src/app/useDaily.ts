import { Dispatch, SetStateAction, useEffect, useState } from 'react';

interface Task {
  completed: boolean;
}

const DAYS_AR = ['أحد', 'إثنين', 'ثلاثاء', 'أربعاء', 'خميس', 'جمعة', 'سبت'];
const DAYS_EN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const dayKey = (d: Date) => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;

const daysAgo = (n: number) => {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d;
};

export function useDaily<T extends Task>(
  ready: boolean,
  tasks: T[],
  setTasks: Dispatch<SetStateAction<T[]>>,
  setSessions: Dispatch<SetStateAction<number>>
) {
  const [history, setHistory] = useState<Record<string, number>>({});
  // لا نقرأ التاريخ أثناء البناء المسبق للصفحة
  const today = ready ? dayKey(new Date()) : '';
  const done = tasks.filter((t) => t.completed).length;
  const dailyProgress = tasks.length ? Math.round((done / tasks.length) * 100) : 0;

  useEffect(() => {
    if (!ready) return;
    const savedDay = localStorage.getItem('lifeos_day');
    if (savedDay !== today) {
      localStorage.setItem('lifeos_day', today);
      if (savedDay) {
        // يوم جديد: تبقى المهام غير المنجزة وتبدأ الجلسات من الصفر
        const pending = tasks.filter((t) => !t.completed);
        setTasks(pending);
        localStorage.setItem('lifeos_tasks', JSON.stringify(pending));
        setSessions(0);
        localStorage.setItem('lifeos_sessions', '0');
        return;
      }
    }
    let saved: Record<string, number> = {};
    try {
      saved = JSON.parse(localStorage.getItem('lifeos_history') || '{}');
    } catch {
      // سجل تالف: نبدأ من جديد
    }
    const next = { ...saved, [today]: dailyProgress };
    localStorage.setItem('lifeos_history', JSON.stringify(next));
    setHistory(next);
  }, [ready, today, tasks, dailyProgress, setTasks, setSessions]);

  if (!ready) return { dailyProgress, weeklyStats: [], average: 0, streak: 0 };

  const weeklyStats = [6, 5, 4, 3, 2, 1, 0].map((n) => {
    const d = daysAgo(n);
    return {
      dayAr: DAYS_AR[d.getDay()],
      dayEn: DAYS_EN[d.getDay()],
      val: n === 0 ? dailyProgress : history[dayKey(d)] ?? 0,
    };
  });

  const recorded = weeklyStats.filter((s, i) => i === 6 || history[dayKey(daysAgo(6 - i))] !== undefined);
  const average = Math.round(recorded.reduce((sum, s) => sum + s.val, 0) / recorded.length);

  // أيام متتالية فيها إنجاز
  let streak = dailyProgress > 0 ? 1 : 0;
  for (let n = 1; (history[dayKey(daysAgo(n))] ?? 0) > 0; n++) streak++;

  return { dailyProgress, weeklyStats, average, streak };
}
