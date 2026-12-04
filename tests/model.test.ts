import assert from 'node:assert/strict';
import { test } from 'node:test';
import { dueWebReminders, reminderCalendarFile, dateKey, EMPTY, occursOn, parseBackup, parseCents, progress, removeRoom, serializeBackup, totals, upcomingDates, type CalendarEvent, type Entry, type Profile } from '../src/model.ts';

const entry = (kind: Entry['kind'], done: boolean): Entry => ({
  id: kind, title: kind, detail: '', art: 'tools', kind, done,
});

test('room progress reaches 100 only when all tasks and purchases are checked', () => {
  assert.equal(progress([]).percent, 0);
  assert.equal(progress([entry('task', true), entry('purchase', false), entry('custom', true)]).percent, 50);
  assert.equal(progress([entry('task', true), entry('purchase', true), entry('custom', false)]).percent, 100);
  const almostDone = Array.from({length: 250}, () => entry('task', true));
  assert.equal(progress([...almostDone, entry('purchase', false)]).percent, 99);
});

test('money is stored and totaled in cents', () => {
  assert.equal(parseCents('19.99'), 1999);
  assert.equal(parseCents('0,10'), 10);
  assert.equal(parseCents('.01'), 1);
  for (const value of ['0', '-1', '1.999', '1e2', '1,000', 'abc']) assert.equal(parseCents(value), null);
  assert.deepEqual(totals([
    {id: 'a', title: 'Tiles', roomId: 'kitchen', cents: 1999, paid: true},
    {id: 'b', title: 'Grout', roomId: 'kitchen', cents: 10, paid: false},
  ]), {paid: 1999, planned: 10, total: 2009});
});

const event: CalendarEvent = {
  id: 'event', title: 'Clean filter', roomId: 'kitchen', date: '2026-12-31',
  time: '09:00', repeat: 'monthly', remind: true,
};

test('recurrences begin on the chosen date and skip nonexistent calendar days', () => {
  assert.equal(occursOn(event, '2026-10-31'), false);
  assert.equal(occursOn(event, '2027-01-31'), true);
  assert.equal(occursOn(event, '2027-02-28'), false);
  const dates = upcomingDates(event, new Date(2026, 10, 1), 4);
  assert.deepEqual(dates.map(date => dateKey(date)), ['2026-12-31', '2027-01-31', '2027-03-31', '2027-05-31']);
  assert.equal(dates.every(date => date.getHours() === 9), true);
  assert.equal(upcomingDates({...event, repeat: 'never'}, new Date(2027, 0, 1), 1).length, 0);
});

test('a backup round trips, and deleting a room preserves costs and dates under Whole home', () => {
  const profile: Profile = {
    ...EMPTY, rooms: [{id: 'kitchen', name: 'Kitchen', type: 'Kitchen', entries: [entry('task', true)]}],
    events: [event], costs: [{id: 'c', title: 'Filter', cents: 2345, paid: true, roomId: 'kitchen'}],
  };
  assert.deepEqual(parseBackup(serializeBackup(profile)), profile);
  assert.throws(() => parseBackup(serializeBackup({...profile, rooms: []})), /valid Home Improvement Hub/);
  const removed = removeRoom(profile, 'kitchen');
  assert.equal(removed.rooms.length, 0);
  assert.equal(removed.costs[0]?.roomId, null);
  assert.equal(removed.events[0]?.roomId, null);
  assert.deepEqual(parseBackup(serializeBackup(removed)), removed);
});

test('foreground reminders catch a recent occurrence, not a future or stale one', () => {
  const e = {...event, date: '2026-12-31', time: '23:59', repeat: 'daily' as const};
  const now = new Date(2027, 0, 1, 0, 0, 10);
  assert.equal(dueWebReminders([e], now)[0]?.day, '2026-12-31');
  assert.equal(dueWebReminders([e], new Date(2027, 0, 1, 0, 2)).length, 0);
  assert.equal(dueWebReminders([{...e, remind: false}], now).length, 0);
  assert.equal(dueWebReminders([e], new Date(2026, 11, 31, 23, 58)).length, 0);
});

test('calendar export preserves local time, repetition, alarm and escaped text', () => {
  const file = reminderCalendarFile({...event, title: 'Paint, trim; then clean\nup'}, new Date('2026-12-01T00:00:00Z'));
  assert.ok(file.includes('DTSTART:20261231T090000\r\n'));
  assert.ok(file.includes('RRULE:FREQ=MONTHLY\r\n'));
  assert.ok(file.includes('TRIGGER:PT0S\r\n'));
  assert.ok(file.includes('SUMMARY:Paint\\, trim\\; then clean\\nup\r\n'));
  assert.ok(!reminderCalendarFile({...event, repeat: 'never'}).includes('RRULE:'));
  const long = reminderCalendarFile({...event, title: 'é'.repeat(100)});
  assert.ok(long.split('\r\n').every(line => new TextEncoder().encode(line).length <= 75));
});
