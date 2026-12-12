'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Lock, Sparkles, Delete, ShieldCheck, Fingerprint } from 'lucide-react';
import Intro from './Intro';

const DEFAULT_PIN = '2026';

export default function LoginPage() {
  const router = useRouter();
  const [pin, setPin] = useState<string>('');
  const [error, setError] = useState<string>('');
  const [success, setSuccess] = useState<boolean>(false);
  const [biometricSupported, setBiometricSupported] = useState<boolean>(false);
  const [showIntro, setShowIntro] = useState<boolean>(true);

  // الافتتاحية تظهر عند فتح التطبيق فقط، لا عند الضغط على زر القفل
  useEffect(() => {
    if (sessionStorage.getItem('lifeos_intro_seen') === 'true') setShowIntro(false);
  }, []);

  const finishIntro = () => {
    sessionStorage.setItem('lifeos_intro_seen', 'true');
    setShowIntro(false);
  };

  useEffect(() => {
    if (
      typeof window !== 'undefined' &&
      window.PublicKeyCredential &&
      PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable
    ) {
      PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable().then(
        (available) => setBiometricSupported(available)
      );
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

  return (
    <div className="min-h-screen bg-[#07080d] text-slate-100 flex flex-col items-center justify-between p-6 relative overflow-hidden">
      {showIntro && <Intro onDone={finishIntro} />}
      <div className="absolute top-[5%] right-[-15%] w-72 h-72 bg-[#7c5cff]/20 rounded-full blur-[110px] pointer-events-none" />
      <div className="absolute bottom-[10%] left-[-15%] w-72 h-72 bg-purple-800/20 rounded-full blur-[110px] pointer-events-none" />

      <div className="mt-10 text-center z-10 space-y-3">
        <div className="w-16 h-16 mx-auto rounded-2xl bg-[#131524] border border-[#7c5cff]/60 shadow-[0_0_25px_rgba(124,92,255,0.4)] flex items-center justify-center">
          {success ? (
            <ShieldCheck className="w-8 h-8 text-emerald-400" />
          ) : (
            <Sparkles className="w-8 h-8 text-[#8b6eff]" />
          )}
        </div>

        <h1 className="text-3xl font-bold tracking-wide text-white font-serif pt-1">
          Mahdi Life OS
        </h1>
        <p className="text-xs text-slate-400">
          مساحتك الخاصة للتركيز والإنجاز
        </p>
      </div>

      <div className="my-6 z-10 flex flex-col items-center space-y-3">
        <Lock className="w-5 h-5 text-[#8b6eff]" />
        <span className="text-xs text-slate-400">أدخل رمز الدخول السريع</span>

        <div className={`flex gap-4 pt-1 ${error ? 'animate-bounce' : ''}`}>
          {[0, 1, 2, 3].map((idx) => {
            const filled = idx < pin.length;
            return (
              <div
                key={idx}
                className={`w-4 h-4 rounded-full border transition-all duration-200 ${
                  success
                    ? 'bg-emerald-400 border-emerald-300 shadow-[0_0_12px_#34d399]'
                    : error
                    ? 'bg-red-500 border-red-400 shadow-[0_0_12px_#ef4444]'
                    : filled
                    ? 'bg-[#7c5cff] border-[#a78bfa] shadow-[0_0_15px_#7c5cff] scale-110'
                    : 'bg-[#121420] border-slate-700/80'
                }`}
              />
            );
          })}
        </div>

        {error && <p className="text-xs text-red-400 pt-1">{error}</p>}
      </div>

      <div className="w-full max-w-[270px] z-10" dir="ltr">
        <div className="grid grid-cols-3 gap-4 place-items-center">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((num) => (
            <button
              key={num}
              onClick={() => pin.length < 4 && !success && setPin((p) => p + num)}
              className="w-16 h-16 rounded-full bg-[#141625]/70 hover:bg-[#7c5cff]/20 active:scale-95 border border-[#7c5cff]/30 shadow-[0_0_15px_rgba(124,92,255,0.1)] text-xl font-medium text-white flex items-center justify-center transition-all backdrop-blur-md"
            >
              {num}
            </button>
          ))}

          <div className="w-16 h-16" />

          <button
            onClick={() => pin.length < 4 && !success && setPin((p) => p + '0')}
            className="w-16 h-16 rounded-full bg-[#141625]/70 hover:bg-[#7c5cff]/20 active:scale-95 border border-[#7c5cff]/30 shadow-[0_0_15px_rgba(124,92,255,0.1)] text-xl font-medium text-white flex items-center justify-center transition-all backdrop-blur-md"
          >
            0
          </button>

          <button
            onClick={() => !success && setPin((p) => p.slice(0, -1))}
            aria-label="حذف"
            className="w-16 h-16 rounded-full text-slate-400 hover:text-white active:scale-95 flex items-center justify-center transition-all"
          >
            <Delete className="w-6 h-6" />
          </button>
        </div>
      </div>

      <button
        onClick={handleBiometricAuth}
        className="mt-6 mb-4 z-10 flex items-center gap-2 text-xs text-slate-300 hover:text-[#a78bfa] py-2 px-4 rounded-full transition-colors"
      >
        <Fingerprint className="w-5 h-5 text-[#8b6eff]" />
        <span>دخول بالبصمة</span>
      </button>
    </div>
  );
}