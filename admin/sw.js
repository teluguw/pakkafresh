/* Pakka Fresh dashboard: shows order alerts, also when the dashboard is closed. It stores no pages, so the dashboard is always the latest */
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('push', e => {
  let m = {}; try { m = e.data.json(); } catch (x) {}
  const tell = self.clients.matchAll({type:'window', includeUncontrolled:true}).then(l => l.forEach(c => c.postMessage({pfPaid:m.id || ''})));
  e.waitUntil(Promise.all([tell, self.registration.showNotification(m.title || 'New paid order', {body:m.body || 'Open the dashboard to accept it.', tag:m.id || 'order', renotify:true, requireInteraction:true, vibrate:[300, 120, 300, 120, 300], icon:'/icon-192.png', badge:'/icon-192.png'})]));
});
self.addEventListener('notificationclick', e => { e.notification.close();
  e.waitUntil(self.clients.matchAll({type:'window', includeUncontrolled:true}).then(l => { const c = l.find(x => new URL(x.url).pathname.startsWith('/admin')); return c ? c.focus() : self.clients.openWindow('/admin/'); })); });
