import { describe, expect, it } from "vitest";
import { en, enLink, fr, frLink } from "./index";
import { enScience, frScience } from "./i18n/science";

/**
 * La voix de la charte (docs/identite/charte.md, partie 13 ; règle F-14 du cahier F) : chaque
 * texte du jeu, en mots simples, en mode science et au retour d'un lien, en français et en
 * anglais. Un texte qui crie, tutoie, met un pluriel entre parenthèses ou arrive abîmé ne sort pas.
 */
const ALL: readonly (readonly [string, Readonly<Record<string, string | undefined>>])[] = [
  ["fr", fr],
  ["en", en],
  ["frLink", frLink],
  ["enLink", enLink],
  ["frScience", frScience],
  ["enScience", enScience],
];

/** Les clés (préfixées de leur recueil) dont le texte vérifie `bad`. */
function offenders(bad: (text: string) => boolean, only?: (set: string) => boolean): string[] {
  const found: string[] = [];
  for (const [set, texts] of ALL) {
    if (only !== undefined && !only(set)) continue;
    for (const [key, text] of Object.entries(texts)) {
      if (text !== undefined && bad(text)) found.push(`${set}:${key}`);
    }
  }
  return found;
}

/**
 * Les mots des coulisses (G-32) : une règle de conception, une promesse de l'équipe ou l'annonce
 * de ce qui viendra, que le joueur n'a pas à lire. La liste grandit avec chaque phrase retirée.
 */
const BACKSTAGE =
  /hasard|tirage au sort|viendra avec|viendront avec|pour les plus assidus|rien ne vous empêche|no luck|with no draw|comes? with the server|for the most dedicated|nothing stops you/i;
const backstage = (text: string) => BACKSTAGE.test(text);

/** Un trou `{n}` n'est pas un mot : on le retire avant de chercher. */
const withoutHoles = (text: string) => text.replace(/\{[^}]*\}/g, " ");

/** G-31 : un pronom de la deuxième personne du singulier (« le ton » d'une voix n'en est pas un). */
const TUTOIE =
  /(?<!\p{L})(?:tu|toi|ta|tes|te)(?!\p{L})|(?<!\p{L})(?<!(?:le|du|un|ce|au) )ton(?!\p{L})|(?<!\p{L})t’(?=\p{L})/iu;
const tutoie = (text: string) => TUTOIE.test(withoutHoles(text));

/** G-33 : un mot de trois capitales ou plus qui n'est ni un sigle ni un vrai chiffre romain. */
const SIGLES = new Set(["ATP", "ADN", "ARN", "APEX", "CC", "BY"]);
const ROMAIN = /^M{0,3}(?:CM|CD|D?C{0,3})(?:XC|XL|L?X{0,3})(?:IX|IV|V?I{0,3})$/;
const shouts = (text: string) =>
  (withoutHoles(text).match(/(?<!\p{L})\p{Lu}{3,}(?!\p{L})/gu) ?? []).some(
    (word) => !SIGLES.has(word) && !ROMAIN.test(word),
  );

/**
 * G-35 : un texte en UTF-8 relu comme du Windows-1252 (« é » devient « Ã© », « → » devient
 * « â†’ »). Chaque signe abîmé commence par l'octet de tête relu (« Â », « Ã », « Å », « â »…), suivi d'un signe que le
 * français n'écrit jamais là : un caractère de 0x80 à 0xBF ou l'un des signes de 0x80 à 0x9F
 * de Windows-1252.
 */
const CP1252_HIGH = "€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ";
const DAMAGED = new RegExp(`[ÂÃÄÅÆËâ][\\u0080-\\u00BF${CP1252_HIGH}]`, "u");
const damaged = (text: string) => DAMAGED.test(text);

/**
 * G-35 : la ponctuation française. Une espace insécable (fine ou non), jamais une espace ordinaire,
 * avant « : ; ? ! » et à l'intérieur des guillemets ; des points de suspension en un seul signe.
 */
const INSECABLE = "\\u00a0\\u202f";
const BAD_SPACING = new RegExp(
  `(?<=\\S) [:;?!»]|« |«(?![${INSECABLE}])|(?<![${INSECABLE}])»|\\.\\.\\.`,
  "u",
);
const badSpacing = (text: string) => BAD_SPACING.test(withoutHoles(text));

/** Ramène un mot à ses lettres de base : « Ptérosaure » devient « pterosaure ». */
const plain = (word: string) => word.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

/**
 * G-34 : une lignée a un seul nom par langue, celui de `lineage.*.name`. Un mot qui commence
 * comme ce nom (six lettres) doit être ce nom, au singulier ou au pluriel : « tyrannosaur » n'est
 * pas « Tyrannosaurus ». Pour un nom de plusieurs mots, le premier compte.
 */
