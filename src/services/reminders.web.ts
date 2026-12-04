import type { CalendarEvent, Room } from '../model';
import type { ReminderControls } from './reminders';

export type { ReminderControls } from './reminders';

export function useReminders(_events: CalendarEvent[], _rooms: Room[], _ready: boolean, _open: (id: string, day: string) => void): ReminderControls {
  const noop = async () => {};
  return {status: 'web', exact: false, problem: null, enable: noop, retry: noop, enableExact: noop};
}
