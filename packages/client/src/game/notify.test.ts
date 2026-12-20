import { NOTIFY } from "@o27/data";
import type { TextKey } from "@o27/data";
import { describe, expect, it } from "vitest";
import {
  bytesKey,
  chooseKinds,
  deviceNotifySupport,
  isNotifyOpen,
  kindName,
  keyBytes,
  loadKinds,
  madeWithOtherKey,
  notifyServer,
  notifySupport,
  openedFromNotification,
  readNotify,
  shownKinds,
  withKind,
} from "./notify";
import type { DevicePush, DeviceSubscription, NotifyServer } from "./notify";
import { translate } from "./text";

const SUB: DeviceSubscription = {
  endpoint: "https://fcm.googleapis.com/x",
  p256dh: "k",
  auth: "a",
  serverKey: "CLE",
};
/** Ce qui part au serveur : jamais la clé du serveur, renvoyée telle quelle. */
const SENT = { endpoint: SUB.endpoint, p256dh: SUB.p256dh, auth: SUB.auth };

/** Un faux navigateur : il note ce qu'on lui demande. */
function fakeDevice(
  start: DeviceSubscription | null,
  permission: "granted" | "denied" | "default" = "granted",
) {
  const calls: string[] = [];
  let current = start;
  const device: DevicePush = {
    current: () => Promise.resolve(current),
    allow: () => {
      calls.push("allow");
      return Promise.resolve(permission);
    },
    subscribe: (key) => {
      calls.push(`subscribe:${key}`);
      current = { ...SUB, serverKey: key };
      return Promise.resolve(current);
    },
    unsubscribe: () => {
      calls.push("unsubscribe");
      current = null;
      return Promise.resolve();
    },
  };
  return { device, calls };
}

/** Un faux serveur : il note ce qu'on lui envoie. */
function fakeServer(publicKey: string | null = "CLE", ok = true) {
  const sent: Readonly<Record<string, unknown>>[] = [];
  const server: NotifyServer = {
    read: (endpoint) =>
      Promise.resolve({ publicKey, kinds: endpoint === null ? [] : ["build" as const] }),
    send: (body) => {
      sent.push(body);
      return Promise.resolve(ok);
    },
  };
  return { server, sent };
}

describe("ce que l'appareil sait faire", () => {
  it("un iPhone sans le jeu installé doit d'abord l'installer", () => {
    expect(notifySupport({ push: false, ios: true, standalone: false })).toBe("install");
    expect(notifySupport({ push: true, ios: true, standalone: true })).toBe("ok");
    expect(notifySupport({ push: true, ios: false, standalone: false })).toBe("ok");
    expect(notifySupport({ push: false, ios: false, standalone: false })).toBe("none");
  });

  it("reconnaît un jeu ouvert depuis une notification", () => {
    expect(openedFromNotification("?notif=attack")).toBe(true);
    expect(openedFromNotification("?lien=x")).toBe(false);
    expect(isNotifyOpen({ type: "notifyOpen" })).toBe(true);
    expect(isNotifyOpen({ type: "autre" })).toBe(false);
    expect(isNotifyOpen("notifyOpen")).toBe(false);
  });
});

describe("les sortes que le palier ouvre", () => {
  it("aucune au départ, le chantier au palier 1, toutes quand les rivaux arrivent", () => {
    expect(shownKinds(0)).toEqual([]);
    expect(shownKinds(1)).toEqual(["build"]);
    expect(shownKinds(10)).toEqual(["attack", "shield", "build"]);
    // La crise de saison : seulement quand la table de déblocage la montre (RD-02).
    expect(shownKinds(11)).toEqual(["attack", "shield", "build", "crisis"]);
    expect(shownKinds(99)).toEqual(["attack", "shield", "build", "crisis"]);
  });

  it("nomme chaque sorte, le délai du bouclier rempli depuis NOTIFY", () => {
    const t = (key: TextKey): string => translate("fr", key);
    expect(kindName(t, "build")).toBe(translate("fr", "notify.kind.build"));
    expect(kindName(t, "shield")).toContain(`${String(NOTIFY.shieldLeadMinutes)} min`);
    expect(kindName((key) => translate("en", key), "shield")).not.toContain("{");
  });

  it("allume ou éteint une sorte et garde l'ordre de data", () => {
    expect(withKind(["build"], "attack", true)).toEqual(["attack", "build"]);
    expect(withKind(["attack", "build"], "attack", false)).toEqual(["build"]);
    expect(withKind([], "shield", false)).toEqual([]);
  });
});