function lineageMisnamed(
  names: Readonly<Record<string, string | undefined>>,
): (text: string) => string[] {
  const official = Object.entries(names)
    .filter(([key]) => /^lineage\.\w+\.name$/.test(key))
    .map(([, name]) => plain(name ?? "").split(/\s+/)[0] ?? "");
  return (text) =>
    (withoutHoles(text).match(/\p{L}+/gu) ?? []).filter((word) => {
      const mot = plain(word);
      const name = official.find((n) => mot.startsWith(n.slice(0, 6)));
      return name !== undefined && ![name, `${name}s`, `${name}x`].includes(mot);
    });
}

/** Le décodeur et l'encodeur de la plateforme (`data` n'a pas les types du navigateur). */
const codecs = globalThis as unknown as {
  readonly TextDecoder: new (label: string) => { decode: (bytes: Uint8Array) => string };
  readonly TextEncoder: new () => { encode: (text: string) => Uint8Array };
};

/** Abîme un texte comme le fait un double encodage, pour prouver que le détecteur le voit. */
const damage = (text: string): string =>
  new codecs.TextDecoder("windows-1252").decode(new codecs.TextEncoder().encode(text));

describe("les détecteurs de la voix voient ce qu'ils doivent voir", () => {
  it("le tutoiement, et pas le ton d'une voix", () => {
    for (const bad of [
      "Tu as gagné.",
      "Il t’attaque.",
      "T’es là.",
      "Garde ton sucre.",
      "Te voilà.",
    ]) {
      expect(tutoie(bad), bad).toBe(true);
    }
    for (const good of [
      "Vous avez gagné.",
      "Le ton du naturaliste.",
      "Une tête.",
      "{t} restantes",
    ]) {
      expect(tutoie(good), good).toBe(false);
    }
  });

  it("les capitales qui crient, et pas les sigles ni les chiffres romains", () => {
    for (const bad of ["ATTENTION au prédateur.", "CIVIL", "MILD"])
      expect(shouts(bad), bad).toBe(true);
    for (const good of ["L'ATP de la cellule.", "Planche XIV", "L'APEX", "CC BY 4.0"]) {
      expect(shouts(good), good).toBe(false);
    }
  });

  it("les coulisses, et pas un simple « plus tard »", () => {
    for (const bad of [
      "Aucun hasard : la plus forte gagne.",
      "Les fils viendront avec le serveur.",
      "No luck: the stronger side wins.",
    ])
      expect(backstage(bad)).toBe(true);
    for (const good of [
      "Réessayez plus tard.",
      "Ce que vous gardez pour plus tard.",
      "Try again later.",
    ])
      expect(backstage(good)).toBe(false);
  });

  it("la ponctuation française : espaces insécables, guillemets, points de suspension", () => {
    for (const bad of [
      "Voici : un texte.",
      "Vraiment ?",
      "« Ma partie »",
      "«Ma partie»",
      "Et puis...",
      "Attendez ;",
    ]) {
      expect(badSpacing(bad), bad).toBe(true);
    }
    for (const good of [
      "Voici\u00a0: un texte.",
      "Vraiment\u202f?",
      "«\u00a0Ma partie\u00a0»",
      "Et puis…",
      "Une heure, 10:30, et {n} %.",
    ]) {
      expect(badSpacing(good), good).toBe(false);
    }
  });

  it("le nom d'une lignée qui n'est pas le sien", () => {
    const names = { "lineage.t.name": "Tyrannosaurus", "lineage.p.name": "Ptérosaure" };
    const misnamed = lineageMisnamed(names);
    expect(misnamed("A tyrannosaur, two pterosaurs.")).toEqual(["tyrannosaur", "pterosaurs"]);
    expect(misnamed("Le Tyrannosaurus et deux ptérosaures, un parasite.")).toEqual([]);
  });

  it("le texte abîmé, quel que soit le signe", () => {
    for (const sign of ["é", "É", "×", "→", "’", "★", "✓", "●", "–", "·", "à", "ç", "œ"]) {
      expect(damaged(damage(`Un ${sign} ici`)), sign).toBe(true);
    }
    for (const good of ["Un âge, une tâche, l'âme.", "Ça, c'est réglé.", "Château · Île — œuvre"]) {
      expect(damaged(good), good).toBe(false);
    }
  });
});

