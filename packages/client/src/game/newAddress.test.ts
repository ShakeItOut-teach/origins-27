import { describe, expect, it } from "vitest";
import {
  ARRIVAL_KEY,
  DEPART_KEY,
  HOME_ORIGIN,
  MOVE_KEY,
  askUrl,
  askingHostIn,
  backUrl,
  codeIn,
  deviceCrypto,
  deviceUrl,
  homeUrl,
  isFormerHost,
  readArrival,
  readDeparture,
  readPending,
  returnUrl,
  returnedIn,
  toB64url,
  withFragment,
  writeArrival,
  writeDeparture,
  writePending,
} from "./newAddress";

const CODE = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJ0123-_6";
const at = (search = "", hash = "", pathname = "/") => ({
  hostname: "origins-27.pages.dev",
  pathname,
  search,
  hash,
});

function memory() {
  const items = new Map<string, string>();
  return {
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => {
      items.set(key, value);
    },
  };
}

describe("les adresses du jeu (ADR 0132)", () => {
  it("l'ancienne adresse et le nom précédé de www. sont des adresses d'où l'on part", () => {
    expect(HOME_ORIGIN).toBe("https://origins27.com");
    expect(isFormerHost("origins-27.pages.dev")).toBe(true);
    expect(isFormerHost("www.origins27.com")).toBe(true);
    expect(isFormerHost("origins27.com")).toBe(false);
    expect(isFormerHost("localhost")).toBe(false);
    // Une préversion de Cloudflare reste où elle est : on y essaie le jeu.
    expect(isFormerHost("1a2b3c.origins-27.pages.dev")).toBe(false);
  });

  it("le code n'est lu que sous son nom, et seulement s'il a la forme d'un code", () => {
    expect(codeIn(`#demenagement=${CODE}`, "demenagement")).toBe(CODE);
    expect(codeIn(`#autre=1&demenagement=${CODE}`, "demenagement")).toBe(CODE);
    expect(codeIn(`#demenagement-annule=${CODE}`, "demenagement")).toBeNull();
    expect(codeIn("#demenagement=court", "demenagement")).toBeNull();
    expect(codeIn(`#demenagement=${CODE}x`, "demenagement")).toBeNull();
    expect(codeIn("", "demenagement")).toBeNull();
  });

  it("seule une ancienne adresse du jeu peut demander l'empreinte de l'appareil", () => {
    expect(askingHostIn("#demenagement-depuis=origins-27.pages.dev")).toBe("origins-27.pages.dev");
    expect(askingHostIn("#demenagement-depuis=www.origins27.com")).toBe("www.origins27.com");
    expect(askingHostIn("#demenagement-depuis=piege.example")).toBeNull();
    expect(askingHostIn("#demenagement-depuis=origins27.com")).toBeNull();
    expect(askingHostIn("")).toBeNull();
  });
});

describe("la même page à la nouvelle adresse", () => {
  it("garde le chemin, la requête et le fragment", () => {
    expect(homeUrl(at("?s=discord", "#x", "/decouvrir/"), "")).toBe(
      "https://origins27.com/decouvrir/?s=discord#x",
    );
    expect(homeUrl(at(), "")).toBe("https://origins27.com/");
  });

  it("emporte la source lue ici, qui serait perdue en route ; jamais le jeu lui-même", () => {
    expect(homeUrl(at("?vitesse=60"), "https://www.reddit.com/r/jeux")).toBe(
      "https://origins27.com/?vitesse=60&s=reddit-com",
    );
    expect(homeUrl(at("?s=discord"), "https://www.reddit.com/")).toBe(
      "https://origins27.com/?s=discord",
    );
    expect(homeUrl(at(), "https://origins27.com/")).toBe("https://origins27.com/");
    expect(homeUrl(at(), "https://www.origins27.com/")).toBe("https://origins27.com/");
    expect(homeUrl(at(), "pas une adresse")).toBe("https://origins27.com/");
  });

  it("le code va dans le fragment ; un vieux fragment de déménagement ne suit jamais", () => {
    expect(withFragment(homeUrl(at("?s=x", "#y"), ""), "demenagement", CODE)).toBe(
      `https://origins27.com/?s=x#demenagement=${CODE}`,
    );
    expect(homeUrl(at("", `#demenagement-annule=${CODE}`), "")).toBe("https://origins27.com/");
  });

  it("les allers et retours entre les deux adresses", () => {
    expect(askUrl("www.origins27.com")).toBe(
      "https://origins27.com/#demenagement-depuis=www.origins27.com",
    );
    expect(deviceUrl("origins-27.pages.dev", CODE)).toBe(
      `https://origins-27.pages.dev/#demenagement-appareil=${CODE}`,
    );
    const returned = returnUrl("https://origins27.com/?s=x#y", "origins-27.pages.dev", CODE);
    expect(returned).toBe(
      `https://origins27.com/?s=x#demenagement-retour=${CODE}&demenagement-de=origins-27.pages.dev`,
    );
    expect(returnedIn(new URL(returned).hash)).toEqual({
      code: CODE,
      from: "origins-27.pages.dev",
    });
    expect(returnedIn(`#demenagement-retour=${CODE}&demenagement-de=piege.example`)).toBeNull();
    expect(returnedIn(`#demenagement-retour=${CODE}`)).toBeNull();
    expect(
      returnedIn("#demenagement-retour=court&demenagement-de=origins-27.pages.dev"),
    ).toBeNull();
    expect(backUrl("www.origins27.com", CODE)).toBe(
      `https://www.origins27.com/#demenagement-annule=${CODE}`,
    );
  });
});

