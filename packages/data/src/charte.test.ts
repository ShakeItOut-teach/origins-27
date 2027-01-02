import { describe, expect, it } from "vitest";
import { en, fr } from "./index";
import { TEXT_SETS } from "./texts.fixture";

/**
 * La voix de la charte (docs/identite/charte.md, partie 13 ; règle F-14 du cahier F) : chaque
 * texte du jeu, en mots simples, en mode science et au retour d'un lien, en français et en
 * anglais. Un texte qui crie, tutoie, met un pluriel entre parenthèses ou arrive abîmé ne sort pas.
 */

/** Les clés (préfixées de leur recueil) dont le texte vérifie `bad`. */
function offenders(bad: (text: string) => boolean, only?: (set: string) => boolean): string[] {
  const found: string[] = [];
  for (const [set, texts] of TEXT_SETS) {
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
  /hasard|tirage au sort|viendra avec|viendront avec|pour les plus assidus|rien ne vous empêche|no luck|with no draw|comes? with the server|for the most dedicated|nothing stops you|ne s[’']achètent|never sold/i;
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
 * G-35 : la ponctuation française. Une espace insécable (fine ou non), jamais une espace ordinaire
 * ni rien, avant « : ; ? ! » et à l'intérieur des guillemets ; des points de suspension en un seul
 * signe. Un deux-points entre deux chiffres (une heure, « 10:30 ») ou dans une adresse (« https:// »)
 * n'est pas de la ponctuation. Un trou `{n}` compte comme un mot : « {n} : » se lit « mot : ».
 */
const INSECABLE = "\\u00a0\\u202f";
const BAD_SPACING = new RegExp(
  [
    "(?<=\\S) [:;?!»]",
    "(?<=[\\p{L}\\p{N})»%])[;?!]",
    "(?<=[\\p{L})»%])[:](?!//)",
    "(?<=\\p{N}):(?!\\p{N})",
    "« ",
    `«(?![${INSECABLE}])`,
    `(?<![${INSECABLE}])»`,
    "\\.\\.\\.",
  ].join("|"),
  "u",
);
const badSpacing = (text: string) => BAD_SPACING.test(text.replace(/\{[^}]*\}/g, "x"));

const LOOSE_COUNT = / \/|\/ /u;
const looseCount = (text: string) => LOOSE_COUNT.test(text);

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
      "Vraiment?",
      "Attention!",
      "Voici; puis",
      "Note: ceci",
      "{n}: le reste",
      "« Ma partie »!",
    ]) {
      expect(badSpacing(bad), bad).toBe(true);
    }
    for (const good of [
      "Voici\u00a0: un texte.",
      "Vraiment\u202f?",
      "«\u00a0Ma partie\u00a0»",
      "Et puis…",
      "Une heure, 10:30, et {n} %.",
      "Le site https://origins27.com est ouvert.",
      "{n}\u00a0: le reste",
    ]) {
      expect(badSpacing(good), good).toBe(false);
    }
  });

  it("un compte que la fin de la ligne peut couper", () => {
    for (const bad of ["{n} / {m}", "/ {n}", "−{n} / h", "{n}\u00a0/ {m}", "{n} /\u00a0{m}"]) {
      expect(looseCount(bad), bad).toBe(true);
    }
    for (const good of ["{n}\u00a0/\u00a0{m}", "{n}/{m}", "−{n}\u00a0/\u00a0h", "https://o.com"]) {
      expect(looseCount(good), good).toBe(false);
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

  it("G-14 : jamais un bouton « OK », « Valider » ou « Cliquez ici »", () => {
    expect(offenders((text) => /^(OK|Valider|Cliquez ici|Click here)$/.test(text))).toEqual([]);
    expect(en["action.setNight"]).not.toBe("Confirm");
  });

  it("G-32 : jamais un texte des coulisses (« aucun hasard », « viendra avec le serveur »…)", () => {
    expect(offenders(backstage)).toEqual([]);
  });

  it("G-35 : jamais de pluriel entre parenthèses, « gène(s) »", () => {
    expect(offenders((text) => /\p{L}\((s|e|es|x)\)/u.test(text))).toEqual([]);
  });

  it("G-31 : toujours le vouvoiement en français (sauf « Je te suis », que le joueur dit au guide)", () => {
    expect(offenders(tutoie, (set) => set.startsWith("fr"))).toEqual([
      "fr:welcome.follow",
      "frGuard:gesture.welcomeFollow",
    ]);
    expect(fr["welcome.follow"]).toBe("Je te suis");
  });

  it("G-33 : jamais de capitales écrites pour crier (seuls les sigles, et « THE » dans l'accroche de l'arrivée)", () => {
    expect(offenders(shouts)).toEqual(["en:arrival.pitchStrongest"]);
    expect(shouts(en["arrival.pitchStrongest"].replace("*THE*", ""))).toBe(false);
  });

  it("G-35 : jamais de texte abîmé par un double encodage (« Ã© », « â€“ »)", () => {
    expect(offenders(damaged)).toEqual([]);
  });

  it("G-35 : la ponctuation française en français (espaces insécables, « », …)", () => {
    expect(offenders(badSpacing, (set) => set.startsWith("fr"))).toEqual([]);
  });

  it("G-35 : un compte reste sur une ligne (« 2 / 2 », « 3 / h »), en français et en anglais", () => {
    expect(offenders(looseCount)).toEqual([]);
  });

  it("G-34 : une lignée porte toujours son nom du jeu, en français et en anglais", () => {
    const found: string[] = [];
    for (const [set, texts] of TEXT_SETS) {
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
    for (const [set, texts] of TEXT_SETS) {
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

describe("G-14 : un verbe sur chaque bouton", () => {
  it("G-14 : les boutons du guide et de la Paroi disent ce qu'ils font", () => {
    const buttons = ["guide.tipNext", "guard.best", "guide.endOk"];
    const verbs = { fr: /^(Lire|Choisir|Jouer) /, en: /^(Read|Pick|Play) / };
    const said = TEXT_SETS.flatMap(([set, texts]) =>
      Object.entries(texts)
        .filter(([key]) => buttons.includes(key))
        .map(([key, text]) => {
          const isVerb = verbs[set.startsWith("fr") ? "fr" : "en"].test(text ?? "");
          return `${key} ${isVerb ? "dit l'action" : `: ${text ?? ""}`}`;
        }),
    );
    const told = buttons.map((key) => `${key} dit l'action`);
    expect(said.sort()).toEqual([...told, ...told].sort());
  });
});

const BANNED_FR =
  /(?<!\p{L})(expéditions?|sorties?|améliorations?|constructions?|bâtiments?|soldats?|troupes?|armées?|unités?|raids?|matériaux|caisses?|loot|farm(?:er)?|upgrades?|level|e-mail|mail|joueurs?|voisins?|paliers?)(?!\p{L})/iu;
const BANNED_EN =
  /(?<!\p{L})(expeditions?|outings?|troops?|soldiers?|army|armies|units?|buildings|raids?|materials|loot|crates?|players?|neighbou?rs?|e-mail)(?!\p{L})/iu;
const isChecked = (key: string): boolean =>
  /^(quest|tuto|know|cut|map|ranking|contest|points|update|guide)\./.test(key);

describe("G-34 : les mots du jeu dans les tâches, la carte, les classements et les nouveautés", () => {
  it("les tâches, leurs « À savoir », la carte, les classements et les nouveautés n'emploient aucun mot banni, en français et en anglais", () => {
    const found: string[] = [];
    for (const [set, texts] of TEXT_SETS) {
      const banned = set.startsWith("fr") ? BANNED_FR : BANNED_EN;
      for (const [key, text] of Object.entries(texts)) {
        const word = text === undefined || !isChecked(key) ? null : banned.exec(withoutHoles(text));
        if (word !== null) found.push(`${set}:${key} (${word[1] ?? ""})`);
      }
    }
    expect(found).toEqual([]);
  });

  it("le contrôle reconnaît un mot banni, et laisse passer les mots du jeu", () => {
    expect(BANNED_FR.test("Ramenez 4 expéditions")).toBe(true);
    expect(BANNED_FR.test("Constructions ou améliorations à terminer")).toBe(true);
    expect(BANNED_EN.test("Bring back 4 expeditions")).toBe(true);
    expect(BANNED_FR.test("Ramenez 4 récoltes. Chantiers à terminer : 2.")).toBe(false);
    expect(BANNED_EN.test("Bring back 4 harvests. Worksites to finish: 2.")).toBe(false);
  });

  it("aucune quête, aucun but de tuto ne parle de la goutte", () => {
    const found = TEXT_SETS.flatMap(([set, texts]) =>
      Object.entries(texts)
        .filter(([key]) => /^(quest|tuto)\./.test(key))
        .filter(([, text]) => text !== undefined && /\b(goutte|drop)\b/i.test(text))
        .map(([key]) => `${set}:${key}`),
    );
    expect(found).toEqual([]);
  });
});
