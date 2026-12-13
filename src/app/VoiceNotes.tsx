'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Mic, Square, Trash2, Type } from 'lucide-react';

// ملاحظات صوتية: تسجيل صوتي يُحفظ في الهاتف (IndexedDB)، وإملاء صوتي يتحول إلى نص

interface Clip {
  id: string;
  createdAt: number;
  duration: number;
  mime: string;
  blob: Blob;
}

interface ClipView extends Clip {
  url: string;
}

const DB_NAME = 'lifeos_voice';
const STORE = 'clips';

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      req.result.createObjectStore(STORE, { keyPath: 'id' });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function readClips(): Promise<Clip[]> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const req = db.transaction(STORE, 'readonly').objectStore(STORE).getAll();
    req.onsuccess = () => resolve(req.result as Clip[]);
    req.onerror = () => reject(req.error);
  });
}

async function writeClip(clip: Clip): Promise<void> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readwrite');
    tx.objectStore(STORE).put(clip);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

async function removeClip(id: string): Promise<void> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readwrite');
    tx.objectStore(STORE).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

// إضافة الإملاء الأصلية في تطبيق الهاتف (SpeechPlugin.java)
interface SpeechNative {
  listen: (opts: { lang: string; prompt?: string }) => Promise<{ text: string }>;
}

const getSpeechNative = (): SpeechNative | null => {
  if (typeof window === 'undefined') return null;
  const cap = (window as unknown as { Capacitor?: { Plugins?: Record<string, unknown> } }).Capacitor;
  return (cap?.Plugins?.SpeechNative as SpeechNative | undefined) || null;
};

// بديل للمتصفح العادي
interface WebRecognition {
  lang: string;
  interimResults: boolean;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
}
type WebRecognitionCtor = new () => WebRecognition;

const pad = (n: number) => String(n).padStart(2, '0');
const fmtDuration = (s: number) => `${pad(Math.floor(s / 60))}:${pad(s % 60)}`;