describe("le choix du joueur", () => {
  it("lit les sortes de cet appareil, aucune s'il n'est pas abonné", async () => {
    expect(await loadKinds(fakeDevice(null).device, fakeServer().server)).toEqual([]);
    expect(await loadKinds(fakeDevice(SUB).device, fakeServer().server)).toEqual(["build"]);
  });

  it("allumer la première sorte demande l'autorisation, abonne, puis le dit au serveur", async () => {
    const { device, calls } = fakeDevice(null);
    const { server, sent } = fakeServer();
    expect(await chooseKinds(device, server, ["attack"], "fr")).toBe("done");
    expect(calls).toEqual(["allow", "subscribe:CLE"]);
    expect(sent).toEqual([{ action: "subscribe", ...SENT, kinds: ["attack"], lang: "fr" }]);
  });

  it("un appareil abonné avec une ancienne clé du serveur est réabonné avec la nouvelle", async () => {
    const { device, calls } = fakeDevice({ ...SUB, serverKey: "ANCIENNE" });
    const { server, sent } = fakeServer("NOUVELLE");
    expect(await loadKinds(device, server)).toEqual([]);
    expect(await chooseKinds(device, server, ["build"], "en")).toBe("done");
    expect(calls).toEqual(["allow", "unsubscribe", "subscribe:NOUVELLE"]);
    expect(sent).toEqual([{ action: "subscribe", ...SENT, kinds: ["build"], lang: "en" }]);
  });

  it("un appareil déjà abonné avec la bonne clé n'est pas refait", async () => {
    const { device, calls } = fakeDevice(SUB);
    expect(await chooseKinds(device, fakeServer().server, ["build"], "fr")).toBe("done");
    expect(calls).toEqual(["allow"]);
  });

  it("compare la clé de l'abonnement à celle du serveur, si les deux sont connues", () => {
    expect(madeWithOtherKey(SUB, "CLE")).toBe(false);
    expect(madeWithOtherKey(SUB, "AUTRE")).toBe(true);
    expect(madeWithOtherKey({ ...SUB, serverKey: null }, "AUTRE")).toBe(false);
    expect(madeWithOtherKey(SUB, null)).toBe(false);
  });

  it("un refus du navigateur n'abonne rien", async () => {
    const { device, calls } = fakeDevice(null, "denied");
    const { server, sent } = fakeServer();
    expect(await chooseKinds(device, server, ["attack"], "fr")).toBe("denied");
    expect(calls).toEqual(["allow"]);
    expect(sent).toEqual([]);
  });

  it("sans clé du serveur, rien ne s'abonne", async () => {
    const { device, calls } = fakeDevice(null);
    expect(await chooseKinds(device, fakeServer(null).server, ["build"], "en")).toBe("failed");
    expect(calls).toEqual(["allow"]);
  });

  it("tout éteindre désabonne chez le serveur puis chez le navigateur", async () => {
    const { device, calls } = fakeDevice(SUB);
    const { server, sent } = fakeServer();
    expect(await chooseKinds(device, server, [], "fr")).toBe("done");
    expect(sent).toEqual([{ action: "unsubscribe", endpoint: SUB.endpoint }]);
    expect(calls).toEqual(["unsubscribe"]);
    expect(await chooseKinds(device, server, [], "fr")).toBe("done");
    expect(sent).toHaveLength(1);
  });

  it("un serveur qui ne répond pas : le joueur le sait", async () => {
    const { device } = fakeDevice(SUB);
    expect(await chooseKinds(device, fakeServer("CLE", false).server, ["build"], "fr")).toBe(
      "failed",
    );
    const broken: DevicePush = { ...device, current: () => Promise.reject(new Error("panne")) };
    expect(await chooseKinds(broken, fakeServer().server, ["build"], "fr")).toBe("failed");
    expect(await loadKinds(broken, fakeServer().server)).toBeNull();
  });
});

describe("les réponses du serveur", () => {
  it("garde la clé et les sortes connues, écarte le reste", () => {
    expect(readNotify({ publicKey: "K", kinds: ["build", "inconnue", "attack"] })).toEqual({
      publicKey: "K",
      kinds: ["attack", "build"],
    });
    expect(readNotify({ publicKey: null, kinds: "x" })).toEqual({ publicKey: null, kinds: [] });
    expect(readNotify({ publicKey: 3, kinds: [] })).toBeNull();
    expect(readNotify(null)).toBeNull();
  });

  it("passe par la route « notifications » et rend null sur une panne", async () => {
    const paths: string[] = [];
    const server = notifyServer((path) => {
      paths.push(path);
      return Promise.resolve(Response.json({ publicKey: "K", kinds: ["shield"] }));
    });
    expect(await server.read("https://x")).toEqual({ publicKey: "K", kinds: ["shield"] });
    expect(await server.send({ action: "unsubscribe" })).toBe(true);
    expect(paths).toEqual(["notifications", "notifications"]);
    const down = notifyServer(() => Promise.reject(new Error("réseau")));
    expect(await down.read(null)).toBeNull();
    expect(await down.send({})).toBe(false);
    const refused = notifyServer(() => Promise.resolve(new Response(null, { status: 429 })));
    expect(await refused.read(null)).toBeNull();
  });

  it("lit une clé base64url en octets, et l'écrit dans l'autre sens", () => {
    expect([...keyBytes("AQID_-8")]).toEqual([1, 2, 3, 255, 239]);
    expect(bytesKey(new Uint8Array([1, 2, 3, 255, 239]).buffer)).toBe("AQID_-8");
  });

  it("hors d'un navigateur, l'appareil ne sait rien faire", () => {
    expect(deviceNotifySupport()).toBe("none");
  });
});