describe("la voix de la charte", () => {
  it("G-32 : jamais de point d'exclamation", () => {
    expect(offenders((text) => text.includes("!"))).toEqual([]);
  });

  it("G-32 : jamais un texte des coulisses (« aucun hasard », « viendra avec le serveur »…)", () => {
    expect(offenders(backstage)).toEqual([]);
  });

  it("G-35 : jamais de pluriel entre parenthèses, « gène(s) »", () => {
    expect(offenders((text) => /\p{L}\((s|e|es|x)\)/u.test(text))).toEqual([]);
  });

  it("G-31 : toujours le vouvoiement en français", () => {
    expect(offenders(tutoie, (set) => set.startsWith("fr"))).toEqual([]);
  });

  it("G-33 : jamais de capitales écrites pour crier (seuls les sigles)", () => {
    expect(offenders(shouts)).toEqual([]);
  });

  it("G-35 : jamais de texte abîmé par un double encodage (« Ã© », « â€“ »)", () => {
    expect(offenders(damaged)).toEqual([]);
  });

  it("G-35 : la ponctuation française en français (espaces insécables, « », …)", () => {
    expect(offenders(badSpacing, (set) => set.startsWith("fr"))).toEqual([]);
  });

  it("G-34 : une lignée porte toujours son nom du jeu, en français et en anglais", () => {
    const found: string[] = [];
    for (const [set, texts] of ALL) {
      const names = set.startsWith("fr") ? fr : en;
      const misnamed = lineageMisnamed(names);
      for (const [key, text] of Object.entries(texts)) {
        const words = text === undefined ? [] : misnamed(text);
        if (words.length > 0) found.push(`${set}:${key} (${words.join(", ")})`);
      }
    }
    expect(found).toEqual([]);
  });

  it("G-34 : une cellule fille a un niveau, jamais un rang (ADR 0107), et un organite aussi", () => {
    // Les cellules filles, leur recherche au Réticulum, et la hauteur des organites (« rang » est
    // un doublon de « niveau », charte § 13). Le rang d'un classement reste un rang.
    // Un mot entier : « rangées » n'est pas un rang.
    const RANG = /(?<!\p{L})(rangs?|ranks?)(?!\p{L})/iu;
    const height = (text: string): boolean =>
      /cellules? filles?|daughter cells?|organites?|organelles?/i.test(text) && RANG.test(text);
    const keys = /^(troop\.\w+\.role|ranks\.|chapter\.10\.|advanced\.levels\.)/;
    const found: string[] = [];
    for (const [set, texts] of ALL) {
      for (const [key, text] of Object.entries(texts)) {
        if (text === undefined) continue;
        if (height(text) || (keys.test(key) && RANG.test(text))) {
          found.push(`${set}:${key}`);
        }
      }
    }
    expect(found).toEqual([]);
  });
});

/**
 * La page de présentation (/decouvrir/, /discover/) est fabriquée par `scripts/make-presentation.cjs`
 * à partir des textes du jeu et des siens (charte § 12). On relit ici ce que voit le visiteur.
 */
const node = (
  globalThis as unknown as {
    readonly process: { readonly getBuiltinModule: (name: string) => unknown };
  }
).process;
const { createRequire } = node.getBuiltinModule("node:module") as {
  readonly createRequire: (from: string) => (id: string) => unknown;
};
const { readFileSync } = node.getBuiltinModule("node:fs") as {
  readonly readFileSync: (url: object, encoding: "utf8") => string;
};
/** `data` n'a ni les types du navigateur ni ceux de Node : on nomme ce qu'on emploie. */
const here = (import.meta as unknown as { readonly url: string }).url;
const { URL: Url } = globalThis as unknown as {
  readonly URL: new (path: string, base: string) => object;
};
const presentation = createRequire(here)("../../../scripts/make-presentation.cjs") as {
  readonly COPY: Readonly<Record<"fr" | "en", { readonly path: string }>>;
  readonly page: (lang: "fr" | "en") => string;
};
const LANGS = ["fr", "en"] as const;
const published = (lang: "fr" | "en") =>
  readFileSync(
    new Url(`../../client/public/${presentation.COPY[lang].path}/index.html`, here),
    "utf8",
  );

/** Ce qu'un visiteur lit : le texte hors balises, et le texte des images (`alt`), ligne à ligne. */
function visibleLines(html: string): string[] {
  const alts = [...html.matchAll(/\salt="([^"]*)"/g)].map((match) => match[1] ?? "");
  const text = html
    .replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, "\n")
    .replace(/<[^>]*>/g, "\n");
  return [...text.split("\n"), ...alts]
    .map((line) =>
      line
        .replaceAll("&lt;", "<")
        .replaceAll("&gt;", ">")
        .replaceAll("&quot;", '"')
        .replaceAll("&#39;", "'")
        .replaceAll("&amp;", "&")
        .trim(),
    )
    .filter((line) => line !== "");
}

describe("la page de présentation", () => {
  it("est exactement celle que fabrique son script (on ne la retouche jamais à la main)", () => {
    for (const lang of LANGS) {
      expect(published(lang) === presentation.page(lang), lang).toBe(true);
    }
  });

  it("G-35 : la ponctuation française sur la page française", () => {
    expect(visibleLines(published("fr")).filter(badSpacing)).toEqual([]);
  });

  it("G-34 : chaque lignée y porte son nom du jeu, en français et en anglais", () => {
    for (const lang of LANGS) {
      const misnamed = lineageMisnamed(lang === "fr" ? fr : en);
      // Le nom savant de chaque planche (« Tyrannosaurus rex ») est du latin, pas un nom du jeu.
      const html = published(lang).replace(/<div class="latin">[^<]*<\/div>/g, "");
      expect(visibleLines(html).flatMap(misnamed), lang).toEqual([]);
    }
  });
});
