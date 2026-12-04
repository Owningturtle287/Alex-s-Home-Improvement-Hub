import { useCallback, useEffect, useRef, useState } from 'react';
import type { CalendarEvent, Room } from '../model';
import { reminderHint, type Permission, type ReminderControls } from './reminderState';

export type { ReminderControls } from './reminderState';

function requiresHomeScreen() {
  const appleMobile = /iPhone|iPad|iPod/.test(navigator.userAgent) ||
    navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1;
  const standalone = matchMedia('(display-mode: standalone)').matches ||
    (navigator as Navigator & {standalone?: boolean}).standalone;
  return appleMobile && !standalone;
}

function getStatus(): Permission {
  if (requiresHomeScreen()) return 'webInstall';
  if (!('Notification' in window) || !('serviceWorker' in navigator)) return 'unsupported';
  switch (Notification.permission) {
    case 'granted': return 'allowed';
    case 'denied': return 'disabled';
    default: return 'ask';
  }
}

const webLimit = 'This version of the website can send a test alert. Scheduled alerts use the native app.';

export function useReminders(_events: CalendarEvent[], _rooms: Room[], ready: boolean, _open: (id: string, day: string) => void): ReminderControls {
  const [status, setStatus] = useState<Permission>('checking');
  const [problem, setProblem] = useState<string | null>(null);
  const registration = useRef<Promise<ServiceWorkerRegistration> | null>(null);

  const refresh = useCallback(async () => {
    const current = getStatus();
    setStatus(current);
    if (current === 'webInstall' || current === 'unsupported') return;
    try {
      registration.current ??= navigator.serviceWorker.register(new URL('./reminders-sw.js', document.baseURI))
        .then(() => navigator.serviceWorker.ready);
      await registration.current;
      setProblem(null);
    } catch {
      registration.current = null;
      setProblem('The notification service worker couldn’t start. Reload the app and try again.');
    }
  }, []);

  useEffect(() => {
    if (!ready) return;
    void refresh();
    const onFocus = () => { void refresh(); };
    window.addEventListener('focus', onFocus);
    return () => window.removeEventListener('focus', onFocus);
  }, [ready, refresh]);

  const enable = async () => {
    if (getStatus() !== 'ask') return;
    try {
      // Safari requires the permission request to start directly inside the tap handler.
      await Notification.requestPermission();
      await refresh();
    } catch {
      setProblem('iPhone couldn’t request notification access. Open the app from its Home Screen icon and try again.');
    }
  };

  const test = async () => {
    if (Notification.permission !== 'granted') throw new Error('Allow notifications before sending a test.');
    if (!registration.current) await refresh();
    const worker = await registration.current;
    if (!worker) throw new Error('The notification service worker couldn’t start. Reload the app and try again.');
    await worker.showNotification('Home Improvement Hub', {
      body: 'Your test alert arrived.',
      tag: 'hub-test-reminder',
      icon: new URL('./icons/hub-192.png', document.baseURI).href,
    });
    return 'Test alert sent.';
  };

  return {
    status, exact: false, problem, enable, retry: refresh, enableExact: async () => {},
    detail: status === 'allowed' ? webLimit : `${reminderHint[status]} ${status === 'ask' ? webLimit : ''}`.trim(),
    test: status === 'allowed' ? test : undefined,
    testLabel: 'Send test alert',
  };
}
