'use client';

import React, { useEffect, useState } from 'react';
import { AlarmClock, X } from 'lucide-react';

interface Notifications {
  requestPermissions: () => Promise<{ display: string }>;
  schedule: (options: unknown) => Promise<unknown>;
  cancel: (options: unknown) => Promise<unknown>;
}

const KEY = 'lifeos_reminders';

// متوفر داخل تطبيق الهاتف فقط
const getPlugin = () =>
  (window as unknown as { Capacitor?: { Plugins?: { LocalNotifications?: Notifications } } }).Capacitor
    ?.Plugins?.LocalNotifications;

const toId = (noteId: string) => Number(noteId) % 2147483647;

const readAll = (): Record<string, string> => {
  try {
    return JSON.parse(localStorage.getItem(KEY) || '{}');
  } catch {
    return {};
  }
};

const save = (noteId: string, at: string | null) => {
  const all = readAll();
  if (at) all[noteId] = at;
  else delete all[noteId];
  localStorage.setItem(KEY, JSON.stringify(all));
};

export function cancelNoteReminder(noteId: string) {
  save(noteId, null);
  getPlugin()?.cancel({ notifications: [{ id: toId(noteId) }] });
}

export default function NoteReminder({ noteId, text, isAr }: { noteId: string; text: string; isAr: boolean }) {
  const [saved, setSaved] = useState<string | null>(null);
  const [value, setValue] = useState('');
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    setSaved(readAll()[noteId] || null);
  }, [noteId]);

  const schedule = async () => {
    const at = new Date(value);
    if (!value || at.getTime() <= Date.now()) {
      setMessage(isAr ? 'اختر وقتاً في المستقبل' : 'Pick a future time');
      return;
    }
    const plugin = getPlugin();
    if (!plugin) {
      setMessage(isAr ? 'المنبه يعمل في تطبيق الهاتف فقط' : 'Reminders work in the phone app only');
      return;
    }
    try {
      const permission = await plugin.requestPermissions();
      if (permission.display !== 'granted') {
        setMessage(isAr ? 'فعّل الإشعارات من إعدادات الهاتف' : 'Enable notifications in phone settings');
        return;
      }
      await plugin.schedule({
        notifications: [
          {
            id: toId(noteId),
            title: isAr ? 'تذكير من Life OS' : 'Life OS reminder',
            body: text,
            schedule: { at: at.toISOString(), allowWhileIdle: true },
          },
        ],
      });
      save(noteId, at.toISOString());
      setSaved(at.toISOString());
      setOpen(false);
      setMessage('');
    } catch {
      setMessage(isAr ? 'تعذر ضبط المنبه' : 'Could not set the reminder');
    }
  };

  const passed = saved !== null && new Date(saved).getTime() <= Date.now();

  return (
    <div className="mt-1.5 space-y-1.5">
      <div className="flex items-center gap-2 text-[11px]">
        <button type="button" onClick={() => setOpen(!open)} className="flex items-center gap-1 text-[#c4b5fd]">
          <AlarmClock className="w-3.5 h-3.5" />
          <span>
            {saved
              ? new Date(saved).toLocaleString(isAr ? 'ar-DZ' : 'en-US', { dateStyle: 'short', timeStyle: 'short' })
              : isAr
              ? 'أضف منبه'
              : 'Add reminder'}
          </span>
          {passed && <span className="text-slate-500">{isAr ? '(انتهى)' : '(past)'}</span>}
        </button>
        {saved && (
          <button
            type="button"
            aria-label={isAr ? 'إلغاء المنبه' : 'Cancel reminder'}
            onClick={() => {
              cancelNoteReminder(noteId);
              setSaved(null);
            }}
            className="text-slate-500 hover:text-red-300"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {open && (
        <div className="flex items-center gap-2">
          <input
            type="datetime-local"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            className="rounded-xl bg-[#0b0d14] border border-slate-800 px-2 py-1.5 text-[11px] text-white [color-scheme:dark]"
          />
          <button type="button" onClick={schedule} className="px-3 py-1.5 rounded-full bg-[#7c5cff] text-[11px] font-bold">
            {isAr ? 'ضبط' : 'Set'}
          </button>
        </div>
      )}

      {message && <p className="text-[10px] text-red-300">{message}</p>}
    </div>
  );
}
