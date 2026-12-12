'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { CalendarDays, ChevronLeft, ChevronRight, X, Trash2, Check, AlarmClock } from 'lucide-react';

interface CalEvent {
  id: string;
  date: string;
  time: string;
  text: string;
  done: boolean;
  alarm: boolean;
}

interface CalData {
  marks: Record<string, string>;
  events: CalEvent[];
}

interface Notifications {
  requestPermissions: () => Promise<{ display: string }>;
  schedule: (options: unknown) => Promise<unknown>;
  cancel: (options: unknown) => Promise<unknown>;
}

const STORE = 'lifeos_calendar';
const OFFSET_KEY = 'lifeos_hijri_offset';
const MARK_COLORS = ['#7c5cff', '#34d399', '#fb923c'];
const WEEK_AR = ['سبت', 'أحد', 'إثنين', 'ثلاثاء', 'أربعاء', 'خميس', 'جمعة'];
const WEEK_EN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const pad = (n: number) => String(n).padStart(2, '0');
const keyOf = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const toId = (id: string) => Number(id) % 2147483647;

// متوفر داخل تطبيق الهاتف فقط
const getPlugin = () =>
  (window as unknown as { Capacitor?: { Plugins?: { LocalNotifications?: Notifications } } }).Capacitor
    ?.Plugins?.LocalNotifications;

const HIJRI = 'u-ca-islamic-umalqura-nu-latn';
const hijriDay = new Intl.DateTimeFormat(`en-${HIJRI}`, { day: 'numeric' });
const hijriNum = new Intl.DateTimeFormat(`en-${HIJRI}`, { day: 'numeric', month: 'numeric' });

const shift = (d: Date, offset: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + offset, 12);

