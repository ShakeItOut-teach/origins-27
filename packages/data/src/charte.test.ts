import { describe, expect, it } from "vitest";
import { en, enLink, fr, frLink } from "./index";
import { enScience, frScience } from "./i18n/science";

/**
 * La voix de la charte (docs/identite/charte.md, partie 13 ; règle F-14 du cahier F) : chaque
 * texte du jeu, en mots simples, en mode science et au retour d'un lien, en français et en
 * anglais. Un texte qui crie, tutoie ou met un pluriel entre parenthèses ne sort pas.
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

/** Un trou `{n}` n'est pas un mot : on le retire avant de chercher. */
const withoutHoles = (text: string) => text.replace(/\{[^}]*\}/g, " ");

describe("la voix de la charte", () => {
  it("G-32 : jamais de point d'exclamation", () => {
    expect(offenders((text) => text.includes("!"))).toEqual([]);
  });

  it("G-35 : jamais de pluriel entre parenthèses, « gène(s) »", () => {
    expect(offenders((text) => /\p{L}\((s|e|es|x)\)/u.test(text))).toEqual([]);
  });

  it("G-31 : toujours le vouvoiement en français", () => {
    const tutoie = /(?<!\p{L})(tu|toi|ton|ta|tes|te|t’)(?!\p{L})/iu;
    const french = (set: string) => set.startsWith("fr");
    expect(offenders((text) => tutoie.test(withoutHoles(text)), french)).toEqual([]);
  });

  it("G-33 : jamais de capitales écrites pour crier (seuls les sigles)", () => {
    const SIGLES = new Set(["ATP", "ADN", "ARN", "APEX", "CC", "BY"]);
    const shouts = (text: string) =>
      (withoutHoles(text).match(/(?<!\p{L})\p{Lu}{3,}(?!\p{L})/gu) ?? []).some(
        (word) => !SIGLES.has(word) && !/^[IVXLCDM]+$/.test(word),
      );
    expect(offenders(shouts)).toEqual([]);
  });

  it("G-35 : jamais de texte abîmé par un double encodage (« Ã© », « â€“ »)", () => {
    expect(offenders((text) => /Ã[\u0080-¿]|Â[\u0080-¿]|â€|â˜/.test(text))).toEqual([]);
  });
});