describe("le déménagement gardé par l'ancienne adresse", () => {
  it("se relit tel quel", () => {
    const storage = memory();
    const pending = {
      code: CODE,
      session: { access: "A1", refresh: "R1" },
      target: "https://origins27.com/?s=x",
    };
    writePending(storage, pending);
    expect(readPending(storage)).toEqual(pending);
    // Une page d'arrivée qui ne serait pas celle du jeu : la page d'accueil du jeu.
    storage.setItem(MOVE_KEY, JSON.stringify({ ...pending, target: "https://piege.example/" }));
    expect(readPending(storage)?.target).toBe("https://origins27.com/");
  });

  it("absent, vidé, abîmé ou mal formé : aucun", () => {
    const storage = memory();
    expect(readPending(storage)).toBeNull();
    for (const kept of [
      "",
      "{",
      "[]",
      JSON.stringify({ code: "court", session: { access: "A", refresh: "R" } }),
      JSON.stringify({ code: CODE, session: { access: 1, refresh: "R" } }),
      JSON.stringify({ code: CODE }),
    ]) {
      storage.setItem(MOVE_KEY, kept);
      expect(readPending(storage), kept).toBeNull();
    }
  });
});

/** Un stockage que le navigateur refuse : chaque accès lève une erreur. */
const blocked = {
  getItem: (): string | null => {
    throw new Error("refusé");
  },
  setItem: (): void => {
    throw new Error("refusé");
  },
};

describe("le départ et l'arrivée gardés (règle F-19 : absents, abîmés, refusés)", () => {
  it("le départ se relit tel quel, et s'efface", () => {
    const storage = memory();
    writeDeparture(storage, { at: 12, target: "https://origins27.com/" });
    expect(readDeparture(storage)).toEqual({ at: 12, target: "https://origins27.com/" });
    writeDeparture(storage, null);
    expect(readDeparture(storage)).toBeNull();
    for (const kept of [
      "{",
      "[]",
      JSON.stringify({ at: "12", target: "https://origins27.com/" }),
    ]) {
      storage.setItem(DEPART_KEY, kept);
      expect(readDeparture(storage), kept).toBeNull();
    }
    storage.setItem(DEPART_KEY, JSON.stringify({ at: 1, target: "https://piege.example/" }));
    expect(readDeparture(storage)).toBeNull();
  });

  it("l'arrivée se relit telle quelle, avec ou sans code, et s'efface", () => {
    const storage = memory();
    expect(readArrival(storage)).toBeNull();
    const arrival = { device: CODE, from: "origins-27.pages.dev", code: null };
    writeArrival(storage, arrival);
    expect(readArrival(storage)).toEqual(arrival);
    writeArrival(storage, { ...arrival, code: CODE });
    expect(readArrival(storage)?.code).toBe(CODE);
    writeArrival(storage, null);
    expect(readArrival(storage)).toBeNull();
    for (const kept of [
      "{",
      JSON.stringify({ device: "court", from: "origins-27.pages.dev" }),
      JSON.stringify({ device: CODE, from: "piege.example" }),
      JSON.stringify({ device: CODE }),
    ]) {
      storage.setItem(ARRIVAL_KEY, kept);
      expect(readArrival(storage), kept).toBeNull();
    }
    storage.setItem(ARRIVAL_KEY, JSON.stringify({ ...arrival, code: "abîmé" }));
    expect(readArrival(storage)).toEqual(arrival);
  });

  it("le second code d'une arrivée se relit, et s'omet s'il est absent ou abîmé (F-19)", () => {
    const storage = memory();
    const arrival = { device: CODE, from: "origins-27.pages.dev", code: CODE };
    writeArrival(storage, { ...arrival, next: "N".repeat(43) });
    expect(readArrival(storage)).toStrictEqual({ ...arrival, next: "N".repeat(43) });
    for (const next of [undefined, null, 3, "abîmé"]) {
      storage.setItem(ARRIVAL_KEY, JSON.stringify({ ...arrival, next }));
      expect(readArrival(storage)).toStrictEqual(arrival);
    }
  });

  it("un stockage refusé se lit comme vide, sans lever d'erreur", () => {
    expect(readPending(blocked)).toBeNull();
    expect(readDeparture(blocked)).toBeNull();
    expect(readArrival(blocked)).toBeNull();
  });
});

describe("le secret de l'appareil et son empreinte", () => {
  it("base64url sans remplissage", () => {
    expect(toB64url(new Uint8Array([251, 255, 191]))).toBe("-_-_");
    expect(toB64url(new Uint8Array([1]))).toBe("AQ");
  });

  it("l'empreinte est le SHA-256 en base64url, celle que le serveur recalcule", async () => {
    const { digest, secret } = deviceCrypto(globalThis.crypto);
    // SHA-256 de « abc » (FIPS 180-2).
    expect(await digest("abc")).toBe("ungWv48Bz-pBQUDeXa4iI7ADYaOWF3qctBD_YfIAFa0");
    expect(secret()).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(secret()).not.toBe(secret());
  });
});
