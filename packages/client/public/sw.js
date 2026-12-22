// Le petit programme qui garde le jeu en réserve sur l'appareil (« service worker »).
// Il sert à trois choses : le jeu s'ouvre même sans connexion, il peut s'installer sur
// l'écran d'accueil, et il montre les notifications (ADR 0083). Il ne touche jamais aux
// échanges avec le serveur du jeu.
//
// Règles, pour ne jamais enfermer un joueur dans une vieille version :
//   - la page elle-même est toujours demandée au réseau d'abord ; la réserve ne sert qu'en panne ;
//   - les fichiers de /assets/ portent une empreinte dans leur nom : un nom = un contenu, pour
//     toujours. Ceux-là viennent de la réserve.
// Changer ce nom vide l'ancienne réserve : à faire quand un fichier gardé change sans changer
// de nom (les icônes, refaites pour la charte v3 : ADR 0155).
const CACHE = "o27-v3";

self.addEventListener("install", () => {
  self.skipWaiting();
});

// Avant d'effacer une ancienne réserve, on en garde ce qui n'est pas une icône : la page et le code
// du jeu, pour qu'il s'ouvre encore sans réseau. Les icônes, elles, reviennent du réseau.
async function keepFromOldReserve(name) {
  const kept = await caches.open(CACHE);
  const old = await caches.open(name);
  for (const request of await old.keys()) {
    if (new URL(request.url).pathname.startsWith("/icons/")) continue;
    if ((await kept.match(request)) !== undefined) continue;
    const response = await old.match(request);
    if (response !== undefined) await kept.put(request, response);
  }
}

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      for (const name of await caches.keys()) {
        if (name === CACHE) continue;
        await keepFromOldReserve(name);
        await caches.delete(name);
      }
      await self.clients.claim();
    })(),
  );
});

async function pageFirstFromNetwork(request) {
  const cache = await caches.open(CACHE);
  try {
    const fresh = await fetch(request);
    if (fresh.ok) await cache.put("/", fresh.clone());
    return fresh;
  } catch (error) {
    const kept = await cache.match("/");
    if (kept !== undefined) return kept;
    throw error;
  }
}

async function assetFirstFromCache(request) {
  const cache = await caches.open(CACHE);
  const kept = await cache.match(request);
  if (kept !== undefined) return kept;
  const fresh = await fetch(request);
  if (fresh.ok) await cache.put(request, fresh.clone());
  return fresh;
}

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  // Tout ce qui n'est pas le site lui-même (le serveur du jeu, par exemple) passe tel quel.
  if (url.origin !== self.location.origin) return;
  if (request.mode === "navigate") {
    // Seule la page du jeu a une réserve. Les autres pages du site (la présentation, par
    // exemple) viennent toujours du réseau : sinon elles prendraient la place du jeu en réserve.
    if (url.pathname === "/" || url.pathname === "/index.html") {
      event.respondWith(pageFirstFromNetwork(request));
    }
  } else if (url.pathname.startsWith("/assets/") || url.pathname.startsWith("/icons/")) {
    event.respondWith(assetFirstFromCache(request));
  }
});

// Les notifications sur le téléphone (QV-20, ADR 0083). Le serveur envoie un message chiffré
// pour cet appareil : la sorte, son titre et son texte, dans la langue du joueur. Rien d'autre.
self.addEventListener("push", (event) => {
  let message = {};
  try {
    message = event.data ? event.data.json() : {};
  } catch {
    message = {};
  }
  const kind = typeof message.kind === "string" ? message.kind : "game";
  const title = typeof message.title === "string" ? message.title : "Origins 27";
  event.waitUntil(
    self.registration.showNotification(title, {
      body: typeof message.body === "string" ? message.body : "",
      icon: "/icons/icon-192.png",
      badge: "/icons/icon-192.png",
      // Une seule notification par sorte : la nouvelle remplace l'ancienne.
      tag: kind,
      data: { kind },
    }),
  );
});

// Toucher la notification ramène le jeu devant (la page est prévenue, pour le compter), ou
// l'ouvre avec `?notif=`.
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const kind = event.notification.data && event.notification.data.kind;
  const target = `/?notif=${encodeURIComponent(typeof kind === "string" ? kind : "game")}`;
  event.waitUntil(
    (async () => {
      const open = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
      for (const client of open) {
        if (new URL(client.url).origin === self.location.origin && "focus" in client) {
          await client.focus();
          client.postMessage({ type: "notifyOpen" });
          return;
        }
      }
      await self.clients.openWindow(target);
    })(),
  );
});
