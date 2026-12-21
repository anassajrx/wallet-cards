// Service worker: shows loyalty card push notifications (iPhone Home Screen web app + Android/desktop).
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));

self.addEventListener("push", (event) => {
  let data = {};
  try { data = event.data ? event.data.json() : {}; } catch { data = { body: event.data && event.data.text() }; }
  const card = /^\/c\/[a-f0-9]{36}/.exec(data.url || "");
  const icon = card ? card[0] + "/icon/192" : "/icon";
  const title = data.title || "Carte fidélité";
  event.waitUntil(
    self.registration.showNotification(title, {
      body: data.body || "",
      icon,
      badge: icon,
      data: { url: data.url || "/" },
    })
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = (event.notification.data && event.notification.data.url) || "/";
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((list) => {
      for (const c of list) if (c.url.includes(url) && "focus" in c) return c.focus();
      return self.clients.openWindow(url);
    })
  );
});
