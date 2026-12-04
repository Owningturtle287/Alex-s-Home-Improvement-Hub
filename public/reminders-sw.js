self.addEventListener('install', event => event.waitUntil(self.skipWaiting()));
self.addEventListener('activate', event => event.waitUntil(self.clients.claim()));

self.addEventListener('notificationclick', event => {
  event.notification.close();
  event.waitUntil((async () => {
    const windows = await self.clients.matchAll({ type: 'window' });
    const window = windows.find(client => client.url.startsWith(self.registration.scope));
    if (window) await window.focus();
    else await self.clients.openWindow(self.registration.scope);
  })());
});
