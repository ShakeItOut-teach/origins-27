import { BALANCE, SEASON_DAYS } from "@o27/data";
import { describe, expect, it } from "vitest";
import {
  FILM_FILES,
  FILM_STEPS,
  FILM_TITLES,
  filmFit,
  filmGoal,
  filmMomentAt,
  filmPromises,
  filmStepAt,
  filmSteps,
  filmTitleAt,
} from "./arrivalFilm";

const node = (
  globalThis as unknown as {
    readonly process: { readonly getBuiltinModule: (name: string) => unknown };
  }
).process;
const { readFileSync, readdirSync } = node.getBuiltinModule("node:fs") as {
  readonly readFileSync: (url: URL) => Uint8Array;
  readonly readdirSync: (url: URL) => string[];
};
const { createHash } = node.getBuiltinModule("node:crypto") as {
  readonly createHash: (name: "sha256") => {
    readonly update: (bytes: Uint8Array) => { readonly digest: (as: "hex") => string };
  };
};
const PUBLIC = new URL("../../public/", import.meta.url);
const LANGS = ["fr", "en"] as const;

function filmSeconds(): number {
  const bytes = readFileSync(new URL(`.${FILM_FILES.film}`, PUBLIC));
  const at = String.fromCharCode(...bytes.slice(0, 128)).indexOf("mvhd");
  const view = new DataView(bytes.buffer, bytes.byteOffset);
  return view.getUint32(at + 20) / view.getUint32(at + 16);
}

const moments = [...FILM_STEPS, ...FILM_TITLES];

describe("les fichiers du film (ADR 0184)", () => {
  it.each(Object.values(FILM_FILES))(
    "%s porte dans son nom l'empreinte de son contenu : refait, il change de nom",
    (path) => {
      const bytes = readFileSync(new URL(`.${path}`, PUBLIC));
      const print = createHash("sha256").update(bytes).digest("hex");
      expect(path).toContain(`-${print.slice(0, 8)}.`);
    },
  );

  it("aucun fichier oublié d'un film d'avant", () => {
    expect(
      readdirSync(new URL("film/", PUBLIC))
        .map((name) => `/film/${name}`)
        .sort(),
    ).toEqual(Object.values(FILM_FILES).sort());
  });

  it("l'index est en tête : la lecture part sans attendre tout le film", () => {
    const head = readFileSync(new URL(`.${FILM_FILES.film}`, PUBLIC)).slice(0, 64);
    expect(String.fromCharCode(...head)).toContain("moov");
  });
});

describe("les textes du film et leurs instants", () => {
  it("se suivent sans se couvrir, tous dans la durée du film, le temps d'être lus", () => {
    let end = 0;
    for (const { from, to } of moments) {
      expect(from).toBeGreaterThan(end);
      expect(to - from).toBeGreaterThan(2.5);
      end = to;
    }
    expect(end).toBeLessThan(filmSeconds());
  });

  it("chaque instant trouve son texte ; entre deux, rien", () => {
    expect(filmMomentAt(0)).toBeNull();
    moments.forEach(({ from, to }, index) => {
      expect(filmMomentAt(from)).toBe(index);
      expect(filmMomentAt(to - 0.01)).toBe(index);
      expect(filmMomentAt(to)).toBeNull();
    });
    expect(filmMomentAt(filmSeconds())).toBeNull();
  });

  it.each(LANGS)("en %s, chaque ligne d'un gros titre a sa taille", (lang) => {
    FILM_TITLES.forEach((title, index) => {
      const lines = filmTitleAt(lang, FILM_STEPS.length + index);
      expect(lines).toHaveLength(title.sizes[lang].length);
      for (const { text, size } of lines) {
        expect(text).not.toMatch(/[{}|\n]/u);
        expect(size).toBeGreaterThan(0);
      }
    });
  });

  it("un gros titre plus large que le film est réduit, un titre qui tient garde sa taille", () => {
    expect(filmFit(653, 720)).toBe(1);
    expect(filmFit(796, 720) * 796).toBeCloseTo(720 * 0.94);
  });

  it("une étape est une étape, un titre est un titre", () => {
    expect(filmStepAt("fr", 3)).toEqual({
      rank: "4\u00A0/\u00A06",
      text: "Renforcez votre héros",
    });
    expect(filmTitleAt("fr", 3)).toEqual([]);
    expect(filmStepAt("fr", FILM_STEPS.length)).toBeNull();
    expect(filmTitleAt("fr", FILM_STEPS.length)).toEqual([{ text: "Gratuit", size: 190 }]);
    expect([filmStepAt("fr", null), filmTitleAt("fr", null)]).toEqual([null, []]);
  });

  it("la phrase entière dit les jours et les places du monde, lus dans les données", () => {
    const others = String(BALANCE.world.organisms - 1);
    expect(filmGoal("fr")).toEqual([
      "Collectionnez et évoluez",
      "pour devenir l’APEX",
      `en ${String(SEASON_DAYS)} jours`,
      `parmi les ${others} autres`,
    ]);
    expect(filmGoal("en").join(" ")).toBe(
      `Collect and evolve to become the APEX in ${String(SEASON_DAYS)} days among the ${others} others`,
    );
  });

  it("les six étapes et les trois promesses se lisent sans le film", () => {
    expect(filmSteps("en").map(({ text }) => text)).toEqual([
      "Build your base",
      "Harvest",
      "Raise an army",
      "Strengthen your hero",
      "Rule your zone",
      "Rule the world",
    ]);
    expect(filmPromises("fr")).toEqual(["Gratuit", "Sans pay to win", "Protection de vos nuits"]);
  });
});
