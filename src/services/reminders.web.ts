import { useCallback, useEffect, useRef, useState } from 'react';
import { dueWebReminders, reminderCalendarFile, type CalendarEvent, type Room } from '../model';
import { reminderHint, type Permission, type ReminderControls } from './reminderState';
import { applicationKey, DEVICE_KEY, newDeviceToken, pushRequest, pushUrl, scheduleData } from './webPush';

export type { ReminderControls } from './reminderState';

function requiresHomeScreen() {
  const appleMobile = /iPhone|iPad|iPod/.test(navigator.userAgent) ||
    navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1;
  const standalone = matchMedia('(display-mode: standalone)').matches ||
    (navigator as Navigator & {standalone?: boolean}).standalone;
  return appleMobile && !standalone;
}

function browserStatus(): Permission {
  if (requiresHomeScreen()) return 'webInstall';
  if (!('Notification' in window) || !('serviceWorker' in navigator) || (pushUrl && !('PushManager' in window))) return 'unsupported';
  switch (Notification.permission) {
    case 'granted': return 'allowed';
    case 'denied': return 'disabled';
    default: return 'ask';
  }
}

const webLimit = 'Reminders run while the web app is open. For alerts when closed, export saved reminders to your device calendar; no push service is required.';

async function exportEvent(event: CalendarEvent) {
  const file = new File([reminderCalendarFile(event)], 'home-project-reminder.ics', {type: 'text/calendar'});
  if (navigator.canShare?.({files: [file]})) {
    try {
      await navigator.share({files: [file]});
      return 'Calendar file shared. Import it into Calendar and verify the alert time.';
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return 'Export canceled.';
    }
  }
  const url = URL.createObjectURL(file);
  const link = document.createElement('a');
  link.href = url; link.download = file.name;
  document.body.append(link); link.click(); link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
  return 'Calendar file downloaded. Open or share it to a calendar app (on iPhone, Mail can import it). Verify the alert time.';
}

