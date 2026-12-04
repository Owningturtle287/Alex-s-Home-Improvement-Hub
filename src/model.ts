export const VERSION = '0.0.1';
export const DATA_KEY = 'home-improvement-hub/profile';
export const BACKUP_FORMAT = 'home-improvement-hub';
export const KINDS = ['task', 'purchase', 'custom'] as const;
export const REPEATS = ['never', 'daily', 'weekly', 'monthly', 'yearly'] as const;
export const ART = ['paint', 'tools', 'plumbing', 'lighting', 'flooring', 'storage', 'garden', 'shopping', 'custom'] as const;

export type Kind = typeof KINDS[number];
export type Repeat = typeof REPEATS[number];
export type TaskArt = typeof ART[number];

export interface Entry {
  id: string;
  title: string;
  detail: string;
  kind: Kind;
  art: TaskArt;
  done: boolean;
}

export interface Room {
  id: string;
  name: string;
  type: string;
  entries: Entry[];
}

export interface Cost {
  id: string;
  title: string;
  roomId: string | null;
  cents: number;
  paid: boolean;
}

export interface CalendarEvent {
  id: string;
  title: string;
  roomId: string | null;
  date: string;
  time: string | null;
  remind: boolean;
  repeat: Repeat;
}

export interface Note {
  id: string;
  title: string;
  body: string;
  updated: string;
}

export interface Profile {
  schema: 1;
  theme: 'light' | 'dark';
  rooms: Room[];
  costs: Cost[];
  events: CalendarEvent[];
  notes: Note[];
}

export const EMPTY: Profile = {
  schema: 1,
  theme: 'light',
  rooms: [],
  costs: [],
  events: [],
  notes: [],
};

export function id() {
  return Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 12);
}

export function progress(entries: Entry[]) {
  const eligible = entries.filter(entry => entry.kind !== 'custom');
  const done = eligible.filter(entry => entry.done).length;
  const total = eligible.length;
  return { done, total, percent: total ? Math.floor(100 * done / total) : 0 };
}

export function upsert<T extends { id: string }>(items: T[], item: T) {
  return items.some(current => current.id === item.id)
    ? items.map(current => current.id === item.id ? item : current)
    : [...items, item];
}

export function remove<T extends { id: string }>(items: T[], itemId: string) {
  return items.filter(item => item.id !== itemId);
}

export function removeRoom(profile: Profile, roomId: string): Profile {
  return {
    ...profile,
    rooms: remove(profile.rooms, roomId),
    events: profile.events.map(event => event.roomId === roomId ? {...event, roomId: null} : event),
    costs: profile.costs.map(cost => cost.roomId === roomId ? {...cost, roomId: null} : cost),
  };
}

const USD = new Intl.NumberFormat('en-US', {style: 'currency', currency: 'USD'});
export const money = (cents: number) => USD.format(cents / 100);

export function parseCents(amount: string) {
  const clean = amount.trim().replace(',', '.');
  if (!/^(?:[0-9]{1,9}(?:\.[0-9]{0,2})?|\.[0-9]{1,2})$/.test(clean)) return null;
  const [dollars = '', fraction = ''] = clean.split('.');
  const cents = Number(dollars) * 100 + Number(fraction.padEnd(2, '0'));
  return cents > 0 ? cents : null;
}

export function totals(costs: Cost[]) {
  return costs.reduce((result, cost) => ({
    paid: result.paid + (cost.paid ? cost.cents : 0),
    planned: result.planned + (cost.paid ? 0 : cost.cents),
    total: result.total + cost.cents,
  }), { paid: 0, planned: 0, total: 0 });
}

const pad = (number: number) => String(number).padStart(2, '0');

export function dateKey(date = new Date()) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function dateFromKey(key: string) {
  const [year = 0, month = 1, day = 1] = key.split('-').map(Number);
  const date = new Date(0);
  date.setFullYear(year, month - 1, day);
  date.setHours(0, 0, 0, 0);
  return date;
}

export function eventTime(date: string, time: string) {
  const value = dateFromKey(date);
  const [hours = 0, minutes = 0] = time.split(':').map(Number);
  value.setHours(hours, minutes);
  return value;
}

export function formatDate(date: string, options: Intl.DateTimeFormatOptions = {month: 'short', day: 'numeric', year: 'numeric'}) {
  return dateFromKey(date).toLocaleDateString('en-US', options);
}

export function formatTime(time: string) {
  return eventTime('2026-01-15', time).toLocaleTimeString('en-US', {hour: 'numeric', minute: '2-digit'});
}

export function occursOn(event: CalendarEvent, day: string) {
  if (day < event.date) return false;
  if (day === event.date) return true;
  switch (event.repeat) {
    case 'daily': return true;
    case 'weekly': return dateFromKey(day).getDay() === dateFromKey(event.date).getDay();
    case 'monthly': return day.slice(-2) === event.date.slice(-2);
    case 'yearly': return day.slice(5) === event.date.slice(5);
    default: return false;
  }
}

export function upcomingDates(event: CalendarEvent, after: Date, count: number) {
  if (!event.time) return [];
  const dates: Date[] = [];
  const first = eventTime(event.date, event.time);
  if (event.repeat === 'never') return first > after ? [first] : [];

  const afterKey = dateKey(after);
  const day = dateFromKey(afterKey > event.date ? afterKey : event.date);
  // Gregorian leap days can have an eight-year gap around non-leap centuries.
  const last = new Date(day);
  last.setFullYear(last.getFullYear() + (event.repeat === 'yearly' ? count * 8 + 1 : count + 1));
  while (day < last && dates.length < count) {
    const key = dateKey(day);
    if (occursOn(event, key)) {
      const occurrence = eventTime(key, event.time);
      if (occurrence > after) dates.push(occurrence);
    }
    day.setDate(day.getDate() + 1);
  }
  return dates;
}

