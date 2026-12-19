/**
 * Les notifications sur le téléphone, côté appareil (QV-20, ADR 0083) : ce que l'appareil sait
 * faire, les sortes que le palier a ouvertes, et le choix du joueur. Allumer une sorte demande
 * l'autorisation du navigateur, puis abonne l'appareil chez son service d'envoi et le dit au
 * serveur ; tout éteindre le désabonne. Rien ne se demande à l'arrivée : seulement sur un geste.
 */
import { NOTIFY, NOTIFY_KINDS, NOTIFY_UNLOCK } from "@o27/data";
import type { NotifyKind, TextKey } from "@o27/data";
import { isRecord } from "./read";
import { fillText } from "./researchTree";
import type { Lang } from "./text";
import { isVisible } from "./unlock";

/** `ok` : l'appareil peut recevoir ; `install` : un iPhone où le jeu n'est pas installé ; `none` : rien. */
export type NotifySupport = "ok" | "install" | "none";

export interface DeviceTraits {
  /** Le navigateur a ce qu'il faut (programme de mise en réserve, abonnement, notification). */
  readonly push: boolean;
  /** Un iPhone ou un iPad. */
  readonly ios: boolean;
  /** Le jeu est ouvert depuis l'écran d'accueil. */
  readonly standalone: boolean;
}

/** Sur iPhone, les notifications ne viennent qu'au jeu installé (ADR 0013). */
export function notifySupport(device: DeviceTraits): NotifySupport {
  if (device.ios && !device.standalone) return "install";
  return device.push ? "ok" : "none";
}

/** Vrai si le jeu vient d'être ouvert en touchant une notification (`sw.js` ajoute `?notif=`). */
export function openedFromNotification(search: string): boolean {
  return new URLSearchParams(search).has("notif");
}

/** Vrai pour le message du programme de mise en réserve : le jeu ramené devant par une notification. */
export function isNotifyOpen(data: unknown): boolean {
  return isRecord(data) && data.type === "notifyOpen";
}

/** Les sortes que la table de déblocage a ouvertes à ce palier, dans l'ordre de `data`. */
export function shownKinds(tier: number): NotifyKind[] {
  return NOTIFY_KINDS.filter((kind) => isVisible(NOTIFY_UNLOCK[kind], tier));
}

const KIND_TEXT: Readonly<Record<NotifyKind, TextKey>> = {
  attack: "notify.kind.attack",
  shield: "notify.kind.shield",
  build: "notify.kind.build",
  crisis: "notify.kind.crisis",
};

/** Le nom d'une sorte, son délai rempli depuis `data` (règle B-24), jamais écrit en dur. */
export function kindName(t: (key: TextKey) => string, kind: NotifyKind): string {
  return fillText(t(KIND_TEXT[kind]), { minutes: NOTIFY.shieldLeadMinutes });
}

/** Les sortes choisies, une allumée ou éteinte, rangées dans l'ordre de `data`. */
export function withKind(
  chosen: readonly NotifyKind[],
  kind: NotifyKind,
  on: boolean,
): NotifyKind[] {
  return NOTIFY_KINDS.filter((each) => (each === kind ? on : chosen.includes(each)));
}

/** L'abonnement de l'appareil chez son service d'envoi, tel que le serveur le garde. */
export interface DeviceSubscription {
  readonly endpoint: string;
  readonly p256dh: string;
  readonly auth: string;
  /** La clé du serveur avec laquelle il a été fait (base64url) ; `null` si le navigateur ne le dit pas. */
  readonly serverKey: string | null;
}

/**
 * Vrai si l'abonnement a été fait avec une autre clé que celle du serveur aujourd'hui : le
 * service d'envoi refuserait chaque message. Il faut le refaire.
 */
export function madeWithOtherKey(
  subscription: DeviceSubscription,
  publicKey: string | null,
): boolean {
  return (
    publicKey !== null && subscription.serverKey !== null && subscription.serverKey !== publicKey
  );
}

/** Ce que fait le navigateur ; une panne rejette. */
export interface DevicePush {
  /** L'abonnement déjà fait sur cet appareil, s'il y en a un. */
  readonly current: () => Promise<DeviceSubscription | null>;
  /** Demande l'autorisation (une fenêtre du navigateur, la première fois seulement). */
  readonly allow: () => Promise<"granted" | "denied" | "default">;
  /** Abonne l'appareil avec la clé publique du serveur ; `null` si le navigateur refuse. */
  readonly subscribe: (publicKey: string) => Promise<DeviceSubscription | null>;
  readonly unsubscribe: () => Promise<void>;
}

/** Ce que le serveur répond à la lecture : sa clé publique, et les sortes de cet appareil. */
export interface NotifyRead {
  readonly publicKey: string | null;
  readonly kinds: readonly NotifyKind[];
}

/** Les appels au serveur (`POST …/notifications`) ; `null` ou `false` : pas de réponse. */
export interface NotifyServer {
  readonly read: (endpoint: string | null) => Promise<NotifyRead | null>;
  readonly send: (body: Readonly<Record<string, unknown>>) => Promise<boolean>;
}

export type NotifyOutcome = "done" | "denied" | "failed";

/**
 * Les sortes de cet appareil, d'après le serveur ; aucune s'il n'est pas abonné, ou s'il l'est
 * avec une ancienne clé du serveur (un geste le réabonnera). `null` : pas de réponse.
 */
export async function loadKinds(
  device: DevicePush,
  server: NotifyServer,
): Promise<readonly NotifyKind[] | null> {
  try {
    const subscription = await device.current();
    if (subscription === null) return [];
    const found = await server.read(subscription.endpoint);
    if (found === null) return null;
    return madeWithOtherKey(subscription, found.publicKey) ? [] : found.kinds;
  } catch {
    return null;
  }
}