export function useReminders(events: CalendarEvent[], _rooms: Room[], ready: boolean, open: (id: string, day: string) => void): ReminderControls {
  const [status, setStatus] = useState<Permission>('checking');
  const [problem, setProblem] = useState<string | null>(null);
  const [scheduled, setScheduled] = useState(0);
  const [connected, setConnected] = useState(false);
  const [enabling, setEnabling] = useState(false);
  const registration = useRef<ServiceWorkerRegistration | null>(null);
  const key = useRef<Uint8Array<ArrayBuffer> | null>(null);
  const subscription = useRef<PushSubscription | null>(null);
  const eventsRef = useRef(events);
  const openRef = useRef(open);
  const requests = useRef(Promise.resolve());
  const signature = useRef('');
  const disconnecting = useRef(false);
  eventsRef.current = events;
  openRef.current = open;

  const sync = useCallback((force = false) => {
    requests.current = requests.current.then(async () => {
      if (!pushUrl || !subscription.current || disconnecting.current) return;
      try {
        const token = localStorage.getItem(DEVICE_KEY);
        if (!token || browserStatus() !== 'allowed') return;
        const data = scheduleData(eventsRef.current, subscription.current);
        const current = JSON.stringify(data);
        if (current === signature.current && !force) return;
        const {scheduled: count} = await pushRequest<{scheduled: number}>('reminders', 'PUT', token, data);
        signature.current = current;
        setScheduled(count);
        setConnected(true);
        setProblem(null);
      } catch {
        setProblem('Scheduled reminders couldn’t sync. Check the connection and try again.');
      }
    });
    return requests.current;
  }, []);

  const refresh = useCallback(async (force = false) => {
    const current = browserStatus();
    setStatus(current);
    if (current === 'webInstall' || current === 'unsupported') return;
    try {
      const worker = registration.current ?? await navigator.serviceWorker.register(new URL('./reminders-sw.js', document.baseURI))
        .then(() => navigator.serviceWorker.ready);
      if (!worker) throw new Error('The reminder service worker is unavailable.');
      registration.current = worker;
      if (!pushUrl) {
        setProblem(null);
        return;
      }
      if (!key.current) {
        const {publicKey} = await pushRequest<{publicKey: string}>('key');
        key.current = applicationKey(publicKey);
      }
      subscription.current = await worker.pushManager.getSubscription();
      const hasToken = !!localStorage.getItem(DEVICE_KEY);
      setConnected(hasToken);
      if (current === 'allowed' && (!subscription.current || !hasToken)) setStatus('ask');
      if (!hasToken) setProblem(null);
      await sync(force);
    } catch {
      setStatus('error');
      setProblem('The reminder service couldn’t start. Check the connection and try again.');
    }
  }, [sync]);

  useEffect(() => { if (ready) void sync(); }, [ready, events, sync]);

  useEffect(() => {
    if (!ready || pushUrl || status !== 'allowed') return;
    const storageKey = 'home-improvement-hub/foreground-reminders';
    const delivered = new Map<string, number>();
    let busy = false, active = true;
    const check = async () => {
      if (busy || !active || document.visibilityState !== 'visible' || browserStatus() !== 'allowed' || !registration.current) return;
      busy = true;
      try {
        const now = new Date();
        try {
          const saved = JSON.parse(localStorage.getItem(storageKey) || '[]') as [string, number][];
          for (const [key, time] of saved) if (now.getTime() - time < 86_400_000) delivered.set(key, time);
        } catch {}
        for (const [key, time] of delivered) if (now.getTime() - time >= 86_400_000) delivered.delete(key);
        for (const {event, day, key} of dueWebReminders(eventsRef.current, now)) {
          if (!active || delivered.has(key)) continue;
          await registration.current.showNotification('Home Improvement Hub', {
            body: event.title, tag: 'hub-local-' + key,
            icon: new URL('./icons/hub-192.png', document.baseURI).href,
            data: {id: event.id, day},
          });
          delivered.set(key, now.getTime());
          try { localStorage.setItem(storageKey, JSON.stringify([...delivered])); } catch {}
        }
      } catch {
        if (active) setProblem('A local reminder could not be displayed. Check notification access.');
      } finally { busy = false; }
    };
    void check();
    const timer = window.setInterval(() => { void check(); }, 10_000);
    const resume = () => { void check(); };
    document.addEventListener('visibilitychange', resume);
    window.addEventListener('focus', resume);
    return () => {
      active = false; window.clearInterval(timer);
      document.removeEventListener('visibilitychange', resume);
      window.removeEventListener('focus', resume);
    };
  }, [ready, status]);

  useEffect(() => {
    if (!ready) return;
    void refresh();
    const onFocus = () => { void refresh(); };
    const onOnline = () => { void refresh(true); };
    const openReminder = (id: unknown, day: unknown) => {
      if (typeof id === 'string' && typeof day === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(day)) openRef.current(id, day);
    };
    const onMessage = (event: MessageEvent) => {
      if (event.data?.type === 'open-reminder') openReminder(event.data.id, event.data.day);
    };
    const url = new URL(location.href);
    if (url.searchParams.has('reminder')) {
      openReminder(url.searchParams.get('reminder'), url.searchParams.get('day'));
      url.searchParams.delete('reminder');
      url.searchParams.delete('day');
      history.replaceState(null, '', url);
    }
    window.addEventListener('focus', onFocus);
    window.addEventListener('online', onOnline);
    navigator.serviceWorker?.addEventListener('message', onMessage);
    return () => {
      window.removeEventListener('focus', onFocus);
      window.removeEventListener('online', onOnline);
      navigator.serviceWorker?.removeEventListener('message', onMessage);
    };
  }, [ready, refresh]);

  const enable = async () => {
    if (enabling || (browserStatus() !== 'ask' && browserStatus() !== 'allowed')) return;
    setEnabling(true);
    try {
      if (pushUrl) {
        if (!registration.current || !key.current) throw new Error('The reminder service is still connecting. Try again in a moment.');
        // Start subscribing inside the tap handler. WebKit requires a direct gesture.
        subscription.current ??= await registration.current.pushManager.subscribe({
          userVisibleOnly: true, applicationServerKey: key.current,
        });
        if (!localStorage.getItem(DEVICE_KEY)) localStorage.setItem(DEVICE_KEY, newDeviceToken());
      } else {
        await Notification.requestPermission();
      }
      await refresh(true);
    } catch (error) {
      const permission = browserStatus();
      setStatus(pushUrl && permission === 'allowed' && !subscription.current ? 'ask' : permission);
      setProblem(error instanceof Error && error.name !== 'NotAllowedError'
        ? error.message : 'Allow notifications in iPhone Settings to receive reminders.');
    } finally {
      setEnabling(false);
    }
  };

  const disconnect = async () => {
    disconnecting.current = true;
    try {
      await requests.current;
      const token = localStorage.getItem(DEVICE_KEY);
      if (token) await pushRequest('reminders', 'DELETE', token);
      await subscription.current?.unsubscribe();
      localStorage.removeItem(DEVICE_KEY);
      subscription.current = null;
      signature.current = '';
      setConnected(false);
      setStatus('ask');
      setScheduled(0);
      setProblem(null);
    } catch {
      setProblem('Couldn’t turn off web reminders. Check the connection and try again.');
    } finally {
      disconnecting.current = false;
    }
  };

  const test = async () => {
    if (browserStatus() !== 'allowed') throw new Error('Allow notifications before sending a test.');
    if (pushUrl) {
      const token = localStorage.getItem(DEVICE_KEY);
      if (!token) throw new Error('Enable web reminders before sending a test.');
      await sync(true);
      await pushRequest('test', 'POST', token);
      return 'Test scheduled in 15 seconds. Lock your screen to check it.';
    }
    const worker = registration.current ?? await navigator.serviceWorker.ready;
    await worker.showNotification('Home Improvement Hub', {
      body: 'Your test alert arrived.',
      tag: 'hub-test-reminder',
      icon: new URL('./icons/hub-192.png', document.baseURI).href,
    });
    return 'Test alert sent.';
  };

  const detail = (status === 'allowed' || status === 'ask') && !pushUrl
    ? (status === 'allowed' ? webLimit : `${reminderHint.ask} ${webLimit}`)
    : status === 'allowed'
      ? `${scheduled} scheduled ${scheduled === 1 ? 'reminder' : 'reminders'}. Reminder times are synced for delivery when the app is closed.`
      : status === 'ask' && pushUrl
        ? 'Allow notifications to receive reminders with the app closed. Only reminder times and the device subscription are synced.'
        : reminderHint[status];

  return {
    status, exact: false, problem, detail, enable, enabling, retry: () => refresh(true), enableExact: async () => {},
    disconnect: pushUrl && connected ? disconnect : undefined,
    test: status === 'allowed' && (!pushUrl || connected) ? test : undefined,
    testLabel: pushUrl ? 'Send test reminder' : 'Send test alert',
    exportEvent: pushUrl ? undefined : exportEvent,
  };
}
