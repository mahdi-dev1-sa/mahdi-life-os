'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import {
  Lock,
  Bell,
  BellOff,
  Volume2,
  SlidersHorizontal,
  X,
  ArrowLeft,
  ArrowRight,
  Brain,
  Dumbbell,
  BookOpen,
  NotebookPen,
  Moon,
  Frown,
  Meh,
  Smile,
  Crosshair,
  Zap,
  Plus,
  Home,
  Compass,
  BarChart3,
  User,
  KeyRound,
  ShieldCheck,
  MapPin,
  CheckCircle2,
  AlertCircle,
  Globe,
  Play,
  Pause,
  RotateCcw,
  Square,
  Sparkles,
  BadgeCheck,
  ChevronLeft,
  ChevronRight,
  MoreHorizontal,
  Trash2,
  Check,
  Flame,
  Timer,
  ListTodo,
  Palette,
} from 'lucide-react';
import { getPrayerSummary, NextPrayerInfo } from '@/lib/prayer';

type TimePeriod = 'day' | 'evening' | 'night';
type Lang = 'ar' | 'en';
type AccentKey = 'lime' | 'cyan' | 'magenta' | 'amber';

interface AccentTheme {
  key: AccentKey;
  hex: string;
  nameAr: string;
  nameEn: string;
  badgeClass: string;
  textClass: string;
  borderClass: string;
  ringGradient: string;
  barGradient: string;
}

const SECONDARY_ACCENTS: Record<AccentKey, AccentTheme> = {
  lime: {
    key: 'lime',
    hex: '#b4f06a',
    nameAr: 'ليموني نيون',
    nameEn: 'Cyber Lime',
    badgeClass: 'bg-[#b4f06a]/15 border-[#b4f06a]/45 text-[#b4f06a]',
    textClass: 'text-[#b4f06a]',
    borderClass: 'border-[#b4f06a]/45',
    ringGradient: 'from-[#7c5cff] via-purple-400 to-[#b4f06a]',
    barGradient: 'from-[#7c5cff] to-[#b4f06a]',
  },
  cyan: {
    key: 'cyan',
    hex: '#22d3ee',
    nameAr: 'سماوي كهربائي',
    nameEn: 'Electric Cyan',
    badgeClass: 'bg-[#22d3ee]/15 border-[#22d3ee]/45 text-[#22d3ee]',
    textClass: 'text-[#22d3ee]',
    borderClass: 'border-[#22d3ee]/45',
    ringGradient: 'from-[#7c5cff] via-indigo-400 to-[#22d3ee]',
    barGradient: 'from-[#7c5cff] to-[#22d3ee]',
  },
  magenta: {
    key: 'magenta',
    hex: '#ec4899',
    nameAr: 'ماجنتا نيون',
    nameEn: 'Neon Magenta',
    badgeClass: 'bg-[#ec4899]/15 border-[#ec4899]/45 text-[#f472b6]',
    textClass: 'text-[#f472b6]',
    borderClass: 'border-[#ec4899]/45',
    ringGradient: 'from-[#7c5cff] via-fuchsia-500 to-[#ec4899]',
    barGradient: 'from-[#7c5cff] to-[#ec4899]',
  },
  amber: {
    key: 'amber',
    hex: '#f97316',
    nameAr: 'عنبر دافئ',
    nameEn: 'Warm Amber',
    badgeClass: 'bg-[#f97316]/15 border-[#f97316]/45 text-[#fb923c]',
    textClass: 'text-[#fb923c]',
    borderClass: 'border-[#f97316]/45',
    ringGradient: 'from-[#7c5cff] via-purple-400 to-[#f97316]',
    barGradient: 'from-[#7c5cff] to-[#f97316]',
  },
};

const ACCENT_ORDER: AccentKey[] = ['lime', 'cyan', 'magenta', 'amber'];

interface PrayerCustomConfig {
  adhanOffset: number;
  iqamahDelay: number;
}

interface TaskItem {
  id: string;
  text: string;
  completed: boolean;
  category: 'focus' | 'move' | 'learn' | 'journal';
}

interface NoteItem {
  id: string;
  text: string;
  createdAt: string;
}

type PrayerSettingsMap = Record<string, PrayerCustomConfig>;

const DEFAULT_PRAYER_SETTINGS: PrayerSettingsMap = {
  'الفجر': { adhanOffset: 0, iqamahDelay: 20 },
  'الظهر': { adhanOffset: 0, iqamahDelay: 15 },
  'العصر': { adhanOffset: 0, iqamahDelay: 15 },
  'المغرب': { adhanOffset: 0, iqamahDelay: 10 },
  'العشاء': { adhanOffset: 0, iqamahDelay: 15 },
};

const DEFAULT_TASKS: TaskItem[] = [
  { id: '1', text: 'جلسة تركيز عميق على تطوير التطبيق', completed: true, category: 'focus' },
  { id: '2', text: 'مراجعة أوقات الصلاة والأذكار', completed: true, category: 'journal' },
  { id: '3', text: 'تمارين رياضية خفيفة لمدة 20 دقيقة', completed: false, category: 'move' },
];

const PRAYER_NAMES_EN: Record<string, string> = {
  'الفجر': 'Fajr',
  'الظهر': 'Dhuhr',
  'العصر': 'Asr',
  'المغرب': 'Maghrib',
  'العشاء': 'Isha',
};

const MOOD_OPTIONS = [
  { id: 0, icon: Frown, ar: 'طاقة منخفضة، خذ استراحة قصيرة.', en: 'Low energy, take a short break.' },
  { id: 1, icon: Meh, ar: 'يوم هادئ، ركّز على مهمة واحدة.', en: 'Calm day, focus on one task.' },
  { id: 2, icon: Smile, ar: 'مزاج جيد ومتوازن.', en: 'Good and balanced mood.' },
  { id: 3, icon: Crosshair, ar: 'تشعر بالتركيز والاستعداد!', en: 'Feeling focused and ready!' },
  { id: 4, icon: Zap, ar: 'في قمة النشاط والإنجاز!', en: 'Peak energy and productivity!' },
];

function addMinutesToTime(hhmm: string, minutesToAdd: number): string {
  const [h, m] = hhmm.split(':').map(Number);
  const total = (h * 60 + m + minutesToAdd + 1440) % 1440;
  const newH = Math.floor(total / 60).toString().padStart(2, '0');
  const newM = (total % 60).toString().padStart(2, '0');
  return `${newH}:${newM}`;
}

