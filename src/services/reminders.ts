import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, Linking, Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { dateKey, dateFromKey, upcomingDates, type CalendarEvent, type Room } from '../model';
import { reminderHint, type Permission, type ReminderControls } from './reminderState';

const CHANNEL = 'home-reminders';
const PREFIX = 'hub-reminder/';
const TEST_ID = 'hub-test-reminder';
const LIMIT = 60;
const FUTURE_OCCURRENCES = 16;
const TYPES = Notifications.SchedulableTriggerInputTypes;

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false,
  }),
});

async function notificationPermission(request = false) {
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(CHANNEL, {
      name: 'Home project reminders',
      importance: Notifications.AndroidImportance.HIGH,
      lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
    });
  }
  const current = await Notifications.getPermissionsAsync();
  const quiet = current.ios?.status === Notifications.IosAuthorizationStatus.PROVISIONAL;
  if (request && (!current.granted || quiet) && current.canAskAgain) {
    return Notifications.requestPermissionsAsync({ios: {allowAlert: true, allowSound: true}});
  }
  return current;
}

function permissionStatus(info: Notifications.NotificationPermissionsStatus): Permission {
  if (info.ios?.status === Notifications.IosAuthorizationStatus.DENIED) return 'disabled';
  if (info.ios?.status === Notifications.IosAuthorizationStatus.PROVISIONAL) return 'allowed';
  if (info.granted || info.ios?.status === Notifications.IosAuthorizationStatus.AUTHORIZED) return 'allowed';
  return info.canAskAgain ? 'ask' : 'disabled';
}

function repeatTrigger(event: CalendarEvent): Notifications.SchedulableNotificationTriggerInput | null {
  if (!event.time || event.repeat === 'never') return null;
  const [hour = 0, minute = 0] = event.time.split(':').map(Number);
  const date = dateFromKey(event.date);
  const base = {hour, minute, channelId: CHANNEL};
  switch (event.repeat) {
    case 'daily': return {...base, type: TYPES.DAILY};
    case 'weekly': return {...base, type: TYPES.WEEKLY, weekday: date.getDay() + 1};
    case 'monthly': return {...base, type: TYPES.MONTHLY, day: date.getDate()};
    case 'yearly': return {...base, type: TYPES.YEARLY, day: date.getDate(), month: date.getMonth()};
  }
}

type Plan = {
  identifier: string;
  at: number;
  trigger: Notifications.SchedulableNotificationTriggerInput;
  title: string;
  body: string;
  eventId: string;
};

async function planEvent(event: CalendarEvent, rooms: Room[], now: Date): Promise<Plan[]> {
  const dates = upcomingDates(event, now, FUTURE_OCCURRENCES);
  const first = dates[0];
  if (!first) return [];
  const base = {
    title: event.title,
    body: rooms.find(room => room.id === event.roomId)?.name ?? 'Home Improvement Hub',
    eventId: event.id,
  };
  const identifier = PREFIX + encodeURIComponent(event.id);
  const repeating = repeatTrigger(event);
  if (repeating) {
    let next: number | null = null;
    try {
      next = await Notifications.getNextTriggerDateAsync(repeating);
    } catch {
      // Fall back to dated requests when a native calendar trigger is unavailable.
    }
    if (next !== null && Math.abs(next - first.getTime()) < 60_000) {
      return [{...base, identifier, trigger: repeating, at: first.getTime()}];
    }
  }
  return dates.map(date => ({
    ...base,
    identifier: event.repeat === 'never' ? identifier : identifier + '/' + dateKey(date),
    at: date.getTime(),
    trigger: {type: TYPES.DATE, date, channelId: CHANNEL},
  }));
}

async function reconcile(events: CalendarEvent[], rooms: Room[], allowed: boolean) {
  const pending = (await Notifications.getAllScheduledNotificationsAsync())
    .filter(item => item.identifier.startsWith(PREFIX));
  const planned = allowed ? (await Promise.all(events.filter(event => event.remind)
    .map(event => planEvent(event, rooms, new Date())))).flat() : [];
  planned.sort((a, b) => a.at - b.at || a.identifier.localeCompare(b.identifier));
  const scheduled = planned.slice(0, LIMIT);
  const signature = (plan: Plan) => JSON.stringify({title: plan.title, body: plan.body, trigger: plan.trigger});
  const wanted = new Map(scheduled.map(plan => [plan.identifier, signature(plan)]));
  const existing = new Set<string>();

  for (const item of pending) {
    if (wanted.has(item.identifier) && wanted.get(item.identifier) === item.content.data?.signature) {
      existing.add(item.identifier);
    } else {
      await Notifications.cancelScheduledNotificationAsync(item.identifier);
    }
  }
  for (const plan of scheduled) {
    if (existing.has(plan.identifier) || plan.at <= Date.now()) continue;
    await Notifications.scheduleNotificationAsync({
      identifier: plan.identifier,
      content: {title: plan.title, body: plan.body, sound: 'default', data: {eventId: plan.eventId, signature: signature(plan)}},
      trigger: plan.trigger,
    });
  }
  const verified = (await Notifications.getAllScheduledNotificationsAsync())
    .filter(item => wanted.has(item.identifier) && item.content.data?.signature === wanted.get(item.identifier));
  return {limited: planned.length > LIMIT, count: verified.length};
}

