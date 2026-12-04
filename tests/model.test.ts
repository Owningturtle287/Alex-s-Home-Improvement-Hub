import assert from 'node:assert/strict';
import { test } from 'node:test';
import { completionNotes, toggleEntryCompletion, dueWebReminders, dashboardCosts, updateDashboardCost, normalizeProfile, isProfile, dateKey, EMPTY, occursOn, parseBackup, parseCents, progress, removeRoom, serializeBackup, totals, upcomingDates, type CalendarEvent, type Entry, type Profile } from '../src/model.ts';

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

test('entry costs roll into dashboard once and edits work in both directions', () => {
  const task: Entry = {...entry('task', false), costCents: 1200, costPaid: false};
  const profile: Profile = {...EMPTY, rooms: [{id: 'r', name: 'Kitchen', type: 'Kitchen', entries: [task]}]};
  const [linked] = dashboardCosts(profile.rooms, profile.costs);
  assert.ok(linked);
  assert.equal(totals(dashboardCosts(profile.rooms, profile.costs)).planned, 1200);
  const edited = updateDashboardCost(profile, {...linked, cents: 1500, paid: true});
  assert.equal(edited.rooms[0]?.entries[0]?.costCents, 1500);
  assert.equal(totals(dashboardCosts(edited.rooms, edited.costs)).paid, 1500);
  assert.equal(edited.costs.length, 0);
  const removed = updateDashboardCost(edited, linked, true);
  assert.equal(dashboardCosts(removed.rooms, removed.costs).length, 0);
  assert.equal(removed.rooms[0]?.entries.length, 1);
  const roomDeleted = removeRoom(edited, 'r');
  assert.equal(roomDeleted.costs[0]?.roomId, null);
  assert.equal(roomDeleted.costs[0]?.cents, 1500);
});

test('legacy custom entries survive as tasks and attachments round trip through backup', () => {
  const photo = {id: 'photo', name: 'paint.png', mime: 'image/png', size: 3, base64: 'YWJj'};
  const old: Profile = {...EMPTY, rooms: [{id: 'r', name: 'Room', type: 'Kitchen', entries: [
    {...entry('custom', true), title: 'Old custom item', attachments: [photo], coverId: photo.id, costCents: 400},
  ]}]};
  assert.ok(isProfile(old));
  const restored = parseBackup(serializeBackup(old));
  assert.deepEqual(restored, normalizeProfile(old));
  assert.equal(restored.rooms[0]?.entries[0]?.kind, 'task');
  assert.deepEqual(restored.rooms[0]?.entries[0]?.attachments, [photo]);
  const bad = {...old, rooms: [{...old.rooms[0]!, entries: [{...old.rooms[0]!.entries[0]!, coverId: 'missing'}]}]};
  assert.equal(isProfile(bad), false);
});

test('completed items appear as dated calendar notes without generating reminder events', () => {
  const day = new Date(2026, 11, 4, 23, 55);
  const task = toggleEntryCompletion({...entry('task', false), title: 'Paint walls'}, day);
  const purchase = toggleEntryCompletion({...entry('purchase', false), title: 'Buy paint'}, day);
  const profile: Profile = {...EMPTY, rooms: [{id: 'r', name: 'Kitchen', type: 'Kitchen', entries: [task, purchase]}]};
  const notes = completionNotes(profile.rooms);
  assert.equal(notes.length, 2);
  assert.deepEqual(notes.map(note => [note.title, note.date, note.kind]), [
    ['Paint walls', '2026-12-04', 'task'], ['Buy paint', '2026-12-04', 'purchase'],
  ]);
  assert.equal(profile.events.length, 0);
  assert.deepEqual(parseBackup(serializeBackup(profile)), profile);
  assert.equal(completionNotes([{...profile.rooms[0]!, entries: [{...task, title: 'Paint trim'}, purchase]}])[0]?.title, 'Paint trim');
  assert.equal(completionNotes([{...profile.rooms[0]!, entries: [toggleEntryCompletion(task), purchase]}]).length, 1);
  assert.equal(completionNotes([{...profile.rooms[0]!, entries: [purchase]}]).length, 1);
  assert.equal(completionNotes(removeRoom(profile, 'r').rooms).length, 0);
  const rechecked = toggleEntryCompletion(toggleEntryCompletion(task), new Date(2026, 11, 5));
  assert.equal(rechecked.completedOn, '2026-12-05');
  assert.equal(completionNotes([{...profile.rooms[0]!, entries: [entry('task', true)]}]).length, 0);
  assert.equal(isProfile({...profile, rooms: [{...profile.rooms[0]!, entries: [{...task, done: false}]}]}), false);
});
