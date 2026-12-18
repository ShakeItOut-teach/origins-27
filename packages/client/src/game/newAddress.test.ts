import { describe, expect, it } from "vitest";
import {
  FORMER_ORIGIN,
  HOME_ORIGIN,
  MOVE_KEY,
  backUrl,
  codeIn,
  homeUrl,
  isFormerHost,
  readPending,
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
    expect(homeUrl(at("?s=x", "#y"), "", `demenagement=${CODE}`)).toBe(
      `https://origins27.com/?s=x#demenagement=${CODE}`,
    );
    expect(homeUrl(at("", `#demenagement-annule=${CODE}`), "")).toBe("https://origins27.com/");
  });

  it("le retour vers l'ancienne adresse rapporte le code annulé", () => {
    expect(backUrl(CODE)).toBe(`${FORMER_ORIGIN}/#demenagement-annule=${CODE}`);
  });
});

describe("le déménagement gardé par l'ancienne adresse", () => {
  it("se relit tel quel", () => {
    const storage = memory();
    const pending = { code: CODE, session: { access: "A1", refresh: "R1" } };
    writePending(storage, pending);
    expect(readPending(storage)).toEqual(pending);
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
