'use client';

import { useEffect, useState } from 'react';

export type DevicePerformanceTier = 'low' | 'mobile' | 'desktop';

interface NavigatorWithDeviceHints extends Navigator {
  deviceMemory?: number;
  connection?: {
    saveData?: boolean;
    effectiveType?: string;
  };
}

/**
 * Detects device GPU/CPU capability using standard browser signals:
 * - Viewport width (< 768px = mobile)
 * - CPU core count (navigator.hardwareConcurrency <= 4 on mobile = low-end)
 * - RAM hint on Android Chrome (navigator.deviceMemory <= 4 = low-end)
 * - Data Saver mode (navigator.connection.saveData)
 * - OS Reduced Motion preference (prefers-reduced-motion: reduce)
 */
export function detectDevicePerformanceTier(): DevicePerformanceTier {
  if (typeof window === 'undefined') return 'desktop';

  const isMobileWidth = window.innerWidth < 768;
  const nav = navigator as NavigatorWithDeviceHints;
  const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  const saveData = nav.connection?.saveData === true;
  const slowNet =
    nav.connection?.effectiveType === '2g' || nav.connection?.effectiveType === 'slow-2g';

  if (reducedMotion || saveData || slowNet) {
    return 'low';
  }

  if (isMobileWidth) {
    const cores = typeof nav.hardwareConcurrency === 'number' ? nav.hardwareConcurrency : 8;
    const ramGb = typeof nav.deviceMemory === 'number' ? nav.deviceMemory : 8;
    // Older/budget Android devices typically report <= 4 cores or <= 4 GB deviceMemory
    if (cores <= 4 || ramGb <= 4) {
      return 'low';
    }
    return 'mobile';
  }

  return 'desktop';
}

export function useDevicePerformanceTier(): DevicePerformanceTier {
  const [tier, setTier] = useState<DevicePerformanceTier>('desktop');

  useEffect(() => {
    const update = () => setTier(detectDevicePerformanceTier());
    update();
    window.addEventListener('resize', update);
    const mq = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    mq?.addEventListener?.('change', update);
    return () => {
      window.removeEventListener('resize', update);
      mq?.removeEventListener?.('change', update);
    };
  }, []);

  return tier;
}
