self.addEventListener('push', (event) => {
  const payload = event.data?.json();
  const month = payload?.month;
  event.waitUntil(
    self.registration.showNotification('Upcoming shift', {
      body: 'A planned shift starts in about 24 hours.',
      icon: '/icons/icon-192.png',
      tag: payload?.tag,
      data: { month },
    }),
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const month = event.notification.data?.month;
  const path = typeof month === 'string' && /^\d{4}-\d{2}$/.test(month) ? `/calendar?month=${month}` : '/calendar';
  event.waitUntil(self.clients.openWindow(path));
});
