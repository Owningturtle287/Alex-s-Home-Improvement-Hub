import { Temporal } from '@js-temporal/polyfill';

const repeats = new Set(['never', 'daily', 'weekly', 'monthly', 'yearly']);
const isId = value => typeof value === 'string' && /^[A-Za-z0-9_-]{1,80}$/.test(value);

export function parseSchedule(input) {
  if (!input || typeof input.timeZone !== 'string' || !Array.isArray(input.reminders) || input.reminders.length > 250) {
    throw new Error('Invalid reminder schedule');
  }
  const timeZone = new Intl.DateTimeFormat('en', {timeZone: input.timeZone}).resolvedOptions().timeZone;
  const ids = new Set();
  const reminders = input.reminders.map(reminder => {
    if (!isId(reminder?.id) || ids.has(reminder.id) || !repeats.has(reminder.repeat) ||
      !/^\d{4}-\d{2}-\d{2}$/.test(reminder.date) || !/^\d{2}:\d{2}$/.test(reminder.time)) {
      throw new Error('Invalid reminder');
    }
    Temporal.PlainDate.from(reminder.date);
    Temporal.PlainTime.from(reminder.time);
    ids.add(reminder.id);
    const {id, date, time, repeat} = reminder;
    return {id, date, time, repeat};
  });
  return {timeZone, reminders};
}

function* calendarDays(start, cursor, repeat) {
  switch (repeat) {
    case 'daily':
      yield cursor;
      yield cursor.add({days: 1});
      return;
    case 'weekly': {
      const day = cursor.add({days: (start.dayOfWeek + 7 - cursor.dayOfWeek) % 7});
      yield day;
      yield day.add({days: 7});
      return;
    }
    case 'monthly': {
      let month = cursor.toPlainYearMonth();
      for (let index = 0; index < 3; index++, month = month.add({months: 1})) {
        if (month.daysInMonth >= start.day) yield month.toPlainDate({day: start.day});
      }
      return;
    }
    case 'yearly': {
      for (let year = cursor.year; year <= cursor.year + 8; year++) {
        const month = Temporal.PlainYearMonth.from({year, month: start.month});
        if (month.daysInMonth >= start.day) yield month.toPlainDate({day: start.day});
      }
      return;
    }
    default:
      yield start;
  }
}

export function nextOccurrence(reminder, timeZone, after) {
  const start = Temporal.PlainDate.from(reminder.date);
  const today = Temporal.Instant.fromEpochMilliseconds(after).toZonedDateTimeISO(timeZone).toPlainDate();
  const cursor = Temporal.PlainDate.compare(start, today) > 0 ? start : today;
  const plainTime = Temporal.PlainTime.from(reminder.time);

  for (const day of calendarDays(start, cursor, reminder.repeat)) {
    if (Temporal.PlainDate.compare(day, cursor) < 0) continue;
    const at = day.toZonedDateTime({timeZone, plainTime}).epochMilliseconds;
    if (at > after) return {at, day: day.toString()};
  }
  return null;
}

export function refreshSchedule(reminders, timeZone, current, now) {
  const previous = new Map(current?.timeZone === timeZone ? current.reminders.map(item => [item.id, item]) : []);
  return reminders.map(item => {
    const saved = previous.get(item.id);
    if (saved?.date === item.date && saved.time === item.time && saved.repeat === item.repeat) return saved;
    return {...item, next: nextOccurrence(item, timeZone, now)};
  });
}