export default function HomePage() {
  const router = useRouter();
  const [authorized, setAuthorized] = useState(false);
  const [lang, setLang] = useState<Lang>('ar');
  const [secondaryAccent, setSecondaryAccent] = useState<AccentKey>('lime');

  const [timePeriod, setTimePeriod] = useState<TimePeriod>('night');
  const [datesText, setDatesText] = useState('');

  const [prayerInfo, setPrayerInfo] = useState<NextPrayerInfo | null>(null);
  const [alarmEnabled, setAlarmEnabled] = useState(true);
  const [prayerSettings, setPrayerSettings] = useState<PrayerSettingsMap>(DEFAULT_PRAYER_SETTINGS);
  const [showPrayerEditor, setShowPrayerEditor] = useState(false);
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);

  const [activeAlert, setActiveAlert] = useState<{ title: string; subtitle: string } | null>(null);

  const [selectedMood, setSelectedMood] = useState<number>(3);
  const [dailyProgress, setDailyProgress] = useState<number>(68);

  const [activeTab, setActiveTab] = useState<'home' | 'discover' | 'progress' | 'profile'>('home');

  // حالات المهام ومؤقت التركيز والملاحظات السريعة
  const [tasks, setTasks] = useState<TaskItem[]>(DEFAULT_TASKS);
  const [newTaskText, setNewTaskText] = useState('');
  const [notes, setNotes] = useState<NoteItem[]>([]);
  const [newNoteText, setNewNoteText] = useState('');
  const [focusSeconds, setFocusSeconds] = useState(25 * 60);
  const [isTimerRunning, setIsTimerRunning] = useState(false);
  const [focusSessionsCount, setFocusSessionsCount] = useState(2);

  // نافذة تغيير رمز PIN
  const [showPinModal, setShowPinModal] = useState(false);
  const [currentPinInput, setCurrentPinInput] = useState('');
  const [newPinInput, setNewPinInput] = useState('');
  const [confirmPinInput, setConfirmPinInput] = useState('');
  const [pinFeedback, setPinFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  // مسار الصورة الشخصية (/avatar.jpg أولاً ثم /avatar.png كاحتياطي)
  const [avatarSrc, setAvatarSrc] = useState<string>('/avatar.jpg');
  const [avatarFailed, setAvatarFailed] = useState(false);

  const lastTriggeredRef = useRef<string>('');
  const adhanAudioRef = useRef<HTMLAudioElement | null>(null);

  const isAr = lang === 'ar';
  const accent = SECONDARY_ACCENTS[secondaryAccent];

  const selectSecondaryAccent = (key: AccentKey) => {
    setSecondaryAccent(key);
    localStorage.setItem('lifeos_secondary_accent', key);
  };

  const cycleSecondaryAccent = () => {
    const idx = ACCENT_ORDER.indexOf(secondaryAccent);
    const next = ACCENT_ORDER[(idx + 1) % ACCENT_ORDER.length];
    selectSecondaryAccent(next);
  };

  const toggleLanguage = () => {
    const next: Lang = lang === 'ar' ? 'en' : 'ar';
    setLang(next);
    localStorage.setItem('lifeos_lang', next);
  };

  const playAdhanAudio = (isIqamah = false) => {
    stopAdhanAudio();
    const audio = new Audio('/adhan.mp3');
    adhanAudioRef.current = audio;
    setIsPlayingAudio(true);

    audio.onended = () => setIsPlayingAudio(false);

    audio.play().catch(() => {
      try {
        const AudioContextClass =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        const ctx = new AudioContextClass();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(isIqamah ? 528 : 432, ctx.currentTime);
        gain.gain.setValueAtTime(0.2, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 1.5);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 1.5);
        setTimeout(() => setIsPlayingAudio(false), 1500);
      } catch {
        setIsPlayingAudio(false);
      }
    });
  };

  const stopAdhanAudio = () => {
    if (adhanAudioRef.current) {
      adhanAudioRef.current.pause();
      adhanAudioRef.current.currentTime = 0;
    }
    setIsPlayingAudio(false);
  };

  const triggerAlert = (title: string, subtitle: string, isIqamah = false) => {
    setActiveAlert({ title, subtitle });
    playAdhanAudio(isIqamah);
  };

  useEffect(() => {
    const isAuth = localStorage.getItem('lifeos_authenticated');
    if (isAuth !== 'true') {
      router.replace('/login');
      return;
    }
    setAuthorized(true);

    const savedLang = localStorage.getItem('lifeos_lang') as Lang | null;
    if (savedLang === 'ar' || savedLang === 'en') setLang(savedLang);

    const savedAccent = localStorage.getItem('lifeos_secondary_accent') as AccentKey | null;
    if (savedAccent && SECONDARY_ACCENTS[savedAccent]) {
      setSecondaryAccent(savedAccent);
    }

    const savedAlarm = localStorage.getItem('lifeos_prayer_alarm');
    if (savedAlarm !== null) setAlarmEnabled(savedAlarm === 'true');

    const savedProgress = localStorage.getItem('lifeos_progress');
    if (savedProgress !== null) setDailyProgress(Number(savedProgress));

    const savedSessions = localStorage.getItem('lifeos_sessions');
    if (savedSessions !== null) setFocusSessionsCount(Number(savedSessions));

    const savedTasks = localStorage.getItem('lifeos_tasks');
    if (savedTasks) {
      try {
        setTasks(JSON.parse(savedTasks));
      } catch {
        // استخدام الافتراضي
      }
    }

    const savedNotes = localStorage.getItem('lifeos_notes');
    if (savedNotes) {
      try {
        setNotes(JSON.parse(savedNotes));
      } catch {
        // استخدام الافتراضي
      }
    }

    const savedSettings = localStorage.getItem('lifeos_prayer_settings');
    if (savedSettings) {
      try {
        setPrayerSettings({ ...DEFAULT_PRAYER_SETTINGS, ...JSON.parse(savedSettings) });
      } catch {
        // استخدام الافتراضي
      }
    }
  }, [router]);

  useEffect(() => {
    if (!isTimerRunning) return;
    const interval = setInterval(() => {
      setFocusSeconds((prev) => {
        if (prev <= 1) {
          setIsTimerRunning(false);
          const nextSessions = focusSessionsCount + 1;
          setFocusSessionsCount(nextSessions);
          localStorage.setItem('lifeos_sessions', String(nextSessions));
          incrementProgress(12);
          return 25 * 60;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [isTimerRunning, focusSessionsCount]);

  useEffect(() => {
    if (!authorized) return;

    const updateTimeAndPrayers = () => {
      const now = new Date();
      const hour = now.getHours();

      if (hour >= 5 && hour < 15) {
        setTimePeriod('day');
      } else if (hour >= 15 && hour < 18) {
        setTimePeriod('evening');
      } else {
        setTimePeriod('night');
      }

      if (lang === 'ar') {
        const hijri = new Intl.DateTimeFormat('ar-SA-u-ca-islamic', {
          weekday: 'long',
          day: 'numeric',
          month: 'long',
          year: 'numeric',
        }).format(now);
        const gregorian = new Intl.DateTimeFormat('ar-DZ', {
          day: 'numeric',
          month: 'long',
          year: 'numeric',
        }).format(now);
        setDatesText(`تيمقتن • ${hijri} | ${gregorian} م`);
      } else {
        const gregorianEn = new Intl.DateTimeFormat('en-US', {
          weekday: 'short',
          day: 'numeric',
          month: 'short',
          year: 'numeric',
        }).format(now);
        setDatesText(`Timokten • ${gregorianEn}`);
      }

      const summary = getPrayerSummary(now);
      setPrayerInfo(summary);

      if (!alarmEnabled) return;

      const currentHHMM = now.toLocaleTimeString('en-GB', {
        hour: '2-digit',
        minute: '2-digit',
      });

      for (const p of summary.allToday) {
        const cfg = prayerSettings[p.nameAr] || { adhanOffset: 0, iqamahDelay: 15 };
        const adjustedAdhanTime = addMinutesToTime(p.time, cfg.adhanOffset);
        const iqamahTime = addMinutesToTime(adjustedAdhanTime, cfg.iqamahDelay);
        const displayPrayer = lang === 'ar' ? p.nameAr : PRAYER_NAMES_EN[p.nameAr] || p.nameAr;

        const adhanKey = `${now.toDateString()}-adhan-${p.nameAr}-${adjustedAdhanTime}`;
        if (currentHHMM === adjustedAdhanTime && lastTriggeredRef.current !== adhanKey) {
          lastTriggeredRef.current = adhanKey;
          triggerAlert(
            lang === 'ar' ? `حان الآن أذان ${displayPrayer}` : `${displayPrayer} Adhan Now`,
            lang === 'ar'
              ? `الإقامة بعد ${cfg.iqamahDelay} دقيقة (${iqamahTime})`
              : `Iqamah in ${cfg.iqamahDelay} mins (${iqamahTime})`,
            false
          );
        }

        const iqamahKey = `${now.toDateString()}-iqamah-${p.nameAr}-${iqamahTime}`;
        if (currentHHMM === iqamahTime && lastTriggeredRef.current !== iqamahKey) {
          lastTriggeredRef.current = iqamahKey;
          triggerAlert(
            lang === 'ar' ? `أقيمت صلاة ${displayPrayer}` : `${displayPrayer} Iqamah`,
            lang === 'ar' ? 'حان وقت إقامة الصلاة' : 'Time for Iqamah',
            true
          );
        }
      }
    };

    updateTimeAndPrayers();
    const timer = setInterval(updateTimeAndPrayers, 5000);
    return () => clearInterval(timer);
  }, [authorized, alarmEnabled, prayerSettings, lang]);

  const updateSinglePrayerSetting = (
    prayerName: string,
    field: 'adhanOffset' | 'iqamahDelay',
    delta: number
  ) => {
    setPrayerSettings((prev) => {
      const current = prev[prayerName] || { adhanOffset: 0, iqamahDelay: 15 };
      const nextVal =
        field === 'iqamahDelay'
          ? Math.max(1, Math.min(60, current.iqamahDelay + delta))
          : Math.max(-30, Math.min(30, current.adhanOffset + delta));

      const updated = {
        ...prev,
        [prayerName]: { ...current, [field]: nextVal },
      };
      localStorage.setItem('lifeos_prayer_settings', JSON.stringify(updated));
      return updated;
    });
  };

  const handleLock = () => {
    stopAdhanAudio();
    localStorage.removeItem('lifeos_authenticated');
    router.push('/login');
  };

  const toggleAlarm = () => {
    const next = !alarmEnabled;
    setAlarmEnabled(next);
    localStorage.setItem('lifeos_prayer_alarm', String(next));
    if (!next) stopAdhanAudio();
  };

  const incrementProgress = (amount = 8) => {
    setDailyProgress((prev) => {
      const next = Math.min(100, prev + amount);
      localStorage.setItem('lifeos_progress', String(next));
      return next;
    });
  };

  const handleAddTask = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newTaskText.trim();
    if (!trimmed) return;
    const updated: TaskItem[] = [
      { id: Date.now().toString(), text: trimmed, completed: false, category: 'focus' },
      ...tasks,
    ];
    setTasks(updated);
    localStorage.setItem('lifeos_tasks', JSON.stringify(updated));
    setNewTaskText('');
  };

  const toggleTask = (id: string) => {
    const updated = tasks.map((t) => {
      if (t.id === id) {
        const nextDone = !t.completed;
        if (nextDone) incrementProgress(6);
        return { ...t, completed: nextDone };
      }
      return t;
    });
    setTasks(updated);
    localStorage.setItem('lifeos_tasks', JSON.stringify(updated));
  };

  const deleteTask = (id: string) => {
    const updated = tasks.filter((t) => t.id !== id);
    setTasks(updated);
    localStorage.setItem('lifeos_tasks', JSON.stringify(updated));
  };

  const handleAddNote = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newNoteText.trim();
    if (!trimmed) return;
    const stamp = new Date().toLocaleTimeString(isAr ? 'ar-DZ' : 'en-US', {
      hour: '2-digit',
      minute: '2-digit',
    });
    const updated: NoteItem[] = [
      { id: Date.now().toString(), text: trimmed, createdAt: stamp },
      ...notes,
    ];
    setNotes(updated);
    localStorage.setItem('lifeos_notes', JSON.stringify(updated));
    setNewNoteText('');
  };

  const deleteNote = (id: string) => {
    const updated = notes.filter((n) => n.id !== id);
    setNotes(updated);
    localStorage.setItem('lifeos_notes', JSON.stringify(updated));
  };

  const handleChangePin = (e: React.FormEvent) => {
    e.preventDefault();
    const storedPin = localStorage.getItem('lifeos_pin') || '2026';

    if (currentPinInput !== storedPin) {
      setPinFeedback({
        type: 'error',
        text: isAr ? 'الرمز الحالي غير صحيح.' : 'Current PIN is incorrect.',
      });
      return;
    }
    if (!/^\d{4}$/.test(newPinInput)) {
      setPinFeedback({
        type: 'error',
        text: isAr ? 'يجب أن يتكون الرمز الجديد من 4 أرقام.' : 'New PIN must be 4 digits.',
      });
      return;
    }
    if (newPinInput !== confirmPinInput) {
      setPinFeedback({
        type: 'error',
        text: isAr ? 'الرمز الجديد وتأكيده غير متطابقين.' : 'PIN confirmation does not match.',
      });
      return;
    }

    localStorage.setItem('lifeos_pin', newPinInput);
    setCurrentPinInput('');
    setNewPinInput('');
    setConfirmPinInput('');
    setPinFeedback({
      type: 'success',
      text: isAr ? 'تم تحديث رمز الدخول السريع بنجاح!' : 'Quick access PIN updated successfully!',
    });
    setTimeout(() => {
      setShowPinModal(false);
      setPinFeedback(null);
    }, 1200);
  };

  if (!authorized) return null;

  const themeConfig = {
    day: {
      greeting: isAr ? 'صباح الخير، مهدي' : 'Good Morning, Mahdi',
      bannerImage: '/banner-day.jpg',
    },
    evening: {
      greeting: isAr ? 'طاب مساؤك، مهدي' : 'Good Evening, Mahdi',
      bannerImage: '/banner-evening.jpg',
    },
    night: {
      greeting: isAr ? 'مساء الخير، مهدي' : 'Good Night, Mahdi',
      bannerImage: '/banner-night.jpg',
    },
  }[timePeriod];

  const navItems = [
    { id: 'home', label: isAr ? 'الرئيسية' : 'Home', icon: Home },
    { id: 'discover', label: isAr ? 'اكتشف' : 'Discover', icon: Compass },
    { id: 'progress', label: isAr ? 'التقدم' : 'Progress', icon: BarChart3 },
    { id: 'profile', label: isAr ? 'الملف الشخصي' : 'Profile', icon: User },
  ] as const;

  const waveCardPath =
    'M 0.06,0.14 C 0.025,0.14 0,0.175 0,0.23 L 0,0.88 C 0,0.945 0.03,1 0.075,1 L 0.925,1 C 0.97,1 1,0.945 1,0.88 L 1,0.34 C 1,0.285 0.975,0.25 0.94,0.25 C 0.72,0.25 0.56,0.01 0.30,0.01 C 0.16,0.01 0.10,0.14 0.06,0.14 Z';

  const nextCfg = prayerInfo
    ? prayerSettings[prayerInfo.nameAr] || { adhanOffset: 0, iqamahDelay: 15 }
    : { adhanOffset: 0, iqamahDelay: 15 };
  const nextAdhanAdjusted = prayerInfo
    ? addMinutesToTime(prayerInfo.timeFormatted, nextCfg.adhanOffset)
    : '';
  const nextIqamahTime = prayerInfo
    ? addMinutesToTime(nextAdhanAdjusted, nextCfg.iqamahDelay)
    : '';
  const nextPrayerDisplayName = prayerInfo
    ? isAr
      ? prayerInfo.nameAr
      : PRAYER_NAMES_EN[prayerInfo.nameAr] || prayerInfo.nameAr
    : '';

  const timerMinutes = Math.floor(focusSeconds / 60)
    .toString()
    .padStart(2, '0');
  const timerRemSeconds = (focusSeconds % 60).toString().padStart(2, '0');
  const completedTasksCount = tasks.filter((t) => t.completed).length;

  const weeklyStats = [
    { dayAr: 'سبت', dayEn: 'Sat', val: 72 },
    { dayAr: 'أحد', dayEn: 'Sun', val: 85 },
    { dayAr: 'إثنين', dayEn: 'Mon', val: 60 },
    { dayAr: 'ثلاثاء', dayEn: 'Tue', val: dailyProgress },
    { dayAr: 'أربعاء', dayEn: 'Wed', val: 78 },
    { dayAr: 'خميس', dayEn: 'Thu', val: 90 },
    { dayAr: 'جمعة', dayEn: 'Fri', val: 82 },
  ];

  return (
    <div
      dir={isAr ? 'rtl' : 'ltr'}
      className="min-h-screen bg-[#07080d] text-slate-100 pb-28 max-w-md mx-auto px-5 pt-5 relative overflow-x-hidden select-none"
    >
      <div className="fixed top-[-10%] left-[-10%] w-80 h-80 bg-[#7c5cff]/18 rounded-full blur-[120px] pointer-events-none" />
      <div
        style={{ backgroundColor: `${accent.hex}24` }}
        className="fixed bottom-[15%] right-[-15%] w-80 h-80 rounded-full blur-[125px] pointer-events-none transition-colors duration-500"
      />

      {activeAlert && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 w-[calc(100%-2.5rem)] max-w-md z-50 rounded-3xl p-4 bg-[#17132b]/95 backdrop-blur-xl border border-[#9d85ff] shadow-[0_0_35px_rgba(124,92,255,0.6)] flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-[#7c5cff] flex items-center justify-center text-white shadow-[0_0_15px_#7c5cff]">
              <Volume2 className="w-5 h-5" />
            </div>
            <div>
              <p className="text-base font-bold text-white">{activeAlert.title}</p>
              <p className="text-xs text-[#c4b5fd]">{activeAlert.subtitle}</p>
            </div>
          </div>
          <button
            onClick={() => {
              stopAdhanAudio();
              setActiveAlert(null);
            }}
            className="px-3 h-9 rounded-full bg-red-500/20 border border-red-400/40 text-xs font-bold text-red-200 hover:bg-red-500/30 flex items-center gap-1"
          >
            <X className="w-3.5 h-3.5" />
            <span>{isAr ? 'إيقاف' : 'Stop'}</span>
          </button>
        </div>
      )}

      {/* ==================== 1. الصفحة الرئيسية ==================== */}
      {activeTab === 'home' && (
        <>
          <header className="flex items-start justify-between gap-3 mb-3 relative z-10">
            <div className="space-y-1">
              <p className="text-[11px] text-slate-400 leading-relaxed">{datesText}</p>
              <h1 className="text-2xl font-bold text-white tracking-tight flex items-center gap-2">
                <span>{themeConfig.greeting}</span>
                <span className="text-xl">👋</span>
              </h1>
              <p className="text-xs text-slate-400">
                {isAr ? 'عقل مركّز، حياة متوازنة.' : 'Focused mind, balanced life.'}
              </p>
            </div>

            <button
              onClick={() => setActiveTab('profile')}
              title={isAr ? 'الملف الشخصي' : 'Profile'}
              className="w-12 h-12 rounded-full p-[2px] bg-gradient-to-tr from-[#7c5cff] to-purple-400 shadow-[0_0_20px_rgba(124,92,255,0.45)] shrink-0 active:scale-95 transition-transform"
            >
              <div className="w-full h-full rounded-full bg-[#131524] flex items-center justify-center text-[#a78bfa] relative overflow-hidden">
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
                  <User className="w-5 h-5" />
                )}
              </div>
            </button>
          </header>

          <svg width="0" height="0" className="absolute">
            <defs>
              <clipPath id="wavyHeroClip" clipPathUnits="objectBoundingBox">
                <path d={waveCardPath} />
              </clipPath>
            </defs>
          </svg>

          <section className="relative h-52 mb-5 drop-shadow-[0_12px_28px_rgba(124,92,255,0.22)]">
            <div
              style={{ clipPath: 'url(#wavyHeroClip)' }}
              className="relative w-full h-full p-6 flex flex-col justify-end pb-7 overflow-hidden bg-[#141126]"
            >
              <img
                src={themeConfig.bannerImage}
                alt="Banner"
                className="absolute inset-0 w-full h-full object-cover object-left pointer-events-none transition-opacity duration-700"
              />
              <div className="absolute inset-0 bg-gradient-to-l from-[#0b0917]/85 via-[#0b0917]/30 to-transparent pointer-events-none" />

              <div className="relative z-10 max-w-[68%] space-y-3.5">
                <h2 className="text-2xl font-bold text-white leading-snug drop-shadow-md">
                  {isAr ? (
                    <>
                      خطوات صغيرة،
                      <br />
                      إنجازات كبيرة.
                    </>
                  ) : (
                    <>
                      Small steps,
                      <br />
                      big achievements.
                    </>
                  )}
                </h2>

                <button
                  onClick={() => setActiveTab('discover')}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/15 hover:bg-white/25 backdrop-blur-md border border-white/25 text-xs font-medium text-white transition-all active:scale-95"
                >
                  <span>{isAr ? 'ابدأ اليوم' : 'Start Today'}</span>
                  {isAr ? <ArrowLeft className="w-3.5 h-3.5" /> : <ArrowRight className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>

            <svg
              viewBox="0 0 1 1"
              preserveAspectRatio="none"
              className="absolute inset-0 w-full h-full pointer-events-none z-20"
            >
              <path
                d={waveCardPath}
                fill="none"
                stroke="rgba(167, 139, 250, 0.45)"
                strokeWidth="0.006"
              />
            </svg>
          </section>

          <section className="grid grid-cols-4 gap-2.5 mb-5 relative z-10">
            {[
              { label: isAr ? 'التركيز' : 'Focus', icon: Brain, tab: 'discover' as const },
              { label: isAr ? 'الحركة' : 'Move', icon: Dumbbell, tab: 'discover' as const },
              { label: isAr ? 'التعلّم' : 'Learn', icon: BookOpen, tab: 'progress' as const },
              { label: isAr ? 'المذكرات' : 'Journal', icon: NotebookPen, tab: 'discover' as const },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.label}
                  onClick={() => {
                    incrementProgress(5);
                    setActiveTab(item.tab);
                  }}
                  className="glass-card rounded-2xl py-3.5 px-2 flex flex-col items-center justify-center gap-2 hover:border-[#7c5cff]/50 hover:bg-[#7c5cff]/10 transition-all active:scale-95"
                >
                  <Icon className="w-6 h-6 text-[#9d85ff]" strokeWidth={1.75} />
                  <span className="text-xs font-medium text-slate-200">{item.label}</span>
                </button>
              );
            })}
          </section>

          {prayerInfo && (
            <section className="rounded-3xl p-4 mb-5 relative overflow-hidden bg-[#131122]/90 border border-[#7c5cff]/50 shadow-[0_0_25px_rgba(124,92,255,0.22)]">
              <div className="flex items-center justify-between mb-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-white">
                    <Moon className={`w-3.5 h-3.5 ${accent.textClass}`} />
                    <span>{isAr ? 'الصلاة القادمة' : 'Next Prayer'}</span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-base font-bold text-slate-100">
                      {nextPrayerDisplayName} {nextAdhanAdjusted}
                    </span>
                    <span
                      className={`text-[11px] px-2.5 py-0.5 rounded-full border ${accent.badgeClass}`}
                    >
                      {isAr
                        ? `الإقامة ${nextIqamahTime} (${nextCfg.iqamahDelay} د)`
                        : `Iqamah ${nextIqamahTime} (${nextCfg.iqamahDelay}m)`}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => setShowPrayerEditor(!showPrayerEditor)}
                    className={`w-9 h-9 rounded-full border flex items-center justify-center transition-all ${
                      showPrayerEditor
                        ? 'bg-[#7c5cff] border-[#9d85ff] text-white'
                        : 'bg-white/5 border-white/10 text-slate-300 hover:text-white'
                    }`}
                  >
                    <SlidersHorizontal className="w-4 h-4" />
                  </button>

                  <button
                    onClick={() =>
                      triggerAlert(
                        isAr ? `معاينة أذان ${nextPrayerDisplayName}` : `${nextPrayerDisplayName} Adhan Preview`,
                        `Adhan ${nextAdhanAdjusted} • Iqamah ${nextIqamahTime}`
                      )
                    }
                    className="w-9 h-9 rounded-full bg-white/5 hover:bg-[#7c5cff]/25 border border-white/10 text-slate-300 hover:text-white flex items-center justify-center transition-all"
                  >
                    <Volume2 className="w-4 h-4" />
                  </button>

                  <button
                    onClick={toggleAlarm}
                    className={`w-10 h-10 rounded-full flex items-center justify-center border transition-all ${
                      alarmEnabled
                        ? 'bg-[#7c5cff]/25 border-[#7c5cff]/60 text-white shadow-[0_0_15px_rgba(124,92,255,0.4)]'
                        : 'bg-slate-900/70 border-slate-800 text-slate-500'
                    }`}
                  >
                    {alarmEnabled ? <Bell className="w-4 h-4" /> : <BellOff className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-5 gap-1.5 text-center pt-1">
                {prayerInfo.allToday.map((p) => {
                  const cfg = prayerSettings[p.nameAr] || { adhanOffset: 0, iqamahDelay: 15 };
                  const adjusted = addMinutesToTime(p.time, cfg.adhanOffset);
                  const pLabel = isAr ? p.nameAr : PRAYER_NAMES_EN[p.nameAr] || p.nameAr;
                  return (
                    <div
                      key={p.nameAr}
                      className={`py-1.5 px-1 rounded-full text-[10px] transition-all ${
                        p.isNext
                          ? 'bg-[#7c5cff]/30 border border-[#9d85ff] text-white font-bold shadow-[0_0_12px_rgba(124,92,255,0.35)]'
                          : 'bg-[#0b0a14]/80 border border-slate-800/80 text-slate-400'
                      }`}
                    >
                      {pLabel} <span dir="ltr">{adjusted}</span>
                    </div>
                  );
                })}
              </div>

              {showPrayerEditor && (
                <div className="mt-4 pt-3 border-t border-slate-800 space-y-2.5">
                  <p className="text-[11px] text-[#c4b5fd] font-medium">
                    {isAr
                      ? 'ضبط وقت الأذان ودقائق الإقامة لكل صلاة:'
                      : 'Adjust Adhan offset and Iqamah minutes:'}
                  </p>
                  {prayerInfo.allToday.map((p) => {
                    const cfg = prayerSettings[p.nameAr] || { adhanOffset: 0, iqamahDelay: 15 };
                    const adjAdhan = addMinutesToTime(p.time, cfg.adhanOffset);
                    const adjIqamah = addMinutesToTime(adjAdhan, cfg.iqamahDelay);
                    const pLabel = isAr ? p.nameAr : PRAYER_NAMES_EN[p.nameAr] || p.nameAr;
                    return (
                      <div
                        key={p.nameAr}
                        className="flex items-center justify-between bg-[#0b0a14]/90 border border-slate-800/80 rounded-2xl px-3 py-2 text-xs"
                      >
                        <div>
                          <span className="font-bold text-white">{pLabel}</span>
                          <span className="text-[10px] text-slate-400 block" dir="ltr">
                            {adjAdhan} • +{cfg.iqamahDelay}m ({adjIqamah})
                          </span>
                        </div>

                        <div className="flex items-center gap-3">
                          <div className="flex items-center gap-1">
                            <span className="text-[10px] text-slate-400">{isAr ? 'أذان:' : 'Adhan:'}</span>
                            <button
                              onClick={() => updateSinglePrayerSetting(p.nameAr, 'adhanOffset', -1)}
                              className="w-6 h-6 rounded-full bg-white/5 hover:bg-white/15 text-white"
                            >
                              -
                            </button>
                            <span className="w-6 text-center text-[11px] font-mono" dir="ltr">
                              {cfg.adhanOffset > 0 ? `+${cfg.adhanOffset}` : cfg.adhanOffset}
                            </span>
                            <button
                              onClick={() => updateSinglePrayerSetting(p.nameAr, 'adhanOffset', 1)}
                              className="w-6 h-6 rounded-full bg-white/5 hover:bg-white/15 text-white"
                            >
                              +
                            </button>
                          </div>

                          <div className="flex items-center gap-1">
                            <span className="text-[10px] text-slate-400">{isAr ? 'إقامة:' : 'Iqamah:'}</span>
                            <button
                              onClick={() => updateSinglePrayerSetting(p.nameAr, 'iqamahDelay', -1)}
                              className="w-6 h-6 rounded-full bg-white/5 hover:bg-white/15 text-white"
                            >
                              -
                            </button>
                            <span className={`w-7 text-center text-[11px] font-bold ${accent.textClass}`}>
                              {cfg.iqamahDelay}{isAr ? 'د' : 'm'}
                            </span>
                            <button
                              onClick={() => updateSinglePrayerSetting(p.nameAr, 'iqamahDelay', 1)}
                              className="w-6 h-6 rounded-full bg-white/5 hover:bg-white/15 text-white"
                            >
                              +
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          )}

          <section className="glass-card rounded-3xl p-5 relative z-10">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-bold text-white">
                {isAr ? 'تركيزك اليوم' : "Today's Focus"}
              </h3>
              <button
                onClick={() => incrementProgress(8)}
                className="w-8 h-8 rounded-full bg-white/5 hover:bg-[#7c5cff]/25 border border-white/10 flex items-center justify-center text-slate-300 transition-colors"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>

            <div className="flex items-center justify-between gap-2 mb-3">
              {MOOD_OPTIONS.map((item) => {
                const Icon = item.icon;
                const isSelected = selectedMood === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => setSelectedMood(item.id)}
                    className={`w-11 h-11 rounded-full flex items-center justify-center transition-all ${
                      isSelected
                        ? 'bg-[#7c5cff]/25 border-2 border-[#9d85ff] text-[#c4b5fd] shadow-[0_0_18px_rgba(124,92,255,0.5)] scale-110'
                        : 'bg-[#0e101a] border border-slate-800 text-slate-500 hover:text-slate-300'
                    }`}
                  >
                    <Icon className="w-5 h-5" />
                  </button>
                );
              })}
            </div>

            <p className="text-center text-xs text-slate-400 mb-4">
              {isAr ? MOOD_OPTIONS[selectedMood].ar : MOOD_OPTIONS[selectedMood].en}
            </p>

            <div className="pt-3 border-t border-slate-800/80 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-400">
                  {isAr ? `التقدم اليومي: %${dailyProgress}` : `Daily Progress: ${dailyProgress}%`}
                </span>
                <span className={`text-[11px] font-semibold ${accent.textClass}`}>
                  {isAr ? accent.nameAr : accent.nameEn}
                </span>
              </div>
              <div className="w-full h-2.5 rounded-full bg-[#0b0d14] overflow-hidden p-[1px]">
                <div
                  style={{ width: `${dailyProgress}%` }}
                  className={`h-full rounded-full bg-gradient-to-l ${accent.barGradient} transition-all duration-500`}
                />
              </div>
            </div>
          </section>
        </>
      )}

      {/* ==================== 2. تبويب اكتشف والمهام ومؤقت التركيز والملاحظات ==================== */}
      {activeTab === 'discover' && (
        <div className="space-y-5 relative z-10">
          <header className="flex items-center justify-between">
            <div>
              <h1 className="text-xl font-bold text-white">
                {isAr ? 'التركيز والمهام اليومية' : 'Focus & Daily Tasks'}
              </h1>
              <p className="text-xs text-slate-400">
                {isAr ? 'نظّم وقتك وأنجز أولوياتك خطوة بخطوة' : 'Organize your time and complete priorities'}
              </p>
            </div>
            <span className={`px-3 py-1 rounded-full border text-xs font-bold ${accent.badgeClass}`}>
              {completedTasksCount}/{tasks.length}
            </span>
          </header>

          <section className="rounded-3xl p-5 bg-[#131122]/95 border border-[#7c5cff]/45 shadow-[0_0_30px_rgba(124,92,255,0.22)] text-center space-y-4">
            <div className="flex items-center justify-between text-xs text-slate-300">
              <span className="flex items-center gap-1.5 font-semibold text-[#c4b5fd]">
                <Timer className={`w-4 h-4 ${accent.textClass}`} />
                <span>{isAr ? 'جلسة تركيز عميق' : 'Deep Focus Session'}</span>
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-white/5 text-[11px] text-slate-300">
                {isAr ? `${focusSessionsCount} جلسات اليوم` : `${focusSessionsCount} sessions today`}
              </span>
            </div>

            <div className="py-2">
              <div
                dir="ltr"
                className="text-5xl font-extrabold tracking-wider text-white font-mono drop-shadow-[0_0_20px_rgba(124,92,255,0.5)]"
              >
                {timerMinutes}:{timerRemSeconds}
              </div>
              <p className="text-[11px] text-slate-400 mt-1">
                {isTimerRunning
                  ? isAr
                    ? 'جاري التركيز... أبقِ ذهنك صافياً'
                    : 'Focusing... keep your mind clear'
                  : isAr
                  ? 'اضغط تشغيل لبدء 25 دقيقة من التركيز'
                  : 'Press start for 25 mins of focus'}
              </p>
            </div>

            <div className="flex items-center justify-center gap-3">
              <button
                onClick={() => setIsTimerRunning(!isTimerRunning)}
                className="px-6 py-2.5 rounded-full bg-gradient-to-r from-[#8b6eff] to-[#6d4aff] text-white text-xs font-bold shadow-[0_0_20px_rgba(124,92,255,0.45)] flex items-center gap-2 active:scale-95 transition-transform"
              >
                {isTimerRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                <span>
                  {isTimerRunning
                    ? isAr
                      ? 'إيقاف مؤقت'
                      : 'Pause'
                    : isAr
                    ? 'بدء الجلسة'
                    : 'Start Focus'}
                </span>
              </button>

              <button
                onClick={() => {
                  setIsTimerRunning(false);
                  setFocusSeconds(25 * 60);
                }}
                aria-label="Reset timer"
                className="w-10 h-10 rounded-full bg-white/5 hover:bg-white/15 border border-white/10 text-slate-300 flex items-center justify-center transition-colors"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            </div>
          </section>

          <section className="glass-card rounded-3xl p-5 space-y-4">
            <div className="flex items-center gap-2">
              <ListTodo className="w-4 h-4 text-[#9d85ff]" />
              <h2 className="text-sm font-bold text-white">
                {isAr ? 'قائمة المهام اليومية' : 'Daily Task List'}
              </h2>
            </div>

            <form onSubmit={handleAddTask} className="flex items-center gap-2">
              <input
                type="text"
                value={newTaskText}
                onChange={(e) => setNewTaskText(e.target.value)}
                placeholder={isAr ? 'أضف مهمة جديدة لليوم...' : 'Add a new task for today...'}
                className="flex-1 rounded-2xl bg-[#0b0d14] border border-slate-800 focus:border-[#7c5cff] px-3.5 py-2.5 text-xs text-white placeholder:text-slate-500 outline-none"
              />
              <button
                type="submit"
                className="w-10 h-10 rounded-2xl bg-[#7c5cff] hover:bg-[#8b6eff] text-white flex items-center justify-center shrink-0 shadow-[0_0_15px_rgba(124,92,255,0.4)] active:scale-95 transition-transform"
              >
                <Plus className="w-4 h-4" />
              </button>
            </form>

            <div className="space-y-2.5">
              {tasks.map((task) => (
                <div
                  key={task.id}
                  className={`rounded-2xl p-3 border flex items-center justify-between gap-2.5 transition-all ${
                    task.completed
                      ? 'bg-[#0e101a]/70 border-slate-800/70 opacity-75'
                      : 'bg-[#131524] border-[#7c5cff]/30'
                  }`}
                >
                  <button
                    onClick={() => toggleTask(task.id)}
                    className="flex items-center gap-3 flex-1 text-start"
                  >
                    <span
                      style={
                        task.completed
                          ? { backgroundColor: accent.hex, borderColor: accent.hex }
                          : undefined
                      }
                      className={`w-5 h-5 rounded-full flex items-center justify-center border shrink-0 transition-all ${
                        task.completed ? 'text-[#07080d]' : 'border-slate-600 bg-transparent'
                      }`}
                    >
                      {task.completed && <Check className="w-3 h-3 stroke-[3]" />}
                    </span>
                    <span
                      className={`text-xs leading-relaxed ${
                        task.completed ? 'line-through text-slate-500' : 'text-slate-100 font-medium'
                      }`}
                    >
                      {task.text}
                    </span>
                  </button>

                  <button
                    onClick={() => deleteTask(task.id)}
                    aria-label="Delete task"
                    className="w-7 h-7 rounded-full hover:bg-red-500/15 text-slate-500 hover:text-red-300 flex items-center justify-center transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </section>

          <section className="glass-card rounded-3xl p-5 space-y-4">
            <div className="flex items-center gap-2">
              <NotebookPen className={`w-4 h-4 ${accent.textClass}`} />
              <h2 className="text-sm font-bold text-white">
                {isAr ? 'ملاحظات وأفكار سريعة' : 'Quick Notes & Ideas'}
              </h2>
            </div>

            <form onSubmit={handleAddNote} className="flex items-center gap-2">
              <input
                type="text"
                value={newNoteText}
                onChange={(e) => setNewNoteText(e.target.value)}
                placeholder={isAr ? 'اكتب فكرة أو ملاحظة سريعة...' : 'Write a quick idea or note...'}
                className="flex-1 rounded-2xl bg-[#0b0d14] border border-slate-800 focus:border-[#7c5cff] px-3.5 py-2.5 text-xs text-white placeholder:text-slate-500 outline-none"
              />
              <button
                type="submit"
                className="w-10 h-10 rounded-2xl bg-[#7c5cff] hover:bg-[#8b6eff] text-white flex items-center justify-center shrink-0 shadow-[0_0_15px_rgba(124,92,255,0.4)] active:scale-95 transition-transform"
              >
                <Plus className="w-4 h-4" />
              </button>
            </form>

            <div className="space-y-2">
              {notes.map((note) => (
                <div
                  key={note.id}
                  className="rounded-2xl p-3 bg-[#0e101a]/90 border border-white/10 flex items-start justify-between gap-2.5"
                >
                  <div>
                    <p className="text-xs text-slate-100 leading-relaxed">{note.text}</p>
                    <span className="text-[10px] text-slate-500" dir="ltr">
                      {note.createdAt}
                    </span>
                  </div>
                  <button
                    onClick={() => deleteNote(note.id)}
                    aria-label="Delete note"
                    className="w-7 h-7 rounded-full hover:bg-red-500/15 text-slate-500 hover:text-red-300 flex items-center justify-center shrink-0 transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* ==================== 3. تبويب التقدم والإحصائيات ==================== */}
      {activeTab === 'progress' && (
        <div className="space-y-5 relative z-10">
          <header className="flex items-center justify-between">
            <div>
              <h1 className="text-xl font-bold text-white">
                {isAr ? 'التقدم والإحصائيات' : 'Progress & Analytics'}
              </h1>
              <p className="text-xs text-slate-400">
                {isAr ? 'متابعة أدائك الأسبوعي ونشاطك اليومي' : 'Track your weekly performance & activity'}
              </p>
            </div>
            <div className={`px-3 py-1.5 rounded-full border text-xs font-bold flex items-center gap-1 ${accent.badgeClass}`}>
              <Flame className="w-3.5 h-3.5" />
              <span>{isAr ? '7 أيام' : '7 Days'}</span>
            </div>
          </header>

          <section className="rounded-3xl p-5 bg-[#131122]/90 border border-[#7c5cff]/40 shadow-[0_0_25px_rgba(124,92,255,0.2)] flex items-center justify-between">
            <div className="space-y-1.5">
              <span className={`text-[11px] px-2.5 py-0.5 rounded-full border ${accent.badgeClass}`}>
                {isAr ? 'ملخص اليوم' : "Today's Summary"}
              </span>
              <h2 className="text-2xl font-extrabold text-white">
                {isAr ? `أنجزت %${dailyProgress}` : `${dailyProgress}% Completed`}
              </h2>
              <p className="text-xs text-slate-400">
                {isAr
                  ? `${completedTasksCount} مهام مكتملة • ${focusSessionsCount} جلسات تركيز`
                  : `${completedTasksCount} tasks done • ${focusSessionsCount} focus sessions`}
              </p>
            </div>

            <div
              className={`w-20 h-20 rounded-full p-[4px] bg-gradient-to-tr ${accent.ringGradient} shadow-[0_0_25px_rgba(124,92,255,0.45)] flex items-center justify-center shrink-0`}
            >
              <div className="w-full h-full rounded-full bg-[#0d0f1a] flex items-center justify-center text-base font-extrabold text-white">
                {dailyProgress}%
              </div>
            </div>
          </section>

          <section className="glass-card rounded-3xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-white">
                {isAr ? 'النشاط الأسبوعي' : 'Weekly Activity'}
              </h3>
              <span className={`text-[11px] font-semibold ${accent.textClass}`}>
                {isAr ? 'المتوسط: %79' : 'Avg: 79%'}
              </span>
            </div>

            <div className="grid grid-cols-7 gap-2 items-end h-36 pt-4">
              {weeklyStats.map((item, idx) => {
                const isToday = idx === 3;
                return (
                  <div key={item.dayEn} className="flex flex-col items-center gap-2 h-full justify-end">
                    <div className="w-full bg-[#0b0d14] rounded-full h-24 flex items-end p-0.5 overflow-hidden">
                      <div
                        style={{
                          height: `${item.val}%`,
                          backgroundColor: isToday ? accent.hex : undefined,
                        }}
                        className={`w-full rounded-full transition-all duration-500 ${
                          isToday ? 'shadow-[0_0_14px_rgba(124,92,255,0.45)]' : 'bg-[#7c5cff]/45'
                        }`}
                      />
                    </div>
                    <span
                      className={`text-[10px] ${
                        isToday ? 'text-white font-bold' : 'text-slate-400'
                      }`}
                    >
                      {isAr ? item.dayAr : item.dayEn}
                    </span>
                  </div>
                );
              })}
            </div>
          </section>

          {prayerInfo && (
            <section className="glass-card rounded-3xl p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-white">
                  {isAr ? 'مواقيت الصلاة اليوم • تيمقتن' : "Today's Prayers • Timokten"}
                </h3>
                <Moon className={`w-4 h-4 ${accent.textClass}`} />
              </div>

              <div className="space-y-2">
                {prayerInfo.allToday.map((p) => {
                  const cfg = prayerSettings[p.nameAr] || { adhanOffset: 0, iqamahDelay: 15 };
                  const adjAdhan = addMinutesToTime(p.time, cfg.adhanOffset);
                  const adjIqamah = addMinutesToTime(adjAdhan, cfg.iqamahDelay);
                  const pLabel = isAr ? p.nameAr : PRAYER_NAMES_EN[p.nameAr] || p.nameAr;

                  return (
                    <div
                      key={p.nameAr}
                      className={`flex items-center justify-between px-3.5 py-2.5 rounded-2xl text-xs border ${
                        p.isNext
                          ? 'bg-[#7c5cff]/20 border-[#9d85ff] text-white font-bold'
                          : 'bg-[#0b0d14]/80 border-slate-800/80 text-slate-300'
                      }`}
                    >
                      <span>{pLabel}</span>
                      <div className="flex items-center gap-3" dir="ltr">
                        <span>{adjAdhan}</span>
                        <span className={`text-[10px] ${accent.textClass}`}>
                          ({isAr ? 'إقامة' : 'Iqamah'} {adjIqamah})
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}
        </div>
      )}

      {/* ==================== 4. صفحة الملف الشخصي والإعدادات ==================== */}
      {activeTab === 'profile' && (
        <div className="space-y-4 relative z-10">
          <header className="flex items-center justify-between pt-1">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-xl bg-gradient-to-tr from-[#7c5cff] to-purple-400 flex items-center justify-center shadow-[0_0_15px_rgba(124,92,255,0.55)]">
                <Sparkles className="w-4 h-4 text-white" />
              </div>
              <span className="text-base font-bold tracking-tight bg-gradient-to-r from-[#a78bfa] to-white bg-clip-text text-transparent">
                Life OS
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={cycleSecondaryAccent}
                title={isAr ? 'تبديل اللمسة اللونية الثانوية' : 'Cycle Secondary Accent'}
                className={`px-2.5 h-9 rounded-full bg-[#151824]/90 border text-xs font-bold flex items-center gap-1.5 transition-all active:scale-95 ${accent.borderClass}`}
              >
                <span
                  style={{ backgroundColor: accent.hex }}
                  className="w-2.5 h-2.5 rounded-full shrink-0"
                />
                <span className={accent.textClass}>{isAr ? accent.nameAr : accent.nameEn}</span>
              </button>

              <button
                onClick={toggleLanguage}
                title={isAr ? 'تبديل اللغة إلى الإنجليزية' : 'Switch Language to Arabic'}
                className="px-3 h-9 rounded-full bg-[#151824]/90 backdrop-blur-md hover:bg-[#7c5cff]/25 border border-[#7c5cff]/40 text-xs font-bold text-[#c4b5fd] flex items-center gap-1.5 shadow-[0_0_15px_rgba(124,92,255,0.2)] transition-all active:scale-95"
              >
                <Globe className="w-3.5 h-3.5 text-[#9d85ff]" />
                <span>{isAr ? 'EN' : 'عربي'}</span>
              </button>

              <button
                onClick={() => setShowPinModal(true)}
                aria-label="More options"
                className="w-9 h-9 rounded-full bg-[#151824]/90 border border-white/10 text-slate-300 flex items-center justify-center"
              >
                <MoreHorizontal className="w-4 h-4" />
              </button>
            </div>
          </header>

          <section className="relative flex items-center justify-center pt-1 pb-1">
            <div className="relative w-52 h-52 flex items-center justify-center">
              <div
                style={{
                  background: `radial-gradient(circle, rgba(124,92,255,0.5) 0%, ${accent.hex}33 60%, transparent 75%)`,
                }}
                className="absolute inset-2 rounded-full blur-2xl animate-pulse"
              />

              <span
                className="w-4 h-4 rounded-full bg-gradient-to-br from-purple-200 to-[#7c5cff] shadow-[0_0_14px_#7c5cff] absolute top-4 left-2 z-20 animate-bounce"
                style={{ animationDuration: '3.2s' }}
              />
              <span
                style={{ backgroundColor: accent.hex }}
                className="w-3 h-3 rounded-full absolute top-2 right-5 z-20"
              />
              <span className="w-5 h-5 rounded-full bg-gradient-to-br from-fuchsia-300 to-[#6d4aff] shadow-[0_0_16px_#7c5cff] absolute bottom-7 right-1 z-20 animate-pulse" />
              <span
                style={{ backgroundColor: accent.hex }}
                className="w-3.5 h-3.5 rounded-full absolute -bottom-2 right-4 z-20"
              />

              <div
                style={{
                  borderRadius: '44% 56% 62% 38% / 42% 46% 54% 58%',
                }}
                className={`relative w-44 h-44 p-[4px] bg-gradient-to-tr ${accent.ringGradient} shadow-[0_0_40px_rgba(124,92,255,0.55)] z-10 overflow-hidden transition-transform duration-500 hover:scale-[1.03]`}
              >
                <div
                  style={{
                    borderRadius: '44% 56% 62% 38% / 42% 46% 54% 58%',
                  }}
                  className="w-full h-full bg-[#090812] overflow-hidden relative flex items-center justify-center"
                >
                  {!avatarFailed ? (
                    <img
                      src={avatarSrc}
                      alt="Mahdi"
                      onError={() => {
                        if (avatarSrc === '/avatar.jpg') setAvatarSrc('/avatar.png');
                        else setAvatarFailed(true);
                      }}
                      className="w-full h-full object-cover object-top scale-105"
                    />
                  ) : (
                    <span className="text-4xl font-bold text-[#c4b5fd]">M</span>
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-[#7c5cff]/25 via-transparent to-white/15 pointer-events-none" />
                </div>
              </div>

              <div
                className={`absolute bottom-5 ${
                  isAr ? '-right-2' : '-left-3'
                } z-30 px-3 py-1.5 rounded-2xl bg-[#18162b]/85 backdrop-blur-md border border-white/15 shadow-[0_8px_20px_rgba(0,0,0,0.6)] flex items-center gap-1.5`}
              >
                <span className="text-[11px] font-semibold text-slate-100 leading-tight">
                  {isAr ? 'مطور ومبدع رقمي' : 'Digital Creator'}
                </span>
                <Sparkles className={`w-3.5 h-3.5 shrink-0 ${accent.textClass}`} />
              </div>
            </div>

            <div
              className={`absolute ${
                isAr ? 'left-0' : 'right-0'
              } top-1/2 -translate-y-1/2 bg-[#121420]/90 backdrop-blur-xl border border-white/10 rounded-full py-2.5 px-1.5 flex flex-col items-center gap-3 shadow-[0_10px_28px_rgba(0,0,0,0.65)] z-20`}
            >
              <button
                onClick={handleLock}
                title={isAr ? 'قفل التطبيق' : 'Lock App'}
                className="w-8 h-8 rounded-full bg-[#7c5cff] text-white shadow-[0_0_12px_#7c5cff] flex items-center justify-center transition-transform active:scale-90"
              >
                <Lock className="w-4 h-4" />
              </button>
              <button
                onClick={toggleAlarm}
                title={isAr ? 'منبه الأذان' : 'Adhan Alarm'}
                className="w-8 h-8 rounded-full hover:bg-[#7c5cff]/20 text-[#9d85ff] flex items-center justify-center transition-colors"
              >
                {alarmEnabled ? <Bell className="w-4 h-4" /> : <BellOff className="w-4 h-4 text-slate-500" />}
              </button>
              <button
                onClick={() => (isPlayingAudio ? stopAdhanAudio() : playAdhanAudio(false))}
                title={isAr ? 'تشغيل/إيقاف الأذان' : 'Play/Stop Adhan'}
                className="w-8 h-8 rounded-full hover:bg-[#7c5cff]/20 text-[#9d85ff] flex items-center justify-center transition-colors"
              >
                <Volume2 className="w-4 h-4" />
              </button>
              <button
                onClick={() => setShowPinModal(true)}
                title={isAr ? 'تغيير رمز PIN' : 'Change PIN'}
                className="w-8 h-8 rounded-full hover:bg-[#7c5cff]/20 text-[#9d85ff] flex items-center justify-center transition-colors"
              >
                <KeyRound className="w-4 h-4" />
              </button>
              <button
                onClick={cycleSecondaryAccent}
                title={isAr ? 'تبديل اللمسة الثانوية' : 'Switch Accent'}
                className={`w-8 h-8 rounded-full hover:bg-white/10 flex items-center justify-center transition-colors ${accent.textClass}`}
              >
                <Palette className="w-4 h-4" />
              </button>
            </div>
          </section>

          <section className="space-y-1">
            <div className="flex items-center gap-2">
              <h1 className="text-3xl font-extrabold text-white tracking-tight">
                {isAr ? 'مهدي' : 'Mahdi'}
              </h1>
              <BadgeCheck className={`w-6 h-6 ${accent.textClass}`} />
            </div>
            <p className="text-xs text-slate-300 flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-[#9d85ff]" />
              <span>{isAr ? 'تيمقتن، أدرار • الجزائر' : 'Timokten, Adrar • Algeria'}</span>
            </p>
            <p className="text-xs text-slate-400 pt-0.5">
              {isAr ? 'عقل مركّز، حياة متوازنة.' : 'Focused mind, balanced life.'}
            </p>
          </section>

          <section className="rounded-2xl p-3.5 bg-[#121420]/90 border border-white/10 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-bold text-slate-200">
              <Palette className={`w-4 h-4 ${accent.textClass}`} />
              <span>{isAr ? 'اللمسة الثانوية:' : 'Secondary Accent:'}</span>
            </div>
            <div className="flex items-center gap-2">
              {ACCENT_ORDER.map((key) => {
                const item = SECONDARY_ACCENTS[key];
                const active = secondaryAccent === key;
                return (
                  <button
                    key={key}
                    onClick={() => selectSecondaryAccent(key)}
                    title={isAr ? item.nameAr : item.nameEn}
                    style={{ backgroundColor: item.hex }}
                    className={`w-6 h-6 rounded-full transition-all ${
                      active ? 'scale-125 ring-2 ring-white shadow-lg' : 'opacity-65 hover:opacity-100'
                    }`}
                  />
                );
              })}
            </div>
          </section>

          <section className="grid grid-cols-2 gap-3 pt-0.5">
            <button
              onClick={() => {
                setPinFeedback(null);
                setShowPinModal(true);
              }}
              className="py-3 px-4 rounded-full bg-gradient-to-r from-[#8b6eff] to-[#6d4aff] text-white text-xs font-bold shadow-[0_0_25px_rgba(124,92,255,0.55)] flex items-center justify-center gap-2 active:scale-95 transition-transform"
            >
              <KeyRound className="w-4 h-4" />
              <span>{isAr ? 'تغيير رمز PIN' : 'Change PIN'}</span>
            </button>

            <button
              onClick={handleLock}
              className="py-3 px-4 rounded-full bg-[#131522]/90 backdrop-blur-md hover:bg-[#1b1e30] border border-white/15 text-slate-100 text-xs font-bold flex items-center justify-center gap-2 active:scale-95 transition-transform"
            >
              <Lock className="w-4 h-4 text-[#a78bfa]" />
              <span>{isAr ? 'قفل التطبيق' : 'Lock App'}</span>
            </button>
          </section>

          <section className="grid grid-cols-2 gap-3 pt-0.5">
            <div
              onClick={() => setActiveTab('progress')}
              className="rounded-3xl p-4 relative overflow-hidden border border-[#7c5cff]/40 flex flex-col justify-between min-h-[195px] cursor-pointer group shadow-[0_10px_25px_rgba(124,92,255,0.18)]"
            >
              <img
                src="/banner-evening.jpg"
                alt="Daily Progress"
                className="absolute inset-0 w-full h-full object-cover opacity-75 group-hover:scale-105 transition-transform duration-500"
              />
              <div className="absolute inset-0 bg-gradient-to-b from-[#17132e]/85 via-[#17132e]/30 to-[#0b0917]/90" />

              <div className="relative z-10">
                <h3 className="text-sm font-bold text-white">
                  {isAr ? `إنجاز اليوم %${dailyProgress}` : `Daily Progress ${dailyProgress}%`}
                </h3>
                <p className="text-[10px] text-slate-300 mt-0.5">
                  {isAr ? 'التقدم اليومي المستمر' : 'Consistent daily progress'}
                </p>
              </div>

              <div className="relative z-10 self-center my-1">
                <div
                  className={`w-16 h-16 rounded-full p-[3px] bg-gradient-to-tr ${accent.ringGradient} shadow-[0_0_20px_rgba(124,92,255,0.45)] flex items-center justify-center`}
                >
                  <div className="w-full h-full rounded-full bg-[#131124]/85 backdrop-blur-sm flex items-center justify-center text-xs font-bold text-white">
                    {dailyProgress}%
                  </div>
                </div>
              </div>

              <div className="relative z-10 flex justify-end">
                <span className="w-8 h-8 rounded-full bg-[#7c5cff] shadow-[0_0_15px_#7c5cff] flex items-center justify-center text-white">
                  {isAr ? <ArrowLeft className="w-4 h-4" /> : <ArrowRight className="w-4 h-4" />}
                </span>
              </div>
            </div>

            <div className="flex flex-col justify-between gap-2.5">
              <button
                onClick={() => setShowPinModal(true)}
                className="w-full rounded-2xl p-3 bg-[#121420]/90 backdrop-blur-md hover:bg-[#191c2c] border border-white/10 flex items-center justify-between transition-all text-start"
              >
                <div className="flex items-center gap-1.5">
                  {isAr ? (
                    <ChevronLeft className="w-3.5 h-3.5 text-slate-500" />
                  ) : (
                    <ChevronRight className="w-3.5 h-3.5 text-slate-500" />
                  )}
                  <div>
                    <p className="text-xs font-bold text-white">
                      {isAr ? 'رمز الدخول السريع' : 'Quick Access PIN'}
                    </p>
                    <p className="text-[10px] text-slate-400">{isAr ? '4 أرقام' : '4 digits'}</p>
                  </div>
                </div>
                <div className="w-8 h-8 rounded-xl bg-[#7c5cff]/20 border border-[#7c5cff]/40 flex items-center justify-center text-[#a78bfa] shrink-0">
                  <KeyRound className="w-4 h-4" />
                </div>
              </button>

              <button
                onClick={toggleAlarm}
                className="w-full rounded-2xl p-3 bg-[#121420]/90 backdrop-blur-md hover:bg-[#191c2c] border border-white/10 flex items-center justify-between transition-all text-start"
              >
                <div className="flex items-center gap-1.5">
                  {isAr ? (
                    <ChevronLeft className="w-3.5 h-3.5 text-slate-500" />
                  ) : (
                    <ChevronRight className="w-3.5 h-3.5 text-slate-500" />
                  )}
                  <div>
                    <p className="text-xs font-bold text-white">
                      {isAr ? 'منبه الأذان' : 'Adhan Alarm'}
                    </p>
                    <p className={`text-[10px] ${accent.textClass}`}>
                      {alarmEnabled ? (isAr ? 'مفعّل' : 'Enabled') : isAr ? 'متوقف' : 'Disabled'}
                    </p>
                  </div>
                </div>
                <div className="w-8 h-8 rounded-xl bg-[#7c5cff]/20 border border-[#7c5cff]/40 flex items-center justify-center text-[#a78bfa] shrink-0">
                  <Bell className="w-4 h-4" />
                </div>
              </button>

              <button
                onClick={toggleLanguage}
                className="w-full rounded-2xl p-3 bg-[#121420]/90 backdrop-blur-md hover:bg-[#191c2c] border border-[#7c5cff]/35 flex items-center justify-between transition-all text-start"
              >
                <div className="flex items-center gap-1.5">
                  {isAr ? (
                    <ChevronLeft className="w-3.5 h-3.5 text-slate-500" />
                  ) : (
                    <ChevronRight className="w-3.5 h-3.5 text-slate-500" />
                  )}
                  <div>
                    <p className="text-xs font-bold text-white">
                      {isAr ? 'لغة التطبيق' : 'App Language'}
                    </p>
                    <p className="text-[10px] text-[#c4b5fd]">
                      {isAr ? 'العربية • اضغط للتبديل' : 'English • Tap to switch'}
                    </p>
                  </div>
                </div>
                <div className="w-8 h-8 rounded-xl bg-[#7c5cff]/25 border border-[#7c5cff]/50 flex items-center justify-center text-[#c4b5fd] shrink-0">
                  <Globe className="w-4 h-4" />
                </div>
              </button>
            </div>
          </section>

          {prayerInfo && (
            <section className="rounded-2xl p-3 bg-[#121420]/95 backdrop-blur-xl border border-[#7c5cff]/40 flex items-center justify-between gap-2 shadow-[0_0_25px_rgba(124,92,255,0.2)]">
              <button
                onClick={() => (isPlayingAudio ? stopAdhanAudio() : playAdhanAudio(false))}
                className="w-10 h-10 rounded-full bg-gradient-to-tr from-[#7c5cff] to-purple-400 text-white flex items-center justify-center shadow-[0_0_15px_#7c5cff] shrink-0 active:scale-95 transition-transform"
              >
                {isPlayingAudio ? (
                  <Square className="w-3.5 h-3.5 fill-white" />
                ) : (
                  <Play className="w-4 h-4 fill-white ml-0.5" />
                )}
              </button>

              <div className="flex items-center gap-[3px] h-7 flex-1 justify-center px-1">
                {[30, 55, 85, 45, 95, 70, 100, 60, 80, 40, 75, 50, 35, 60, 30].map((h, i) => (
                  <span
                    key={i}
                    style={{
                      height: `${h}%`,
                      backgroundColor: isPlayingAudio ? accent.hex : i < 9 ? '#7c5cff' : undefined,
                    }}
                    className={`w-[2.5px] rounded-full transition-all duration-300 ${
                      isPlayingAudio ? 'animate-pulse' : i >= 9 ? 'bg-slate-700' : ''
                    }`}
                  />
                ))}
              </div>

              <div className="flex items-center gap-2.5 shrink-0">
                <div className={isAr ? 'text-left' : 'text-right'}>
                  <p className="text-xs font-bold text-white">
                    {isAr ? 'الأذان القادم' : 'Next Adhan'}
                  </p>
                  <p className={`text-[11px] font-semibold ${accent.textClass}`} dir="ltr">
                    {nextPrayerDisplayName} {nextAdhanAdjusted}
                  </p>
                </div>
                <div className="w-9 h-9 rounded-xl bg-[#7c5cff]/20 border border-[#7c5cff]/40 flex items-center justify-center text-[#a78bfa]">
                  <Moon className="w-4 h-4" />
                </div>
              </div>
            </section>
          )}
        </div>
      )}

      {/* ==================== نافذة تغيير رمز الدخول السريع (Modal) ==================== */}
      {showPinModal && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-5">
          <div className="w-full max-w-sm rounded-3xl p-5 bg-[#131524] border border-[#7c5cff]/50 shadow-[0_0_40px_rgba(124,92,255,0.4)] space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-9 h-9 rounded-2xl bg-[#7c5cff]/20 border border-[#7c5cff]/40 flex items-center justify-center text-[#a78bfa]">
                  <KeyRound className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white">
                    {isAr ? 'تغيير رمز الدخول السريع (PIN)' : 'Change Quick Access PIN'}
                  </h3>
                  <p className="text-[10px] text-slate-400">
                    {isAr ? 'مكوّن من 4 أرقام لحماية بياناتك' : '4-digit code to protect your app'}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowPinModal(false)}
                className="w-8 h-8 rounded-full bg-white/5 hover:bg-white/15 text-slate-300 flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleChangePin} className="space-y-3">
              <div>
                <label className="block text-xs text-slate-400 mb-1">
                  {isAr ? 'الرمز الحالي' : 'Current PIN'}
                </label>
                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={4}
                  value={currentPinInput}
                  onChange={(e) => {
                    setPinFeedback(null);
                    setCurrentPinInput(e.target.value.replace(/\D/g, ''));
                  }}
                  placeholder="••••"
                  dir="ltr"
                  className="w-full rounded-2xl bg-[#0b0d14] border border-slate-800 focus:border-[#7c5cff] px-4 py-2.5 text-center text-base tracking-[0.6em] text-white outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs text-slate-400 mb-1">
                    {isAr ? 'الرمز الجديد' : 'New PIN'}
                  </label>
                  <input
                    type="password"
                    inputMode="numeric"
                    maxLength={4}
                    value={newPinInput}
                    onChange={(e) => {
                      setPinFeedback(null);
                      setNewPinInput(e.target.value.replace(/\D/g, ''));
                    }}
                    placeholder="••••"
                    dir="ltr"
                    className="w-full rounded-2xl bg-[#0b0d14] border border-slate-800 focus:border-[#7c5cff] px-3 py-2.5 text-center text-base tracking-[0.5em] text-white outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs text-slate-400 mb-1">
                    {isAr ? 'تأكيد الرمز' : 'Confirm PIN'}
                  </label>
                  <input
                    type="password"
                    inputMode="numeric"
                    maxLength={4}
                    value={confirmPinInput}
                    onChange={(e) => {
                      setPinFeedback(null);
                      setConfirmPinInput(e.target.value.replace(/\D/g, ''));
                    }}
                    placeholder="••••"
                    dir="ltr"
                    className="w-full rounded-2xl bg-[#0b0d14] border border-slate-800 focus:border-[#7c5cff] px-3 py-2.5 text-center text-base tracking-[0.5em] text-white outline-none"
                  />
                </div>
              </div>

              {pinFeedback && (
                <div
                  className={`rounded-2xl p-3 text-xs flex items-center gap-2 ${
                    pinFeedback.type === 'success'
                      ? 'bg-emerald-500/15 border border-emerald-500/35 text-emerald-200'
                      : 'bg-red-500/15 border border-red-500/35 text-red-200'
                  }`}
                >
                  {pinFeedback.type === 'success' ? (
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                  ) : (
                    <AlertCircle className="w-4 h-4 shrink-0" />
                  )}
                  <span>{pinFeedback.text}</span>
                </div>
              )}

              <button
                type="submit"
                className="w-full py-3 rounded-2xl bg-gradient-to-r from-[#8b6eff] to-[#6d4aff] text-xs font-bold text-white shadow-[0_0_20px_rgba(124,92,255,0.45)] flex items-center justify-center gap-2 active:scale-98"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>{isAr ? 'حفظ الرمز الجديد' : 'Save New PIN'}</span>
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ==================== شريط التنقل السفلي الكبسولي ==================== */}
      <nav className="fixed bottom-4 left-1/2 -translate-x-1/2 w-[calc(100%-2rem)] max-w-md z-40">
        <div className="bg-[#0e1018]/90 backdrop-blur-xl border border-white/10 rounded-full p-2 flex items-center justify-between shadow-[0_10px_30px_rgba(0,0,0,0.7)]">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;

            if (isActive) {
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className="flex items-center gap-2.5 bg-[#191c2b] border border-[#7c5cff]/35 rounded-full px-3.5 py-1.5 transition-all duration-300 shadow-[0_0_20px_rgba(124,92,255,0.2)]"
                >
                  <span className="w-9 h-9 rounded-full bg-[#8b6eff] text-white flex items-center justify-center shadow-[0_0_15px_#7c5cff]">
                    <Icon className="w-4 h-4" />
                  </span>
                  <span className="text-xs font-bold text-white whitespace-nowrap">
                    {item.label}
                  </span>
                </button>
              );
            }

            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                aria-label={item.label}
                className="w-11 h-11 rounded-full bg-[#151824] hover:bg-[#1e2233] border border-white/5 text-slate-400 hover:text-white flex items-center justify-center transition-all"
              >
                <Icon className="w-4 h-4" />
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}