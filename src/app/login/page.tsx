'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { Lock, Delete, ShieldCheck, Fingerprint } from 'lucide-react';
import Intro from './Intro';
import { HERO_IMAGE } from './heroImage';

const DEFAULT_PIN = '2026';

// إضافة البصمة الأصلية في تطبيق الهاتف (BiometricPlugin.java)
interface NativeBiometric {
  isAvailable: () => Promise<{ available: boolean; reason?: string }>;
  authenticate: (opts: { title: string; subtitle?: string; cancel: string }) => Promise<void>;
}

const getNativeBio = (): NativeBiometric | null => {
  if (typeof window === 'undefined') return null;
  const cap = (window as unknown as { Capacitor?: { Plugins?: Record<string, unknown> } }).Capacitor;
  return (cap?.Plugins?.BiometricNative as NativeBiometric | undefined) || null;
};

// خلفية فضائية بنفسجية: غيوم على الجانبين وأفق مضيء في الأسفل
const BACKGROUND = [
  'radial-gradient(ellipse 70% 36% at 108% 30%, rgba(99,60,255,.5), transparent 70%)',
  'radial-gradient(ellipse 60% 30% at -10% 20%, rgba(76,29,149,.5), transparent 70%)',
  'radial-gradient(ellipse 90% 20% at 0% 104%, rgba(124,58,237,.6), transparent 70%)',
  'radial-gradient(ellipse 90% 20% at 100% 104%, rgba(109,40,217,.55), transparent 70%)',
  'linear-gradient(180deg, #05030d 0%, #080519 55%, #05030d 100%)',
].join(',');

const KEY_STYLE: React.CSSProperties = {
  border: '1.5px solid transparent',
  background:
    'linear-gradient(160deg, #2b1760 0%, #0d0a26 62%) padding-box, linear-gradient(135deg, #b46bff 0%, #3b82f6 100%) border-box',
  boxShadow: '0 0 16px rgba(139,92,246,.22), inset 0 1px 0 rgba(255,255,255,.12)',
};

const DELETE_STYLE: React.CSSProperties = {
  ...KEY_STYLE,
  background:
    'linear-gradient(160deg, #6d3fd9 0%, #1b0f4a 70%) padding-box, linear-gradient(135deg, #b46bff 0%, #3b82f6 100%) border-box',
};

const KEY_CLASS =
  'h-[54px] rounded-[22px] text-2xl font-semibold text-white flex items-center justify-center active:scale-95 transition-transform';

