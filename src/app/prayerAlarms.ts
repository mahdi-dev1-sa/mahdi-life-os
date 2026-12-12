import { Coordinates, PrayerTimes, Prayer } from 'adhan';
import { getAlgeriaPrayerMethod } from '../lib/prayer';

interface Notifications {
  requestPermissions: () => Promise<{ display: string }>;
  createChannel: (channel: unknown) => Promise<unknown>;
  getPending: () => Promise<{ notifications: { id: number }[] }>;
  schedule: (options: unknown) => Promise<unknown>;
  cancel: (options: unknown) => Promise<unknown>;
}

type Settings = Record<string, { adhanOffset: number; iqamahDelay: number }>;

const DAYS = 3;
const BASE_ID = 1000000;
const PRAYERS = [
  { key: Prayer.Fajr, ar: 'الفجر', en: 'Fajr' },
  { key: Prayer.Dhuhr, ar: 'الظهر', en: 'Dhuhr' },
  { key: Prayer.Asr, ar: 'العصر', en: 'Asr' },
  { key: Prayer.Maghrib, ar: 'المغرب', en: 'Maghrib' },
  { key: Prayer.Isha, ar: 'العشاء', en: 'Isha' },
];

const getPlugin = () =>
  (window as unknown as { Capacitor?: { Plugins?: { LocalNotifications?: Notifications } } }).Capacitor
    ?.Plugins?.LocalNotifications;

// خدمة الأذان الصوتية الخاصة (موجودة في تطبيق الهاتف فقط): لا تقطعها قائمة الإشعارات
interface AdhanNativeApi {
  schedule: (options: { alarms: { id: number; at: number; title: string }[]; replace?: boolean }) => Promise<unknown>;
  stop: () => Promise<unknown>;
}

const getNative = () =>
  (window as unknown as { Capacitor?: { Plugins?: { AdhanNative?: AdhanNativeApi } } }).Capacitor?.Plugins?.AdhanNative;

// يمنع تداخل جدولتين عند تغيير الإعدادات بسرعة
let queue: Promise<boolean> = Promise.resolve(false);

async function run(enabled: boolean, settings: Settings, isAr: boolean) {
  const plugin = getPlugin();
  if (!plugin) return false;

  const pending = await plugin.getPending();
  const old = pending.notifications.filter((n) => n.id >= BASE_ID && n.id < BASE_ID + 10000);
  if (old.length) await plugin.cancel({ notifications: old.map((n) => ({ id: n.id })) });
  if (!enabled) {
    await getNative()?.schedule({ alarms: [] });
    return false;
  }

  const permission = await plugin.requestPermissions();
  if (permission.display !== 'granted') return false;

  await plugin.createChannel({ id: 'adhan', name: 'الأذان', sound: 'adhan.mp3', importance: 5, visibility: 1 });
  await plugin.createChannel({ id: 'iqamah', name: 'الإقامة', importance: 4, visibility: 1 });

  const coords = new Coordinates(27.0167, 1.0167);
  const now = Date.now();
  const notifications: unknown[] = [];
  const native = getNative();
  const nativeAlarms: { id: number; at: number; title: string }[] = [];

  for (let i = 0; i < DAYS; i++) {
    const day = new Date();
    day.setHours(12, 0, 0, 0);
    day.setDate(day.getDate() + i);
    const times = new PrayerTimes(coords, day, getAlgeriaPrayerMethod());
    const dayId = BASE_ID + (Math.floor(day.getTime() / 86400000) % 1000) * 10;

    PRAYERS.forEach((p, index) => {
      const cfg = settings[p.ar] || { adhanOffset: 0, iqamahDelay: 15 };
      const base = new Date(times.timeForPrayer(p.key)!);
      base.setSeconds(0, 0);
      const adhanAt = base.getTime() + cfg.adhanOffset * 60000;
      const iqamahAt = adhanAt + cfg.iqamahDelay * 60000;
      const name = isAr ? p.ar : p.en;

      const add = (kind: number, at: number, channelId: string, title: string) => {
        if (at <= now) return;
        if (kind === 0 && native) {
          nativeAlarms.push({ id: dayId + index * 2, at, title });
          return;
        }
        notifications.push({
          id: dayId + index * 2 + kind,
          channelId,
          title,
          body: isAr ? 'تيمقتن' : 'Timokten',
          schedule: { at: new Date(at).toISOString(), allowWhileIdle: true },
        });
      };
      add(0, adhanAt, 'adhan', isAr ? `حان الآن أذان ${name}` : `${name} Adhan`);
      add(1, iqamahAt, 'iqamah', isAr ? `إقامة صلاة ${name}` : `${name} Iqamah`);
    });
  }

  await plugin.schedule({ notifications });
  if (native) await native.schedule({ alarms: nativeAlarms });
  return true;
}