/** L'abonnement de l'appareil, fait avec la clé du serveur d'aujourd'hui ; `null` : panne. */
async function freshSubscription(
  device: DevicePush,
  server: NotifyServer,
): Promise<DeviceSubscription | null> {
  const publicKey = (await server.read(null))?.publicKey ?? null;
  if (publicKey === null) return null;
  const subscription = await device.current();
  if (subscription !== null && !madeWithOtherKey(subscription, publicKey)) return subscription;
  // Fait avec une ancienne clé : on le défait, puis on le refait (ADR 0083).
  if (subscription !== null) await device.unsubscribe();
  return device.subscribe(publicKey);
}

/**
 * Le choix du joueur. Aucune sorte : l'appareil se désabonne, chez le serveur puis chez son
 * navigateur. Sinon : l'autorisation d'abord (c'est le geste du joueur), puis l'abonnement de
 * l'appareil s'il n'existe pas (ou s'il a été fait avec une ancienne clé du serveur), puis les
 * sortes au serveur.
 */
export async function chooseKinds(
  device: DevicePush,
  server: NotifyServer,
  kinds: readonly NotifyKind[],
  lang: Lang,
): Promise<NotifyOutcome> {
  try {
    if (kinds.length === 0) {
      const subscription = await device.current();
      if (subscription === null) return "done";
      const told = await server.send({ action: "unsubscribe", endpoint: subscription.endpoint });
      await device.unsubscribe();
      return told ? "done" : "failed";
    }
    if ((await device.allow()) !== "granted") return "denied";
    const subscription = await freshSubscription(device, server);
    if (subscription === null) return "failed";
    const { endpoint, p256dh, auth } = subscription;
    const told = await server.send({ action: "subscribe", endpoint, p256dh, auth, kinds, lang });
    return told ? "done" : "failed";
  } catch {
    return "failed";
  }
}

/** Relit la réponse du serveur à `read` ; `null` si elle n'en a pas la forme. */
export function readNotify(payload: unknown): NotifyRead | null {
  if (!isRecord(payload)) return null;
  const { publicKey, kinds } = payload;
  if (publicKey !== null && typeof publicKey !== "string") return null;
  const known = Array.isArray(kinds) ? NOTIFY_KINDS.filter((kind) => kinds.includes(kind)) : [];
  return { publicKey, kinds: known };
}

/** Les appels au serveur, branchés sur la fonction du jeu. */
export function notifyServer(
  call: (path: string, body: unknown) => Promise<Response>,
): NotifyServer {
  return {
    async read(endpoint) {
      try {
        const response = await call("notifications", { action: "read", endpoint });
        return response.ok ? readNotify(await response.json()) : null;
      } catch {
        return null;
      }
    },
    async send(body) {
      try {
        return (await call("notifications", body)).ok;
      } catch {
        return false;
      }
    },
  };
}

/** Une clé en base64url, en octets, pour le navigateur. */
export function keyBytes(text: string): Uint8Array<ArrayBuffer> {
  const plain = text.replace(/-/g, "+").replace(/_/g, "/");
  const binary = atob(plain + "=".repeat((4 - (plain.length % 4)) % 4));
  return Uint8Array.from(binary, (char) => char.charCodeAt(0));
}

/** Des octets en base64url, sans « = ». */
export function bytesKey(bytes: ArrayBuffer): string {
  const binary = String.fromCharCode(...new Uint8Array(bytes));
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function subscriptionOf(found: PushSubscription | null): DeviceSubscription | null {
  if (found === null) return null;
  const keys = found.toJSON().keys ?? {};
  const { p256dh, auth } = keys;
  if (p256dh === undefined || auth === undefined) return null;
  const serverKey = found.options.applicationServerKey;
  return {
    endpoint: found.endpoint,
    p256dh,
    auth,
    serverKey: serverKey === null ? null : bytesKey(serverKey),
  };
}

/** Ce que cet appareil sait faire ; rien hors d'un navigateur (les tests). */
export function deviceNotifySupport(): NotifySupport {
  if (typeof window === "undefined" || typeof navigator === "undefined") return "none";
  return notifySupport(deviceTraits());
}

/** Ce que le navigateur de cet appareil sait faire. */
export function deviceTraits(): DeviceTraits {
  const push = "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
  const ios =
    /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.userAgent.includes("Macintosh") && navigator.maxTouchPoints > 1);
  const standalone =
    window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as Navigator & { readonly standalone?: boolean }).standalone === true;
  return { push, ios, standalone };
}

/** Le navigateur de cet appareil, par son programme de mise en réserve (`sw.js`). */
export function browserPush(): DevicePush {
  const ready = (): Promise<ServiceWorkerRegistration> => navigator.serviceWorker.ready;
  return {
    current: async () => subscriptionOf(await (await ready()).pushManager.getSubscription()),
    allow: () => Notification.requestPermission(),
    subscribe: async (publicKey) =>
      subscriptionOf(
        await (
          await ready()
        ).pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: keyBytes(publicKey),
        }),
      ),
    unsubscribe: async () => {
      const found = await (await ready()).pushManager.getSubscription();
      await found?.unsubscribe();
    },
  };
}

/** Le navigateur de cet appareil, pris une fois : le même objet d'un rendu à l'autre. */
let shared: DevicePush | null = null;
export function sharedBrowserPush(): DevicePush {
  shared ??= browserPush();
  return shared;
}
