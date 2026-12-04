self.addEventListener('install', event => event.waitUntil(self.skipWaiting()));
self.addEventListener('activate', event => event.waitUntil(self.clients.claim()));

self.addEventListener('push', event => {
  let data = {};
  try { data = event.data?.json() ?? {}; } catch {}
  event.waitUntil(self.registration.showNotification('Home Improvement Hub', {
    body: data.test ? 'Your test reminder arrived.' : 'You have a home project reminder.',
    tag: data.tag || 'hub-reminder',
    icon: new URL('./icons/hub-192.png', self.registration.scope).href,
    data: {id: data.eventId, day: data.day},
  }));
});

self.addEventListener('notificationclick', event => {
  event.notification.close();
  event.waitUntil((async () => {
    const {id, day} = event.notification.data ?? {};
    const windows = await self.clients.matchAll({type: 'window'});
    const window = windows.find(client => client.url.startsWith(self.registration.scope));
    if (window) {
      if (id && day) window.postMessage({type: 'open-reminder', id, day});
      await window.focus();
    } else {
      const url = new URL(self.registration.scope);
      if (id && day) {
        url.searchParams.set('reminder', id);
        url.searchParams.set('day', day);
      }
      await self.clients.openWindow(url.href);
    }
  })());
});