// تعيد true إذا تكفّل نظام الهاتف بالأذان
// حماية: إن تعطل التطبيق أثناء الجدولة نتخطاها مرة واحدة حتى لا يتكرر التعطل عند كل فتح
const GUARD = 'lifeos_sched_guard';
const ERR = 'lifeos_sched_err';
let guardChecked = false;

function lastErr() {
  try {
    const e = localStorage.getItem(ERR);
    return e ? ` | آخر خطأ: ${e}` : '';
  } catch {
    return '';
  }
}

async function guardedRun(enabled: boolean, settings: Settings, isAr: boolean) {
  try {
    if (!guardChecked) {
      guardChecked = true;
      if (localStorage.getItem(GUARD) === '1') {
        localStorage.removeItem(GUARD);
        localStorage.setItem(ERR, 'تعطل التطبيق أثناء الجدولة السابقة فتم تخطيها مرة');
        return false;
      }
    }
    localStorage.setItem(GUARD, '1');
    const ok = await run(enabled, settings, isAr);
    localStorage.removeItem(GUARD);
    if (ok) localStorage.removeItem(ERR);
    return ok;
  } catch (e) {
    try {
      localStorage.removeItem(GUARD);
      localStorage.setItem(ERR, e instanceof Error ? e.message : String(e));
    } catch {
      // تجاهل
    }
    return false;
  }
}

export function schedulePrayerAlarms(enabled: boolean, settings: Settings, isAr: boolean) {
  queue = queue.then(() => guardedRun(enabled, settings, isAr));
  return queue;
}

export type TestKind = 'check' | 'clear' | 'plain' | 'adhan' | 'service';

// اختبار خطوة خطوة: تعيد نصاً يبيّن أين توقفت العملية إن فشلت
export async function testNativeAlarm(kind: TestKind, isAr: boolean): Promise<string> {
  const plugin = getPlugin();
  if (!plugin) {
    return isAr ? 'إضافة الإشعارات غير متاحة (لست داخل تطبيق الهاتف)' : 'Notifications plugin unavailable';
  }

  let step = 'permissions';
  try {
    const permission = await plugin.requestPermissions();
    if (permission.display !== 'granted') {
      return isAr ? 'إذن الإشعارات مرفوض: فعّله من إعدادات الهاتف' : 'Notification permission denied';
    }

    step = 'pending';
    const pending = await plugin.getPending();
    const mine = pending.notifications.filter((n) => n.id >= BASE_ID && n.id < BASE_ID + 10000);

    if (kind === 'check') {
      return isAr
        ? `الإذن ممنوح. الإشعارات المجدولة في الهاتف: ${mine.length}${lastErr()}`
        : `Permission granted. Pending notifications: ${mine.length}${lastErr()}`;
    }

    if (kind === 'clear') {
      step = 'cancel';
      if (mine.length) await plugin.cancel({ notifications: mine.map((n) => ({ id: n.id })) });
      return isAr ? `تم حذف ${mine.length} إشعار مجدول` : `Cleared ${mine.length} pending notifications`;
    }

    if (kind === 'service') {
      const native = getNative();
      if (!native) return isAr ? 'الخدمة الصوتية غير موجودة في هذه النسخة' : 'Native adhan service missing';
      step = 'native';
      await native.schedule({
        replace: false,
        alarms: [
          { id: BASE_ID + 9999, at: Date.now() + 60000, title: isAr ? 'اختبار الأذان بالخدمة' : 'Adhan service test' },
        ],
      });
      return isAr ? 'تمت الجدولة بعد دقيقة. أغلق التطبيق وانتظر.' : 'Scheduled in 1 minute. Close the app and wait.';
    }

    step = 'channel';
    const channelId = kind === 'adhan' ? 'adhan' : 'test_plain';
    if (kind === 'adhan') {
      await plugin.createChannel({ id: 'adhan', name: 'الأذان', sound: 'adhan.mp3', importance: 5, visibility: 1 });
    } else {
      await plugin.createChannel({ id: 'test_plain', name: 'اختبار', importance: 5, visibility: 1 });
    }

    step = 'schedule';
    await plugin.schedule({
      notifications: [
        {
          id: BASE_ID + 9990 + (kind === 'adhan' ? 1 : 0),
          channelId,
          title: isAr ? 'اختبار الأذان' : 'Adhan test',
          body: kind === 'adhan' ? (isAr ? 'بصوت الأذان' : 'With adhan sound') : (isAr ? 'بصوت الهاتف العادي' : 'With default sound'),
          schedule: { at: new Date(Date.now() + 60000).toISOString(), allowWhileIdle: true },
        },
      ],
    });
    return isAr ? 'تمت الجدولة. أغلق التطبيق وانتظر دقيقة.' : 'Scheduled. Close the app and wait a minute.';
  } catch (e) {
    return `ERR @ ${step}: ${e instanceof Error ? e.message : String(e)}`;
  }
}
