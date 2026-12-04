export type Permission = 'web' | 'checking' | 'allowed' | 'ask' | 'disabled' | 'error';

export const reminderHint = {
  web: 'Reminders are delivered by the iPhone and Android apps.',
  checking: 'Checking notification access…',
  allowed: 'Reminders use your device’s notification settings, including Lock Screen and banners.',
  ask: 'Allow notifications to receive your scheduled reminders.',
  disabled: 'Enable notifications in your device settings to receive reminders.',
  error: 'Notification access couldn’t be checked. Try again.',
} satisfies Record<Permission, string>;
