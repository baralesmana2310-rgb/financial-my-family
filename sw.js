/* MoMa — Service Worker untuk Web Push & Notifikasi Lokal
 * Aman di-host pada root maupun subfolder (mis. GitHub Pages) karena memakai self.registration.scope.
 */
'use strict';

const MOMA_ICON_DATA_URI =
  'data:image/svg+xml;base64,' +
  'PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxOTIgMTkyIj4' +
  'PHJlY3Qgd2lkdGg9IjE5MiIgaGVpZ2h0PSIxOTIiIHJ4PSI0NCIgZmlsbD0iIzA1OTY2OSIvPg' +
  'PHJlY3QgeD0iNDAiIHk9IjU4IiB3aWR0aD0iMTEyIiBoZWlnaHQ9Ijc4IiByeD0iMTYiIGZpbGw9IiNmZmZmZmYiLz4' +
  'PHJlY3QgeD0iMTA4IiB5PSI4NCIgd2lkdGg9IjQ0IiBoZWlnaHQ9IjI2IiByeD0iMTMiIGZpbGw9IiMwNTk2NjkiLz4' +
  'PGNpcmNsZSBjeD0iMTIyIiBjeT0iOTciIHI9IjYiIGZpbGw9IiNmZmZmZmYiLz48L3N2Zz4=';

self.addEventListener('install', (event) => {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('push', (event) => {
  let payload = {};
  if (event.data) {
    try {
      payload = event.data.json();
    } catch (_) {
      payload = { body: event.data.text() };
    }
  }

  const title = String(payload.title || 'MoMa — Pengingat Keuangan');
  const body = String(payload.body || 'Ada pengingat baru di MoMa. Ketuk untuk membuka.');
  const tag = String(payload.tag || 'moma-reminder');
  const targetUrl = resolveTargetUrl(payload.url);

  const options = {
    body,
    tag,
    renotify: false,
    icon: MOMA_ICON_DATA_URI,
    badge: MOMA_ICON_DATA_URI,
    data: {
      url: targetUrl,
      actionType: payload.actionType || 'open',
      workspaceId: payload.workspaceId || null
    }
  };

  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const data = (event.notification && event.notification.data) || {};
  const targetUrl = resolveTargetUrl(data.url);

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      const scopeUrl = self.registration.scope;
      for (const client of clientList) {
        if (client.url && client.url.startsWith(scopeUrl) && 'focus' in client) {
          return client.focus();
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(targetUrl);
      }
      return undefined;
    })
  );
});

function resolveTargetUrl(rawUrl) {
  const scopeUrl = self.registration.scope || './';
  if (!rawUrl || typeof rawUrl !== 'string') return scopeUrl;
  try {
    const resolved = new URL(rawUrl, scopeUrl);
    if (resolved.origin === self.location.origin) {
      return resolved.href;
    }
  } catch (_) {
    /* fallback to scope */
  }
  return scopeUrl;
}
