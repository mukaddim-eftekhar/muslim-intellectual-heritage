/* Muslim Intellectual Heritage — PWA service worker
   ফোনে ইনস্টল করা অ্যাপে পেজগুলো অফলাইনেও খুলবে।
   নতুন সংস্করণ প্রকাশের সময় নিচের v1 বদলে v2, v3… করে দেবে,
   তাহলে পুরোনো ক্যাশ মুছে নতুন ফাইল আসবে। */
const CACHE = "mih-v3";
const FILES = [
  "index.html",
  "today.html",
  "figures.html",
  "events.html",
  "essays.html",
  "videos.html",
  "calendar.html",
  "about.html",
  "article.html",
  "style.css",
  "app.js",
  "data.js",
  "manifest.json",
  "icon.svg",
  "%E0%A6%95%E0%A6%B8%E0%A6%B0%E0%A7%81%E0%A6%B2%20%E0%A6%86%E0%A6%B6%E0%A6%BF%E0%A6%95.jpg"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(FILES)).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  event.respondWith(
    fetch(event.request)
      .then((response) => {
        const copy = response.clone();
        caches.open(CACHE).then((cache) => cache.put(event.request, copy));
        return response;
      })
      .catch(() => caches.match(event.request, { ignoreSearch: true }))
  );
});