export default function VoiceNotes({
  isAr,
  onTranscript,
}: {
  isAr: boolean;
  onTranscript: (text: string) => void;
}) {
  const [clips, setClips] = useState<ClipView[]>([]);
  const [recording, setRecording] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [dictating, setDictating] = useState(false);
  const [msg, setMsg] = useState('');

  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const startedAtRef = useRef(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const urlsRef = useRef<string[]>([]);

  const toView = useCallback((list: Clip[]): ClipView[] => {
    return list
      .sort((a, b) => b.createdAt - a.createdAt)
      .map((c) => {
        const url = URL.createObjectURL(c.blob);
        urlsRef.current.push(url);
        return { ...c, url };
      });
  }, []);

  const reload = useCallback(async () => {
    try {
      urlsRef.current.forEach((u) => URL.revokeObjectURL(u));
      urlsRef.current = [];
      setClips(toView(await readClips()));
    } catch {
      setMsg(isAr ? 'تعذّر قراءة التسجيلات المحفوظة' : 'Could not read saved recordings');
    }
  }, [isAr, toView]);

  useEffect(() => {
    reload();
    return () => {
      urlsRef.current.forEach((u) => URL.revokeObjectURL(u));
      if (timerRef.current) clearInterval(timerRef.current);
      const rec = recorderRef.current;
      if (rec && rec.state !== 'inactive') {
        try {
          rec.stop();
        } catch {
          // تجاهل
        }
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const startRecording = async () => {
    setMsg('');
    try {
      if (!navigator.mediaDevices || typeof MediaRecorder === 'undefined') {
        setMsg(isAr ? 'التسجيل الصوتي غير متاح هنا' : 'Audio recording is not available here');
        return;
      }
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mime =
        ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg'].find((m) =>
          MediaRecorder.isTypeSupported(m)
        ) || '';
      const rec = mime ? new MediaRecorder(stream, { mimeType: mime }) : new MediaRecorder(stream);

      chunksRef.current = [];
      rec.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) chunksRef.current.push(e.data);
      };
      rec.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        const type = rec.mimeType || mime || 'audio/webm';
        const blob = new Blob(chunksRef.current, { type });
        const duration = Math.max(1, Math.round((Date.now() - startedAtRef.current) / 1000));
        if (blob.size > 0) {
          try {
            await writeClip({ id: Date.now().toString(), createdAt: Date.now(), duration, mime: type, blob });
            await reload();
          } catch {
            setMsg(isAr ? 'تعذّر حفظ التسجيل' : 'Could not save the recording');
          }
        }
      };

      recorderRef.current = rec;
      startedAtRef.current = Date.now();
      rec.start();
      setElapsed(0);
      setRecording(true);
      timerRef.current = setInterval(() => {
        setElapsed(Math.round((Date.now() - startedAtRef.current) / 1000));
      }, 500);
    } catch {
      setMsg(isAr ? 'تعذّر الوصول إلى الميكروفون، تأكد من منح الإذن للتطبيق' : 'Microphone unavailable, please allow access');
    }
  };

  const stopRecording = () => {
    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = null;
    const rec = recorderRef.current;
    if (rec && rec.state !== 'inactive') rec.stop();
    setRecording(false);
  };

  const dictate = async () => {
    setMsg('');
    const lang = isAr ? 'ar-DZ' : 'en-US';
    const native = getSpeechNative();

    if (native) {
      setDictating(true);
      try {
        const res = await native.listen({ lang, prompt: isAr ? 'تكلّم الآن' : 'Speak now' });
        if (res.text) onTranscript(res.text);
        else setMsg(isAr ? 'لم أسمع شيئاً' : 'Nothing heard');
      } catch (e) {
        const m = String((e as { message?: string })?.message ?? e);
        if (!/cancel/i.test(m)) {
          setMsg(
            isAr
              ? 'تعذّر الإملاء. تأكد من وجود خدمة التعرف على الكلام من Google والاتصال بالإنترنت'
              : 'Dictation failed. Check Google speech services and internet'
          );
        }
      }
      setDictating(false);
      return;
    }

    const w = window as unknown as { SpeechRecognition?: WebRecognitionCtor; webkitSpeechRecognition?: WebRecognitionCtor };
    const Ctor = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!Ctor) {
      setMsg(isAr ? 'الإملاء الصوتي غير متاح هنا' : 'Dictation is not available here');
      return;
    }
    const sr = new Ctor();
    sr.lang = lang;
    sr.interimResults = false;
    sr.onresult = (e) => {
      const t = e.results[0]?.[0]?.transcript;
      if (t) onTranscript(t);
    };
    sr.onerror = () => setMsg(isAr ? 'تعذّر الإملاء' : 'Dictation failed');
    sr.onend = () => setDictating(false);
    setDictating(true);
    sr.start();
  };

  const deleteClip = async (id: string) => {
    try {
      await removeClip(id);
      await reload();
    } catch {
      setMsg(isAr ? 'تعذّر حذف التسجيل' : 'Could not delete');
    }
  };

  const busy = recording || dictating;

  return (
    <div className="space-y-2.5">
      <div className="flex items-center gap-2">
        {recording ? (
          <button
            onClick={stopRecording}
            className="flex-1 h-10 rounded-2xl bg-red-500/90 text-white text-xs font-semibold flex items-center justify-center gap-2 animate-pulse"
          >
            <Square className="w-3.5 h-3.5" />
            <span>{isAr ? 'إيقاف وحفظ' : 'Stop & save'}</span>
            <span dir="ltr" className="tabular-nums">{fmtDuration(elapsed)}</span>
          </button>
        ) : (
          <button
            onClick={startRecording}
            disabled={busy}
            className="flex-1 h-10 rounded-2xl bg-[#7c5cff]/20 border border-[#7c5cff]/50 text-white text-xs font-semibold flex items-center justify-center gap-2 disabled:opacity-40 active:scale-95 transition-transform"
          >
            <Mic className="w-4 h-4" />
            <span>{isAr ? 'تسجيل صوتي' : 'Record'}</span>
          </button>
        )}

        <button
          onClick={dictate}
          disabled={busy}
          className="flex-1 h-10 rounded-2xl bg-white/5 border border-white/15 text-white text-xs font-semibold flex items-center justify-center gap-2 disabled:opacity-40 active:scale-95 transition-transform"
        >
          <Type className="w-4 h-4" />
          <span>{dictating ? (isAr ? 'أستمع...' : 'Listening...') : isAr ? 'إملاء إلى نص' : 'Dictate to text'}</span>
        </button>
      </div>

      {msg && <p className="text-[11px] text-red-300 leading-relaxed">{msg}</p>}

      {clips.length > 0 && (
        <div className="space-y-2">
          {clips.map((c) => (
            <div
              key={c.id}
              className="rounded-2xl p-2.5 bg-[#0e101a]/90 border border-white/10 flex items-center gap-2"
            >
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 text-[10px] text-slate-500 mb-1" dir="ltr">
                  <Mic className="w-3 h-3 text-[#a78bfa]" />
                  <span>
                    {new Date(c.createdAt).toLocaleString(isAr ? 'ar-DZ' : 'en-US', {
                      day: '2-digit',
                      month: '2-digit',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                  <span>• {fmtDuration(c.duration)}</span>
                </div>
                <audio controls preload="metadata" src={c.url} className="w-full h-8" />
              </div>
              <button
                onClick={() => deleteClip(c.id)}
                aria-label="Delete recording"
                className="w-7 h-7 rounded-full hover:bg-red-500/15 text-slate-500 hover:text-red-300 flex items-center justify-center shrink-0 transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
