export const VERSION = '0.6.1';
export const DATA_KEY = 'home-improvement-hub/profile';
export const BACKUP_FORMAT = 'home-improvement-hub';
export const KINDS = ['task', 'purchase', 'custom'] as const;
export const REPEATS = ['never', 'daily', 'weekly', 'monthly', 'yearly'] as const;
export const ART = ['paint', 'tools', 'plumbing', 'lighting', 'flooring', 'storage', 'garden', 'shopping', 'custom'] as const;

export type Kind = typeof KINDS[number];
export type Repeat = typeof REPEATS[number];
export type TaskArt = typeof ART[number];

export const MAX_ATTACHMENT_BYTES = 10 * 1024 * 1024;
export const MAX_PROFILE_ATTACHMENT_BYTES = 50 * 1024 * 1024;
export interface Attachment {
  id: string;
  name: string;
  mime: string;
  base64: string;
  size: number;
}
export const isCoverImage = (file: Attachment) => ['image/jpeg', 'image/png', 'image/webp', 'image/gif'].includes(file.mime);
export const attachmentUri = (file: Attachment) => 'data:' + file.mime + ';base64,' + file.base64;
export function base64Size(value: string) {
  return Math.floor(value.length * 3 / 4) - (value.endsWith('==') ? 2 : value.endsWith('=') ? 1 : 0);
}
export function attachmentBytes(entries: Entry[]) {
  return entries.reduce((sum, entry) => sum + (entry.attachments ?? []).reduce((n, file) => n + file.size, 0), 0);
}
export function normalizeProfile(profile: Profile): Profile {
  return {...profile, rooms: profile.rooms.map(room => ({...room, entries: room.entries.map(entry =>
    entry.kind === 'custom' ? {...entry, kind: 'task'} : entry)}))};
}

export interface Entry {
  id: string;
  title: string;
  detail: string;
  kind: Kind;
  art: TaskArt;
  done: boolean;
  completedOn?: string;
  costCents?: number;
  costPaid?: boolean;
  attachments?: Attachment[];
  coverId?: string;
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

export type DashboardCost = Cost & {entryId?: string; entryKind?: Kind};
export function entryCosts(rooms: Room[]): DashboardCost[] {
  return rooms.flatMap(room => room.entries.flatMap(entry => entry.costCents ? [{
    id: 'entry-cost:' + JSON.stringify([room.id, entry.id]), title: entry.title, roomId: room.id,
    cents: entry.costCents, paid: !!entry.costPaid, entryId: entry.id, entryKind: entry.kind,
  }] : []));
}
export function dashboardCosts(rooms: Room[], costs: Cost[]): DashboardCost[] {
  return [...costs, ...entryCosts(rooms)];
}
export function updateDashboardCost(profile: Profile, cost: DashboardCost, deleting = false): Profile {
  if (cost.entryId === undefined) return {...profile, costs: deleting ? remove(profile.costs, cost.id) : upsert(profile.costs, {
    id: cost.id, title: cost.title, roomId: cost.roomId, cents: cost.cents, paid: cost.paid,
  })};
  return {...profile, rooms: profile.rooms.map(room => room.id !== cost.roomId ? room : {
    ...room, entries: room.entries.map(entry => entry.id !== cost.entryId ? entry : {
      ...entry, costCents: deleting ? undefined : cost.cents, costPaid: deleting ? undefined : cost.paid,
    }),
  })};
}

// The completion date belongs to the checklist entry. Calendar notes are a
// derived view, never independent events that can become orphaned or send alerts.
export function toggleEntryCompletion(entry: Entry, now = new Date()): Entry {
  return entry.done
    ? {...entry, done: false, completedOn: undefined}
    : {...entry, done: true, completedOn: dateKey(now)};
}
export type CompletionNote = {
  id: string; entryId: string; title: string; roomId: string; roomName: string;
  date: string; kind: 'task' | 'purchase';
};
export function completionNotes(rooms: Room[]): CompletionNote[] {
  return rooms.flatMap(room => room.entries.flatMap((entry): CompletionNote[] =>
    entry.done && entry.completedOn && (entry.kind === 'task' || entry.kind === 'purchase') ? [{
      id: JSON.stringify([room.id, entry.id]), entryId: entry.id, title: entry.title,
      roomId: room.id, roomName: room.name, date: entry.completedOn, kind: entry.kind,
    }] : []));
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
    costs: [...profile.costs.map(cost => cost.roomId === roomId ? {...cost, roomId: null} : cost),
      ...entryCosts(profile.rooms.filter(room => room.id === roomId)).map(cost => ({id: id(), title: cost.title, cents: cost.cents, paid: cost.paid, roomId: null}))],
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

function validAttachment(file: Record<string, unknown>) {
  return nonempty(file.name) && nonempty(file.mime) && /^[a-z0-9.+-]+\/[a-z0-9.+-]+$/i.test(file.mime) &&
    typeof file.size === 'number' && Number.isSafeInteger(file.size) && file.size >= 0 && file.size <= MAX_ATTACHMENT_BYTES &&
    string(file.base64) && file.base64.length % 4 === 0 && base64Size(file.base64) === file.size &&
    !/[^A-Za-z0-9+/=]/.test(file.base64) && !/=[^=]/.test(file.base64) && !/===/.test(file.base64);
}
function validEntryExtras(entry: Record<string, unknown>) {
  if (entry.completedOn !== undefined && (!dateValid(entry.completedOn) || entry.done !== true)) return false;
  if (entry.costCents !== undefined && (typeof entry.costCents !== 'number' || !Number.isSafeInteger(entry.costCents) || entry.costCents <= 0)) return false;
  if (entry.costPaid !== undefined && !bool(entry.costPaid)) return false;
  if (entry.attachments !== undefined && !records(entry.attachments, validAttachment)) return false;
  return entry.coverId === undefined || string(entry.coverId) && Array.isArray(entry.attachments) &&
    (entry.attachments as Attachment[]).some(file => file.id === entry.coverId && isCoverImage(file));
}

export function isProfile(value: unknown): value is Profile {
  if (!record(value) || value.schema !== 1 || !oneOf(value.theme, ['light', 'dark'])) return false;
  if (!records(value.rooms, room => nonempty(room.name) && nonempty(room.type) &&
    records(room.entries, entry => nonempty(entry.title) && string(entry.detail) &&
      oneOf(entry.kind, KINDS) && oneOf(entry.art, ART) && bool(entry.done) && validEntryExtras(entry)))) return false;
  if (attachmentBytes((value.rooms as Room[]).flatMap(room => room.entries)) > MAX_PROFILE_ATTACHMENT_BYTES) return false;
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
  if (record(backup) && backup.format === BACKUP_FORMAT && isProfile(backup.profile)) return normalizeProfile(backup.profile);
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

