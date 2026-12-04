import type { CalendarEvent } from '../model';

export type Permission = 'webInstall' | 'unsupported' | 'checking' | 'allowed' | 'ask' | 'disabled' | 'error';

export type ReminderControls = {
  status: Permission;
  exact: boolean;
  problem: string | null;
  detail: string;
  enable: () => Promise<void>;
  retry: () => Promise<void>;
  enableExact: () => Promise<void>;
  enabling?: boolean;
  disconnect?: () => Promise<void>;
  openSettings?: () => Promise<void>;
  test?: () => Promise<string>;
  testLabel?: string;
  exportEvent?: (event: CalendarEvent) => Promise<string>;
};

export const reminderHint = {
  webInstall: 'In Safari, tap Share, then Add to Home Screen. Open Home Improvement Hub from its icon to allow notifications.',
  unsupported: 'This browser doesn’t support notifications for this app.',
  checking: 'Checking notification access…',
  allowed: 'Notifications are allowed. Use a test reminder to check whether they appear.',
  ask: 'Tap Allow notifications to add Home Improvement Hub to your device’s notification settings.',
  disabled: 'Allow Home Improvement Hub in your device’s notification settings.',
  error: 'Notification access couldn’t be checked. Try again.',
} satisfies Record<Permission, string>;