export default function LoginPage() {
  const router = useRouter();
  const [pin, setPin] = useState<string>('');
  const [error, setError] = useState<string>('');
  const [success, setSuccess] = useState<boolean>(false);
  const [biometricSupported, setBiometricSupported] = useState<boolean>(false);
  const [showIntro, setShowIntro] = useState<boolean>(true);
  // البصمة هي الأساس، والرمز خيار جانبي 'checking' ثم 'yes' أو 'no'
  const [bioState, setBioState] = useState<'checking' | 'yes' | 'no'>('checking');
  const [showPin, setShowPin] = useState<boolean>(false);
  const autoTriedRef = useRef<boolean>(false);

  // الافتتاحية تظهر عند فتح التطبيق فقط، لا عند الضغط على زر القفل
  useEffect(() => {
    if (sessionStorage.getItem('lifeos_intro_seen') === 'true') setShowIntro(false);
  }, []);

  const finishIntro = () => {
    sessionStorage.setItem('lifeos_intro_seen', 'true');
    setShowIntro(false);
  };

  useEffect(() => {
    const bio = getNativeBio();
    if (bio) {
      bio
        .isAvailable()
        .then((r) => setBioState(r.available ? 'yes' : 'no'))
        .catch(() => setBioState('no'));
      return;
    }
    if (
      typeof window !== 'undefined' &&
      window.PublicKeyCredential &&
      PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable
    ) {
      PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable()
        .then((available) => {
          setBiometricSupported(available);
          setBioState(available ? 'yes' : 'no');
        })
        .catch(() => setBioState('no'));
    } else {
      setBioState('no');
    }
  }, []);

  useEffect(() => {
    if (pin.length === 4) {
      const savedPin = localStorage.getItem('lifeos_pin') || DEFAULT_PIN;
      if (pin === savedPin) {
        completeLogin();
      } else {
        setError('الرمز غير صحيح');
        setTimeout(() => {
          setPin('');
          setError('');
        }, 600);
      }
    }
  }, [pin]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key >= '0' && e.key <= '9' && pin.length < 4) {
        setPin((prev) => prev + e.key);
      } else if (e.key === 'Backspace') {
        setPin((prev) => prev.slice(0, -1));
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [pin]);

  const completeLogin = () => {
    setSuccess(true);
    sessionStorage.setItem('lifeos_authenticated', 'true');
    setTimeout(() => {
      router.push('/');
    }, 450);
  };

  const handleBiometricAuth = async () => {
    setError('');

    // تطبيق الهاتف: نافذة البصمة الأصلية للنظام
    const bio = getNativeBio();
    if (bio) {
      try {
        const info = await bio.isAvailable();
        if (!info.available) {
          setError(
            info.reason === 'permission'
              ? 'صلاحية البصمة غير مضافة في هذه النسخة من التطبيق'
              : 'لا توجد بصمة مسجّلة في الهاتف، استخدم الرمز'
          );
          return;
        }
        await bio.authenticate({ title: 'Mahdi Life OS', subtitle: 'ادخل ببصمتك', cancel: 'إلغاء' });
        completeLogin();
      } catch (e) {
        const msg = String((e as { message?: string })?.message ?? e);
        if (msg.includes('USE_BIOMETRIC')) {
          setError('صلاحية البصمة غير مضافة في هذه النسخة من التطبيق');
          setShowPin(true);
        } else if (!/cancel|إلغاء/i.test(msg)) {
          setError('تعذّر التحقق بالبصمة، جرّب مرة أخرى أو استخدم الرمز');
        }
      }
      return;
    }

    try {
      if (!biometricSupported) {
        setError('البصمة غير مفعّلة على هذا المتصفح، استخدم الرمز 2026');
        return;
      }

      const challenge = new Uint8Array(32);
      window.crypto.getRandomValues(challenge);
      const savedCredId = localStorage.getItem('lifeos_webauthn_id');

      if (!savedCredId) {
        const credential = (await navigator.credentials.create({
          publicKey: {
            challenge,
            rp: { name: 'Mahdi Life OS' },
            user: {
              id: new Uint8Array([1, 2, 3, 4]),
              name: 'mahdi@lifeos.local',
              displayName: 'Mahdi',
            },
            pubKeyCredParams: [{ alg: -7, type: 'public-key' }],
            authenticatorSelection: {
              authenticatorAttachment: 'platform',
              userVerification: 'required',
            },
            timeout: 60000,
          },
        })) as PublicKeyCredential;

        if (credential) {
          localStorage.setItem('lifeos_webauthn_id', credential.id);
          completeLogin();
        }
      } else {
        const assertion = await navigator.credentials.get({
          publicKey: {
            challenge,
            userVerification: 'required',
            timeout: 60000,
          },
        });

        if (assertion) {
          completeLogin();
        }
      }
    } catch {
      setError('تم إلغاء التحقق بالبصمة أو فشل التعرف');
    }
  };

  // البصمة هي الأساس: تُطلب تلقائياً بعد الافتتاحية
  useEffect(() => {
    if (bioState === 'yes' && !showIntro && !success && !autoTriedRef.current) {
      autoTriedRef.current = true;
      handleBiometricAuth();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bioState, showIntro]);

  const pinVisible = showPin || bioState === 'no';

  const press = (digit: string) => {
    if (pin.length < 4 && !success) setPin((p) => p + digit);
  };

  return (
    <div
      className="min-h-screen text-slate-100 relative overflow-hidden flex flex-col items-center px-5 pt-5 pb-4"
      style={{ background: BACKGROUND }}
    >
      {showIntro && <Intro onDone={finishIntro} />}

      <div className="relative z-10 w-full flex flex-col items-center">
        {/* الشعار والأيقونات العائمة من التصميم */}
        <img
          src={HERO_IMAGE}
          alt="Mahdi Life OS"
          className="w-full max-w-[380px]"
          style={{
            maskImage: 'radial-gradient(ellipse closest-side at 50% 50%, #000 66%, transparent 100%)',
            WebkitMaskImage: 'radial-gradient(ellipse closest-side at 50% 50%, #000 66%, transparent 100%)',
          }}
        />

        <h1 className="text-[34px] leading-none font-extrabold tracking-tight text-center -mt-1">
          <span className="bg-gradient-to-b from-white to-slate-300 bg-clip-text text-transparent">Mahdi </span>
          <span className="bg-gradient-to-b from-[#c4b5fd] to-[#8b5cf6] bg-clip-text text-transparent">Life OS</span>
        </h1>

        <div className="flex items-center justify-center gap-3 mt-2">
          <span className="h-px w-10 bg-gradient-to-r from-transparent to-[#7c5cff]" />
          <span className="text-[13px] text-slate-200">مساحتك الخاصة للتركيز والإنجاز</span>
          <span className="h-px w-10 bg-gradient-to-l from-transparent to-[#7c5cff]" />
        </div>

        {/* البصمة هي الواجهة الأساسية */}
        {!pinVisible && bioState !== 'no' && (
          <div className="w-full max-w-[330px] mt-10 flex flex-col items-center">
            <button
              onClick={handleBiometricAuth}
              aria-label="دخول بالبصمة"
              className="w-32 h-32 rounded-full flex items-center justify-center active:scale-95 transition-transform"
              style={{
                border: '1.5px solid transparent',
                background:
                  'radial-gradient(circle at 50% 35%, #5b2fd6 0%, #1a0f3d 72%) padding-box, linear-gradient(135deg, #a855f7, #22d3ee) border-box',
                boxShadow: '0 0 44px rgba(139,92,246,.55), inset 0 0 26px rgba(167,139,250,.25)',
              }}
            >
              <Fingerprint className="w-16 h-16 text-[#e9ddff]" />
            </button>

            <p className="mt-5 text-[18px] font-semibold text-white">دخول بالبصمة</p>
            <p className="mt-1 text-xs text-slate-400">المس المستشعر لفتح التطبيق</p>

            {error && <p className="text-xs text-red-400 pt-3 text-center">{error}</p>}

            <button
              onClick={() => setShowPin(true)}
              className="mt-6 py-2 px-4 text-sm text-[#c4b5fd] underline underline-offset-4"
            >
              استخدم رمز الدخول
            </button>
          </div>
        )}

        {/* لوحة إدخال الرمز (خيار جانبي) */}
        {pinVisible && (
        <>
        <div
          className="relative w-full max-w-[330px] mt-9 rounded-[28px] px-5 pt-8 pb-5 text-center"
          style={{
            background: 'linear-gradient(180deg, rgba(40,20,90,.55), rgba(12,8,36,.75))',
            border: '1.5px solid rgba(139,92,246,.6)',
            boxShadow: '0 0 30px rgba(124,58,237,.25), inset 0 0 24px rgba(139,92,246,.12)',
            backdropFilter: 'blur(8px)',
          }}
        >
          <div
            className="absolute -top-6 left-1/2 -translate-x-1/2 w-12 h-12 rounded-full flex items-center justify-center"
            style={{
              background: '#150c34',
              border: '1.5px solid rgba(167,139,250,.8)',
              boxShadow: '0 0 18px rgba(124,92,246,.55)',
            }}
          >
            {success ? (
              <ShieldCheck className="w-5 h-5 text-emerald-400" />
            ) : (
              <Lock className="w-5 h-5 text-[#c4b5fd]" />
            )}
          </div>

          <p className="text-[15px] font-semibold text-white">أدخل رمز الدخول السريع</p>

          <div className={`flex justify-center gap-5 mt-4 ${error ? 'animate-bounce' : ''}`}>
            {[0, 1, 2, 3].map((idx) => {
              const filled = idx < pin.length;
              const isNext = idx === pin.length && !success && !error;
              return (
                <div
                  key={idx}
                  className={`w-6 h-6 rounded-full border-2 transition-all duration-200 ${
                    success
                      ? 'bg-emerald-400 border-emerald-300 shadow-[0_0_12px_#34d399]'
                      : error
                      ? 'bg-red-500 border-red-400 shadow-[0_0_12px_#ef4444]'
                      : filled
                      ? 'bg-[#7c5cff] border-[#c4b5fd] shadow-[0_0_16px_#7c5cff] scale-110'
                      : isNext
                      ? 'border-[#c4b5fd] shadow-[0_0_14px_rgba(167,139,250,.8)]'
                      : 'border-[#6d4bd6]/60'
                  }`}
                />
              );
            })}
          </div>

          {error && <p className="text-xs text-red-400 pt-3">{error}</p>}
        </div>

        {/* لوحة الأرقام */}
        <div className="w-full max-w-[330px] mt-6 grid grid-cols-3 gap-3" dir="ltr">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((num) => (
            <button key={num} onClick={() => press(num)} className={KEY_CLASS} style={KEY_STYLE}>
              {num}
            </button>
          ))}

          <div />

          <button onClick={() => press('0')} className={KEY_CLASS} style={KEY_STYLE}>
            0
          </button>

          <button
            onClick={() => !success && setPin((p) => p.slice(0, -1))}
            aria-label="حذف"
            className={KEY_CLASS}
            style={DELETE_STYLE}
          >
            <Delete className="w-6 h-6" />
          </button>
        </div>
        </>
        )}

        {pinVisible && bioState === 'yes' && (
        <button
          onClick={handleBiometricAuth}
          dir="ltr"
          className="w-full max-w-[330px] mt-5 h-[64px] rounded-full flex items-center px-3 active:scale-[.98] transition-transform"
          style={{
            border: '1.5px solid transparent',
            background:
              'linear-gradient(90deg, #150c36, #0b0826) padding-box, linear-gradient(90deg, #a855f7, #22d3ee) border-box',
            boxShadow: '0 0 24px rgba(139,92,246,.3)',
          }}
        >
          <span
            className="w-12 h-12 rounded-full flex items-center justify-center shrink-0"
            style={{
              background: 'radial-gradient(circle, #4c1d95, #1a0f3d)',
              boxShadow: '0 0 18px rgba(167,139,250,.6)',
            }}
          >
            <Fingerprint className="w-6 h-6 text-[#d8c8ff]" />
          </span>
          <span className="w-px h-8 bg-white/15 mx-3" />
          <span dir="rtl" className="flex-1 text-center text-[15px] font-semibold text-white">
            دخول بالبصمة
          </span>
        </button>
        )}

        <div className="flex items-center gap-3 mt-5 text-[12px] text-[#a78bfa]/80">
          <span className="h-px w-16 bg-gradient-to-r from-transparent to-[#7c5cff]/60" />
          <span>Mahdi Life OS &nbsp;v1.0</span>
          <span className="h-px w-16 bg-gradient-to-l from-transparent to-[#7c5cff]/60" />
        </div>
      </div>
    </div>
  );
}
