// Solo avisos. No guarda páginas en caché: el panel siempre muestra datos frescos
self.addEventListener("push", (event) => {
  const { title, body, url } = event.data.json();
  event.waitUntil(
    self.registration.showNotification(title, {
      body,
      icon: "/icon-192.png",
      badge: "/badge-96.png",
      data: { url },
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = new URL(event.notification.data.url, self.location.origin).href;
  event.waitUntil(
    (async () => {
      const windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
      const panel = windows.find((client) => new URL(client.url).pathname.startsWith("/admin"));
      if (!panel) {
        return self.clients.openWindow(url);
      }
      await panel.focus();
      return panel.navigate(url);
    })(),
  );
});
