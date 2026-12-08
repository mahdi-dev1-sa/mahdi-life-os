import { Coordinates, CalculationMethod, PrayerTimes, Prayer } from 'adhan';

// إحداثيات تيمقتن / أدرار الافتراضية
const DEFAULT_COORDS = new Coordinates(27.0167, 1.0167);

export function getAlgeriaPrayerMethod() {
  const params = CalculationMethod.MuslimWorldLeague();
  params.fajrAngle = 18;
  params.ishaAngle = 17;
  return params;
}

export interface NextPrayerInfo {
  nameAr: string;
  timeFormatted: string;
  remainingText: string;
  allToday: { nameAr: string; time: string; isNext: boolean }[];
}

const PRAYER_NAMES_AR: Record<string, string> = {
  fajr: 'الفجر',
  sunrise: 'الشروق',
  dhuhr: 'الظهر',
  asr: 'العصر',
  maghrib: 'المغرب',
  isha: 'العشاء',
};

export function getPrayerSummary(date: Date = new Date()): NextPrayerInfo {
  const method = getAlgeriaPrayerMethod();
  const todayTimes = new PrayerTimes(DEFAULT_COORDS, date, method);
  let next = todayTimes.nextPrayer();
  let targetTimes = todayTimes;

  if (next === Prayer.None || next === Prayer.Sunrise) {
    if (next === Prayer.None) {
      const tomorrow = new Date(date);
      tomorrow.setDate(tomorrow.getDate() + 1);
      targetTimes = new PrayerTimes(DEFAULT_COORDS, tomorrow, method);
      next = Prayer.Fajr;
    } else {
      next = Prayer.Dhuhr;
    }
  }

  const nextTime = targetTimes.timeForPrayer(next)!;
  const diffMs = nextTime.getTime() - date.getTime();
  const diffMins = Math.max(1, Math.floor(diffMs / 60000));
  const hours = Math.floor(diffMins / 60);
  const mins = diffMins % 60;

  const remainingText =
    hours > 0 ? `بعد ${hours} س و ${mins} د` : `بعد ${mins} دقيقة`;

  const formatT = (d: Date) =>
    d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });

  const prayersList: Prayer[] = [
    Prayer.Fajr,
    Prayer.Dhuhr,
    Prayer.Asr,
    Prayer.Maghrib,
    Prayer.Isha,
  ];

  const allToday = prayersList.map((p) => ({
    nameAr: PRAYER_NAMES_AR[p],
    time: formatT(todayTimes.timeForPrayer(p)!),
    isNext: targetTimes === todayTimes && next === p,
  }));

  return {
    nameAr: PRAYER_NAMES_AR[next] || 'الصلاة القادمة',
    timeFormatted: formatT(nextTime),
    remainingText,
    allToday,
  };
}
