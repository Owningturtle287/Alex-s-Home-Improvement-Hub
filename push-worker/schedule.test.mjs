import assert from 'node:assert/strict';
import { test } from 'node:test';
import { nextOccurrence, parseSchedule, refreshSchedule } from './schedule.mjs';

const zone = 'America/Chicago';
const reminder = {id: 'abc', date: '2026-12-31', time: '09:00', repeat: 'monthly'};

test('recurring reminders honor their start date and skip short months', () => {
  const after = Date.parse('2027-02-01T00:00:00Z');
  assert.deepEqual(nextOccurrence(reminder, zone, after), {
    at: Date.parse('2027-03-31T14:00:00Z'), day: '2027-03-31',
  });
  assert.equal(nextOccurrence({...reminder, repeat: 'never'}, zone, after), null);
});

test('the chosen wall time survives daylight saving and repeated fall hours deliver once', () => {
  const daily = {...reminder, date: '2026-03-07', time: '09:00', repeat: 'daily'};
  assert.equal(nextOccurrence(daily, zone, Date.parse('2026-03-07T16:00:00Z')).at, Date.parse('2026-03-08T14:00:00Z'));
  const overlap = {...daily, time: '01:30'};
  const delivered = Date.parse('2026-11-01T06:30:00Z');
  assert.equal(nextOccurrence(overlap, zone, delivered).day, '2026-11-02');
});

test('a schedule refresh preserves a due occurrence and moves edited dates', () => {
  const original = refreshSchedule([reminder], zone, null, Date.parse('2026-12-01T00:00:00Z'));
  const now = Date.parse('2026-12-31T15:00:30Z');
  const saved = {timeZone: zone, reminders: original};
  assert.deepEqual(refreshSchedule([reminder], zone, saved, now), original);
  assert.equal(refreshSchedule([{...reminder, time: '11:00'}], zone, saved, now)[0].next.at, Date.parse('2026-12-31T17:00:00Z'));
});

test('the worker only retains the scheduling fields and rejects duplicate IDs', () => {
  const input = {...reminder, title: 'Private project', room: 'Kitchen'};
  assert.deepEqual(parseSchedule({timeZone: zone, reminders: [input]}), {timeZone: zone, reminders: [reminder]});
  assert.throws(() => parseSchedule({timeZone: 'invalid', reminders: [input]}));
  assert.throws(() => parseSchedule({timeZone: zone, reminders: [input, input]}));
});