const record = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);
const string = (value: unknown): value is string => typeof value === 'string';
const nonempty = (value: unknown): value is string => string(value) && !!value.trim();
const bool = (value: unknown): value is boolean => typeof value === 'boolean';
const oneOf = <T extends string>(value: unknown, values: readonly T[]): value is T =>
  string(value) && values.some(candidate => candidate === value);
const dateValid = (value: unknown): value is string =>
  string(value) && /^\d{4}-\d{2}-\d{2}$/.test(value) && dateKey(dateFromKey(value)) === value;
const timeValid = (value: unknown) => string(value) && /^([01]\d|2[0-3]):[0-5]\d$/.test(value);

function records(value: unknown, valid: (value: Record<string, unknown>) => boolean) {
  if (!Array.isArray(value)) return false;
  const seen = new Set<string>();
  return value.every(item => {
    if (!record(item) || !nonempty(item.id) || seen.has(item.id) || !valid(item)) return false;
    seen.add(item.id);
    return true;
  });
}

export function isProfile(value: unknown): value is Profile {
  if (!record(value) || value.schema !== 1 || !oneOf(value.theme, ['light', 'dark'])) return false;
  if (!records(value.rooms, room => nonempty(room.name) && nonempty(room.type) &&
    records(room.entries, entry => nonempty(entry.title) && string(entry.detail) &&
      oneOf(entry.kind, KINDS) && oneOf(entry.art, ART) && bool(entry.done)))) return false;
  const roomIds = new Set((value.rooms as Room[]).map(room => room.id));
  const roomLink = (roomId: unknown) => roomId === null || string(roomId) && roomIds.has(roomId);
  return records(value.costs, cost => nonempty(cost.title) && roomLink(cost.roomId) &&
    typeof cost.cents === 'number' && Number.isSafeInteger(cost.cents) && cost.cents > 0 && bool(cost.paid)) &&
    records(value.events, event => nonempty(event.title) && roomLink(event.roomId) && dateValid(event.date) &&
      (event.time === null || timeValid(event.time)) && bool(event.remind) && (!event.remind || timeValid(event.time)) &&
      oneOf(event.repeat, REPEATS)) &&
    records(value.notes, note => string(note.title) && string(note.body) && string(note.updated) &&
      Number.isFinite(Date.parse(note.updated)));
}

export function serializeBackup(profile: Profile) {
  return JSON.stringify({ format: BACKUP_FORMAT, version: VERSION, exportedAt: new Date().toISOString(), profile }, null, 2);
}

export function parseBackup(text: string): Profile {
  const backup: unknown = JSON.parse(text);
  if (record(backup) && backup.format === BACKUP_FORMAT && isProfile(backup.profile)) return backup.profile;
  throw new Error('Choose a valid Home Improvement Hub backup file.');
}

/** Recent due occurrences for the foreground-only web reminder fallback. */
export function dueWebReminders(events: CalendarEvent[], now: Date, grace = 90_000) {
  const previous = new Date(now.getTime() - grace);
  const days = [...new Set([dateKey(previous), dateKey(now)])];
  return events.flatMap(event => !event.remind || !event.time ? [] : days.flatMap(day => {
    if (!occursOn(event, day)) return [];
    const due = eventTime(day, event.time!);
    const age = now.getTime() - due.getTime();
    return age >= 0 && age <= grace ? [{event, day, key: JSON.stringify([event.id, day, event.time])}] : [];
  }));
}

/** Local calendar handoff, with an alarm at the selected wall-clock time. */
export function reminderCalendarFile(event: CalendarEvent, now = new Date()) {
  if (!event.remind || !event.time) throw new Error('Save a timed reminder first.');
  const escape = (value: string) => value.replace(/\\/g, '\\\\').replace(/\r\n|\r|\n/g, '\\n').replace(/;/g, '\\;').replace(/,/g, '\\,');
  const stamp = now.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
  const start = event.date.replace(/-/g, '') + 'T' + event.time.replace(':', '') + '00';
  const lines = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Home Improvement Hub//Calendar Reminders//EN',
    'CALSCALE:GREGORIAN', 'BEGIN:VEVENT', 'UID:' + encodeURIComponent(event.id) + '@home-improvement-hub',
    'DTSTAMP:' + stamp, 'DTSTART:' + start, 'DURATION:PT15M', 'SUMMARY:' + escape(event.title),
    ...(event.repeat === 'never' ? [] : ['RRULE:FREQ=' + event.repeat.toUpperCase()]),
    'BEGIN:VALARM', 'ACTION:DISPLAY', 'TRIGGER:PT0S', 'DESCRIPTION:' + escape(event.title),
    'END:VALARM', 'END:VEVENT', 'END:VCALENDAR',
  ];
  // RFC 5545 folds content lines at 75 UTF-8 octets.
  const encoder = new TextEncoder();
  return lines.map(line => {
    let result = '', count = 0;
    for (const char of line) {
      const size = encoder.encode(char).length;
      if (count + size > 75) { result += '\r\n '; count = 1; }
      result += char; count += size;
    }
    return result;
  }).join('\r\n') + '\r\n';
}