export function useReminders(events: CalendarEvent[], rooms: Room[], ready: boolean, openEvent: (id: string, day: string) => void): ReminderControls {
  const [status, setStatus] = useState<Permission>('checking');
  const [exact, setExact] = useState(false);
  const [presentation, setPresentation] = useState<string | null>(null);
  const [scheduled, setScheduled] = useState(0);
  const [problem, setProblem] = useState<string | null>(null);
  const queue = useRef(Promise.resolve());
  const data = useRef({events, rooms});
  data.current = {events, rooms};
  const onOpen = useRef(openEvent);
  onOpen.current = openEvent;

  const refresh = useCallback((request = false) => {
    queue.current = queue.current.then(async () => {
      try {
        const info = await notificationPermission(request);
        const next = permissionStatus(info);
        setStatus(next);
        const ios = info.ios;
        setPresentation(ios?.allowsDisplayOnLockScreen === false || ios?.allowsAlert === false || ios?.alertStyle === Notifications.IosAlertStyle.NONE
          ? 'Choose Lock Screen and Banners in iPhone notification settings to make alerts visible.'
          : null);
        if (Platform.OS === 'android') {
          const access = await Notifications.getExactAlarmPermissionsAsync().catch(() => null);
          setExact(access?.granted ?? false);
        }
        const {limited, count} = await reconcile(data.current.events, data.current.rooms, next === 'allowed');
        setScheduled(count);
        setProblem(limited ? 'The nearest 60 reminder requests are scheduled. Open the app periodically to keep later reminders scheduled.' : null);
      } catch {
        setProblem('Some reminders couldn’t be scheduled. Try again in Settings.');
        setStatus(previous => previous === 'checking' ? 'error' : previous);
      }
    });
    return queue.current;
  }, []);

  useEffect(() => { if (ready) void refresh(); }, [events, rooms, ready, refresh]);

  useEffect(() => {
    if (!ready) return;
    const foreground = AppState.addEventListener('change', state => { if (state === 'active') void refresh(); });
    const receive = (response: Notifications.NotificationResponse | null) => {
      if (!response || response.actionIdentifier !== Notifications.DEFAULT_ACTION_IDENTIFIER) return;
      const {request, date} = response.notification;
      const eventId = request.content.data?.eventId;
      if (!request.identifier.startsWith(PREFIX) || typeof eventId !== 'string') return;
      onOpen.current(eventId, dateKey(new Date(date)));
      Notifications.clearLastNotificationResponse();
    };
    const tap = Notifications.addNotificationResponseReceivedListener(receive);
    receive(Notifications.getLastNotificationResponse());
    return () => { foreground.remove(); tap.remove(); };
  }, [ready, refresh]);

  const openSettings = () => Linking.openSettings();

  const test = async () => {
    if (permissionStatus(await notificationPermission()) !== 'allowed') throw new Error('Allow notifications before sending a test.');
    await Notifications.cancelScheduledNotificationAsync(TEST_ID);
    await Notifications.scheduleNotificationAsync({
      identifier: TEST_ID,
      content: {title: 'Home Improvement Hub', body: 'Your test reminder arrived.', sound: 'default'},
      trigger: {type: TYPES.DATE, date: new Date(Date.now() + 15_000), channelId: CHANNEL},
    });
    const pending = await Notifications.getAllScheduledNotificationsAsync();
    if (!pending.some(item => item.identifier === TEST_ID)) throw new Error('Your device didn’t schedule the test reminder.');
    return 'Test scheduled in 15 seconds. Lock your screen to check it.';
  };

  return {
    status, exact, problem,
    detail: status === 'allowed'
      ? [`${scheduled} calendar reminder ${scheduled === 1 ? 'request' : 'requests'} scheduled.`, presentation].filter(Boolean).join(' ')
      : reminderHint[status],
    enable: () => status === 'disabled' ? openSettings() : refresh(true),
    retry: () => refresh(),
    openSettings,
    test: status === 'allowed' ? test : undefined,
    enableExact: async () => {
      try {
        await Notifications.requestExactAlarmPermissionsAsync();
        await refresh();
      } catch {
        setProblem('Open Android settings and allow Alarms & reminders for this app.');
      }
    },
  };
}

export type { ReminderControls } from './reminderState';
