import type { CalendarEvent } from '../model';

export const pushUrl = process.env.EXPO_PUBLIC_PUSH_URL?.replace(/\/+$/, '');
export const DEVICE_KEY = 'home-improvement-hub/push-device';

export function newDeviceToken() {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  return btoa(String.fromCharCode(...bytes)).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
}

export function applicationKey(value: string) {
  return Uint8Array.from(atob(value.replaceAll('-', '+').replaceAll('_', '/')), char => char.charCodeAt(0));
}

export async function pushRequest<T>(path: string, method = 'GET', token?: string, body?: unknown): Promise<T> {
  const headers: Record<string, string> = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body) headers['Content-Type'] = 'application/json';
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12_000);
  try {
    const response = await fetch(`${pushUrl}/v1/${path}`, {
      method, headers, body: body ? JSON.stringify(body) : undefined, signal: controller.signal,
    });
    const result = await response.json() as T & {error?: string};
    if (!response.ok) throw new Error(result.error ?? 'The reminder service couldn’t be reached.');
    return result;
  } finally {
    clearTimeout(timeout);
  }
}

export function scheduleData(events: CalendarEvent[], subscription: PushSubscription) {
  return {
    subscription: subscription.toJSON(),
    timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    reminders: events.flatMap(({id, date, time, repeat, remind}) => remind && time ? [{id, date, time, repeat}] : []),
  };
}
