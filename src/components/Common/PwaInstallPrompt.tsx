'use client';

import { useEffect, useState } from 'react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

const DISMISS_KEY = 'sp_pwa_install_dismissed_at';
const DISMISS_TTL_MS = 14 * 24 * 60 * 60 * 1000; // 14 days

export default function PwaInstallPrompt() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [showIosTip, setShowIosTip] = useState(false);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    // 1. Register Service Worker for offline caching & Android/iOS PWA installability
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(() => {
        // Ignore registration errors in private/restricted browsers
      });
    }

    // Check if already installed in standalone app mode
    const isStandalone =
      window.matchMedia?.('(display-mode: standalone)').matches ||
      (window.navigator as Navigator & { standalone?: boolean }).standalone === true;
    if (isStandalone) return;

    // Respect recent dismissal
    try {
      const dismissedAt = Number(localStorage.getItem(DISMISS_KEY) || '0');
      if (dismissedAt && Date.now() - dismissedAt < DISMISS_TTL_MS) return;
    } catch {
      // Ignore storage errors
    }

    // 2. Android Chrome / Edge / Samsung Internet native install prompt
    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
      setTimeout(() => setVisible(true), 2800);
    };
    window.addEventListener('beforeinstallprompt', onBeforeInstall);

    // 3. iPhone / iPad Safari manual Add-to-Home-Screen hint
    const ua = window.navigator.userAgent;
    const isIos = /iPad|iPhone|iPod/.test(ua);
    const isSafari = /Safari/.test(ua) && !/CriOS|FxiOS|EdgiOS/.test(ua);
    let iosTimer: ReturnType<typeof setTimeout> | undefined;
    if (isIos && isSafari) {
      iosTimer = setTimeout(() => {
        setShowIosTip(true);
        setVisible(true);
      }, 3200);
    }

    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      if (iosTimer) clearTimeout(iosTimer);
    };
  }, []);

  const handleDismiss = () => {
    setVisible(false);
    try {
      localStorage.setItem(DISMISS_KEY, String(Date.now()));
    } catch {
      // Ignore storage errors
    }
  };

  const handleInstall = async () => {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    const choice = await deferredPrompt.userChoice;
    if (choice.outcome === 'accepted') {
      setVisible(false);
      setDeferredPrompt(null);
    } else {
      handleDismiss();
    }
  };

  if (!visible || (!deferredPrompt && !showIosTip)) return null;

  return (
    <div
      role="region"
      aria-label="Install Sweet Psilocybe App"
      className="fixed bottom-4 left-1/2 z-[90] w-[calc(100%-2rem)] max-w-md -translate-x-1/2 rounded-2xl border border-[#F6AFCF]/45 bg-[#0B0D12]/95 px-4 py-3 text-[#F7F3EF] shadow-2xl"
      style={{ paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))' }}
    >
      <div className="flex items-center gap-3">
        <img
          src="/icons/icon-192.png"
          alt="Sweet Psilocybe app icon"
          width={40}
          height={40}
          className="h-10 w-10 shrink-0 rounded-xl border border-[#F6AFCF]/30"
        />
        <div className="min-w-0 flex-1">
          <p className="text-sm font-bold leading-tight text-[#F7F3EF]">
            Install Sweet Psilocybe
          </p>
          {showIosTip ? (
            <p className="mt-0.5 text-xs leading-snug text-[#F7F3EF]/80">
              Tap <span className="font-semibold text-[#F6AFCF]">Share</span> then{' '}
              <span className="font-semibold text-[#F6AFCF]">Add to Home Screen</span> for full-screen app mode.
            </p>
          ) : (
            <p className="mt-0.5 text-xs leading-snug text-[#F7F3EF]/80">
              Add to your home screen for full-screen speed &amp; offline access.
            </p>
          )}
        </div>
        {deferredPrompt && (
          <button
            type="button"
            onClick={handleInstall}
            className="min-h-[44px] shrink-0 rounded-full bg-[#F6AFCF] px-4 py-2 text-xs font-extrabold text-[#0B0B0B] transition-transform duration-150 active:scale-[0.97] cursor-pointer"
          >
            Install
          </button>
        )}
        <button
          type="button"
          onClick={handleDismiss}
          aria-label="Dismiss install banner"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm text-[#F7F3EF]/70 hover:bg-white/10 hover:text-white cursor-pointer"
        >
          ✕
        </button>
      </div>
    </div>
  );
}
