/* 司令室: スマホへの通知(VER 13.0)。ページの保存はしない(いつも新しい版を開くため) */
const BOX = "stack-aizu", LIST = "aizu-list";   // まだ「確認した」を押していない知らせ(ページと共通)
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));

let line = Promise.resolve();   // 同じ時刻に2つ届いても、書きこみは1つずつ(片方が消えないように)
const keep = (d) => (line = line.catch(() => {}).then(() => put(d)));
async function put(d) {
  const c = await caches.open(BOX), r = await c.match(LIST);
  const old = r ? await r.json().catch(() => []) : [];
  const list = [...old.filter((x) => x.id !== d.id), d].slice(-20);
  await c.put(LIST, new Response(JSON.stringify(list), { headers: { "Content-Type": "application/json" } }));
  return list.length;
}

self.addEventListener("push", (e) => e.waitUntil((async () => {
  let d = {};
  try { d = e.data.json(); } catch {}
  // iPhoneは「知らせを出さない通知」を許さないので、ほかが失敗しても必ず出す
  await self.registration.showNotification(d.title || "スタックより通信", { body: d.body || "", tag: d.id || undefined, icon: "icon-192.png", badge: "icon-192.png", lang: "ja" });
  if (!d.keep) return;
  try {
    const n = await keep({ id: d.id, title: d.title, body: d.body, at: d.at });
    if (self.navigator.setAppBadge) await self.navigator.setAppBadge(n);
    (await self.clients.matchAll({ type: "window" })).forEach((w) => w.postMessage({ aizu: 1 }));
  } catch {}
})()));

self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  e.waitUntil((async () => {
    const ws = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    for (const w of ws) if ("focus" in w) return w.focus();
    return self.clients.openWindow("./");
  })());
});