export default function CalendarCard({ isAr }: { isAr: boolean }) {
  const [today, setToday] = useState<Date | null>(null);
  const [view, setView] = useState<Date | null>(null);
  const [selected, setSelected] = useState('');
  const [open, setOpen] = useState(false);
  const [data, setData] = useState<CalData>({ marks: {}, events: [] });
  const [offset, setOffset] = useState(0);
  const [text, setText] = useState('');
  const [time, setTime] = useState('09:00');
  const [alarm, setAlarm] = useState(true);
  const [message, setMessage] = useState('');

  // لا نقرأ التاريخ أثناء البناء المسبق للصفحة
  useEffect(() => {
    const now = new Date();
    setToday(now);
    setView(new Date(now.getFullYear(), now.getMonth(), 1));
    setSelected(keyOf(now));
    try {
      const saved = JSON.parse(localStorage.getItem(STORE) || 'null');
      if (saved) setData({ marks: saved.marks || {}, events: saved.events || [] });
      setOffset(Number(localStorage.getItem(OFFSET_KEY) || 0));
    } catch {
      // بيانات تالفة: نبدأ من جديد
    }
  }, []);

  const save = (next: CalData) => {
    setData(next);
    localStorage.setItem(STORE, JSON.stringify(next));
  };

  const hijriMonthTitle = useMemo(() => {
    if (!view) return '';
    const mid = shift(new Date(view.getFullYear(), view.getMonth(), 15), offset);
    return new Intl.DateTimeFormat(`${isAr ? 'ar' : 'en'}-${HIJRI}`, { month: 'long', year: 'numeric' }).format(mid);
  }, [view, offset, isAr]);

  if (!today || !view) return <div className="w-[60px] h-12 shrink-0" />;

  const todayKey = keyOf(today);
  const hasToday = !!data.marks[todayKey] || data.events.some((e) => e.date === todayKey && !e.done);
  const gregTitle = new Intl.DateTimeFormat(isAr ? 'ar' : 'en-US', { month: 'long', year: 'numeric' }).format(view);

  const weekdays = isAr ? WEEK_AR : WEEK_EN;
  const lead = isAr ? (view.getDay() + 1) % 7 : view.getDay();
  const daysInMonth = new Date(view.getFullYear(), view.getMonth() + 1, 0).getDate();
  const cells: (number | null)[] = [...Array(lead).fill(null), ...Array.from({ length: daysInMonth }, (_, i) => i + 1)];

  const selectedDate = selected ? new Date(`${selected}T12:00:00`) : today;
  const selectedTitle =
    new Intl.DateTimeFormat(isAr ? 'ar' : 'en-US', { weekday: 'long', day: 'numeric', month: 'long' }).format(selectedDate) +
    ' • ' +
    new Intl.DateTimeFormat(`${isAr ? 'ar' : 'en'}-${HIJRI}`, { day: 'numeric', month: 'long', year: 'numeric' }).format(
      shift(selectedDate, offset)
    );
  const dayEvents = data.events.filter((e) => e.date === selected).sort((a, b) => a.time.localeCompare(b.time));

  const setMark = (color: string | null) => {
    const marks = { ...data.marks };
    if (color && marks[selected] !== color) marks[selected] = color;
    else delete marks[selected];
    save({ ...data, marks });
  };

  const addEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = text.trim();
    if (!trimmed || !selected) return;
    const id = Date.now().toString();
    let scheduled = false;
    let note = '';
    if (alarm) {
      const at = new Date(`${selected}T${time}:00`);
      const plugin = getPlugin();
      if (at.getTime() <= Date.now()) {
        note = isAr ? 'الوقت مضى، حُفظت المهمة بدون تنبيه' : 'Time has passed, saved without an alert';
      } else if (!plugin) {
        note = isAr ? 'التنبيه يعمل في تطبيق الهاتف فقط، حُفظت المهمة' : 'Alerts work in the phone app only, task saved';
      } else {
        try {
          const permission = await plugin.requestPermissions();
          if (permission.display === 'granted') {
            await plugin.schedule({
              notifications: [
                {
                  id: toId(id),
                  title: isAr ? 'مهمة من التقويم' : 'Calendar task',
                  body: trimmed,
                  schedule: { at: at.toISOString(), allowWhileIdle: true },
                },
              ],
            });
            scheduled = true;
          } else {
            note = isAr ? 'فعّل الإشعارات من إعدادات الهاتف' : 'Enable notifications in phone settings';
          }
        } catch {
          note = isAr ? 'تعذر ضبط التنبيه، حُفظت المهمة' : 'Could not set the alert, task saved';
        }
      }
    }
    save({ ...data, events: [...data.events, { id, date: selected, time, text: trimmed, done: false, alarm: scheduled }] });
    setText('');
    setMessage(note);
  };

  const cancelAlarm = (ev: CalEvent) => {
    if (ev.alarm) getPlugin()?.cancel({ notifications: [{ id: toId(ev.id) }] });
  };

  const toggleEvent = (ev: CalEvent) => {
    if (!ev.done) cancelAlarm(ev);
    save({ ...data, events: data.events.map((x) => (x.id === ev.id ? { ...x, done: !x.done, alarm: x.done ? x.alarm : false } : x)) });
  };

  const deleteEvent = (ev: CalEvent) => {
    cancelAlarm(ev);
    save({ ...data, events: data.events.filter((x) => x.id !== ev.id) });
  };

  const changeOffset = (n: number) => {
    setOffset(n);
    localStorage.setItem(OFFSET_KEY, String(n));
  };

  const moveMonth = (n: number) => setView(new Date(view.getFullYear(), view.getMonth() + n, 1));
  const Prev = isAr ? ChevronRight : ChevronLeft;
  const Next = isAr ? ChevronLeft : ChevronRight;

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        title={isAr ? 'التقويم' : 'Calendar'}
        className="relative w-[60px] h-12 rounded-2xl bg-[#131524] border border-[#7c5cff]/40 shadow-[0_0_16px_rgba(124,92,255,0.3)] flex flex-col items-center justify-center leading-none shrink-0 active:scale-95 transition-transform"
      >
        <span className="text-[17px] font-bold text-white">{today.getDate()}</span>
        <span className="text-[10px] text-[#c4b5fd] mt-1" dir="ltr">
          ☾ {hijriNum.format(shift(today, offset))}
        </span>
        {hasToday && <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-emerald-400" />}
      </button>

      {open &&
        createPortal(
        <div
          className="fixed inset-0 z-[70] bg-black/65 flex items-end justify-center"
          onClick={() => setOpen(false)}
        >
          <div
            dir={isAr ? 'rtl' : 'ltr'}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md max-h-[90vh] overflow-y-auto rounded-t-3xl bg-[#0d0f1c] border-t border-x border-[#7c5cff]/40 p-4 pb-8 space-y-4"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-white font-bold">
                <CalendarDays className="w-5 h-5 text-[#a78bfa]" />
                <span>{isAr ? 'التقويم' : 'Calendar'}</span>
              </div>
              <button onClick={() => setOpen(false)} aria-label={isAr ? 'إغلاق' : 'Close'} className="text-slate-400">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex items-center justify-between">
              <button onClick={() => moveMonth(-1)} aria-label="prev" className="p-2 rounded-full bg-white/5">
                <Prev className="w-4 h-4 text-white" />
              </button>
              <div className="text-center">
                <p className="text-white font-bold">{gregTitle}</p>
                <p className="text-[11px] text-[#c4b5fd]">{hijriMonthTitle}</p>
              </div>
              <button onClick={() => moveMonth(1)} aria-label="next" className="p-2 rounded-full bg-white/5">
                <Next className="w-4 h-4 text-white" />
              </button>
            </div>

            <div className="grid grid-cols-7 gap-1 text-center" dir={isAr ? 'rtl' : 'ltr'}>
              {weekdays.map((w) => (
                <span key={w} className="text-[10px] text-slate-500 pb-1">
                  {w}
                </span>
              ))}
              {cells.map((day, i) => {
                if (day === null) return <span key={`b${i}`} />;
                const date = new Date(view.getFullYear(), view.getMonth(), day);
                const k = keyOf(date);
                const isSel = k === selected;
                const isToday = k === todayKey;
                const mark = data.marks[k];
                const pending = data.events.filter((x) => x.date === k && !x.done).length;
                return (
                  <button
                    key={k}
                    onClick={() => {
                      setSelected(k);
                      setMessage('');
                    }}
                    className={`relative h-12 rounded-xl flex flex-col items-center justify-center leading-none transition-colors ${
                      isSel ? 'bg-[#7c5cff]/30 border border-[#a78bfa]' : 'border border-transparent bg-white/[0.03]'
                    }`}
                    style={mark ? { boxShadow: `inset 0 0 0 1.5px ${mark}` } : undefined}
                  >
                    <span className={`text-sm font-semibold ${isToday ? 'text-emerald-300' : 'text-white'}`}>{day}</span>
                    <span className="text-[9px] text-slate-400 mt-0.5">{hijriDay.format(shift(date, offset))}</span>
                    {pending > 0 && (
                      <span className="absolute bottom-0.5 w-1.5 h-1.5 rounded-full" style={{ background: mark || '#fbbf24' }} />
                    )}
                  </button>
                );
              })}
            </div>

            <div className="rounded-2xl bg-white/[0.04] border border-slate-800 p-3 space-y-3">
              <p className="text-sm font-bold text-white">{selectedTitle}</p>

              <div className="flex items-center gap-2">
                <span className="text-[11px] text-slate-400">{isAr ? 'تعليم اليوم:' : 'Mark day:'}</span>
                {MARK_COLORS.map((c) => (
                  <button
                    key={c}
                    onClick={() => setMark(c)}
                    aria-label="mark"
                    className="w-6 h-6 rounded-full"
                    style={{ background: c, outline: data.marks[selected] === c ? '2px solid white' : 'none', outlineOffset: 2 }}
                  />
                ))}
                {data.marks[selected] && (
                  <button onClick={() => setMark(null)} className="text-[11px] text-slate-400 underline">
                    {isAr ? 'إزالة' : 'Clear'}
                  </button>
                )}
              </div>

              {dayEvents.length === 0 ? (
                <p className="text-xs text-slate-500">{isAr ? 'لا مهام في هذا اليوم' : 'No tasks on this day'}</p>
              ) : (
                <ul className="space-y-2">
                  {dayEvents.map((ev) => (
                    <li key={ev.id} className="flex items-center gap-2 rounded-xl bg-[#131524] px-3 py-2">
                      <button
                        onClick={() => toggleEvent(ev)}
                        aria-label="done"
                        className={`w-5 h-5 rounded-full border flex items-center justify-center shrink-0 ${
                          ev.done ? 'bg-emerald-500 border-emerald-400' : 'border-slate-600'
                        }`}
                      >
                        {ev.done && <Check className="w-3 h-3 text-white" />}
                      </button>
                      <span className="text-xs text-[#c4b5fd] shrink-0" dir="ltr">
                        {ev.time}
                      </span>
                      <span className={`flex-1 text-sm ${ev.done ? 'line-through text-slate-500' : 'text-white'}`}>{ev.text}</span>
                      {ev.alarm && <AlarmClock className="w-3.5 h-3.5 text-amber-300 shrink-0" />}
                      <button onClick={() => deleteEvent(ev)} aria-label="delete" className="text-slate-500 hover:text-red-300">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}

              <form onSubmit={addEvent} className="space-y-2">
                <input
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  placeholder={isAr ? 'مهمة جديدة لهذا اليوم...' : 'New task for this day...'}
                  className="w-full rounded-xl bg-[#0b0d14] border border-slate-800 px-3 py-2.5 text-sm text-white placeholder:text-slate-500 outline-none focus:border-[#7c5cff]"
                />
                <div className="flex items-center gap-2">
                  <input
                    type="time"
                    value={time}
                    onChange={(e) => setTime(e.target.value)}
                    className="rounded-xl bg-[#0b0d14] border border-slate-800 px-2 py-2 text-sm text-white [color-scheme:dark]"
                  />
                  <label className="flex items-center gap-1.5 text-xs text-slate-300">
                    <input type="checkbox" checked={alarm} onChange={(e) => setAlarm(e.target.checked)} />
                    {isAr ? 'نبّهني' : 'Alert me'}
                  </label>
                  <button type="submit" className="ms-auto px-4 py-2 rounded-full bg-[#7c5cff] text-xs font-bold text-white">
                    {isAr ? 'إضافة' : 'Add'}
                  </button>
                </div>
                {message && <p className="text-[11px] text-amber-300">{message}</p>}
              </form>
            </div>

            <div className="flex items-center justify-between text-[11px] text-slate-400">
              <span>{isAr ? 'تعديل التاريخ الهجري:' : 'Hijri adjust:'}</span>
              <div className="flex gap-1.5" dir="ltr">
                {[-1, 0, 1].map((n) => (
                  <button
                    key={n}
                    onClick={() => changeOffset(n)}
                    className={`px-2.5 py-1 rounded-full border ${
                      offset === n ? 'border-[#a78bfa] text-white bg-[#7c5cff]/30' : 'border-slate-700'
                    }`}
                  >
                    {n > 0 ? `+${n}` : n}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
        ,
          document.body
        )}
    </>
  );
}
