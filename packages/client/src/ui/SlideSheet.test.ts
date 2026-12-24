/*
 * Les feuilles de la lame, lues et calculées comme le navigateur le ferait : une lame cachée ne
 * bouge plus (F-16), et les pastilles ne touchent jamais un voisin (T1-322, F-10, ADR 0152).
 */
import { ORGANELLE_IDS } from "@o27/data";
import { describe, expect, it } from "vitest";
import {
  CORE_CROWDING,
  SLIDE_SIZE,
  SPOTS,
  crowding,
  edgeSpot,
  isBeside,
} from "../game/slideLayout";
import type { Spot } from "../game/slideLayout";
import { translate } from "../game/text";
import { declared, spaced } from "../game/sheetRules";

/** Des nombres liés par +, - et * (sans parenthèse), calculés comme `calc()` le ferait. */
function flat(text: string): number {
  const tokens = text.match(/[\d.]+|[+*-]/g) ?? [];
  let at = 0;
  const factor = (): number => {
    const token = tokens[at];
    at += 1;
    return token === "-" ? -factor() : Number(token);
  };
  const term = (): number => {
    let value = factor();
    while (tokens[at] === "*") {
      at += 1;
      value *= factor();
    }
    return value;
  };
  let total = term();
  while (tokens[at] === "+" || tokens[at] === "-") {
    const sign = tokens[at] === "-" ? -1 : 1;
    at += 1;
    total += sign * term();
  }
  return total;
}

/** Une formule de feuille faite de `calc()`, de `clamp()`, de parenthèses et de nombres, calculée. */
function solve(formula: string): number {
  let text = formula;
  const inner = /(clamp|calc)?\(([^()]*)\)/;
  for (let found = inner.exec(text); found !== null; found = inner.exec(text)) {
    const [low = 0, value = 0, high = 0] = (found[2] ?? "").split(",").map(flat);
    text = text.replace(
      found[0],
      String(found[1] === "clamp" ? Math.min(high, Math.max(low, value)) : low),
    );
  }
  return flat(text);
}

/** Les feuilles telles qu'elles sont écrites (le client n'a pas les types de Node). */
const disk = (
  globalThis as unknown as {
    process: {
      getBuiltinModule: (name: "node:fs") => {
        readFileSync: (path: URL, encoding: "utf8") => string;
      };
    };
  }
).process.getBuiltinModule("node:fs");
const sheet = (name: string): string =>
  disk.readFileSync(new URL(`./${name}`, import.meta.url), "utf8");

describe("une lame cachée ne bouge plus (règle F-16)", () => {
  it("ailleurs, les organites et l'anneau du prochain pas s'arrêtent", () => {
    expect(
      declared(
        sheet("Slide.css"),
        ".slide.is-away .slide-organelle *, .slide.is-away .slide-organelle::before",
        "animation-play-state",
      ),
    ).toBe("paused");
  });

  it("la cellule en petit : l'anneau du Noyau caché s'arrête aussi", () => {
    expect(
      declared(sheet("CellSlots.css"), ".lens.is-aside .cell-core::before", "animation-play-state"),
    ).toBe("paused");
  });

  it("le contour du focus est celui de la charte, jamais redéfini par une feuille de la Cellule", () => {
    for (const name of [
      "CellSlots.css",
      "SlideLayer.css",
      "BuildQueue.css",
      "SlideTools.css",
      "NextStep.css",
    ]) {
      expect(sheet(name), name).not.toContain(":focus-visible");
    }
  });

  it("l'anneau du prochain pas reste dans la case de l'organite visé (F-10)", () => {
    expect(declared(sheet("SlotMarks.css"), ".slot-aimed::before", "inset")).toBe("0");
  });

  it("en chantier, le minuteur se range selon le côté où sont les voisins (T1-322, F-10)", () => {
    const css = sheet("SlideLayer.css");
    // La formule de la feuille, calculée pour une case : 1 ou 0. La rangée du bas (`--low`) vient
    // de la classe `is-low` que le rendu pose sur la case.
    const read = (name: string, spot: { col: number; row: number }): number => {
      const formula = new RegExp(`${name}: ([^;]+);`).exec(css)?.[1] ?? "";
      const plain = formula
        .replace(/var\(--slide-last\)/g, String(SLIDE_SIZE - 1))
        .replace(/var\(--row\)/g, String(spot.row))
        .replace(/var\(--col\)/g, String(spot.col))
        .replace(/var\(--low\)/g, spot.row === SLIDE_SIZE - 1 ? "1" : "0")
        .replace(/var\((--[\w-]+)\)/g, (_, inner: string) => String(read(inner, spot)));
      return solve(plain);
    };
    for (const spot of SPOTS) {
      const onRow = spot.row === 0 || spot.row === SLIDE_SIZE - 1;
      const onRight = spot.col === SLIDE_SIZE - 1;
      const where = JSON.stringify(spot);
      // Voisins à gauche et à droite sur une rangée, dessus et dessous sur une colonne de côté.
      expect(read("--on-row", spot), where).toBe(onRow ? 1 : 0);
      expect(read("--on-right", spot), where).toBe(onRight ? 1 : 0);
      // La cellule est à droite de la colonne de gauche, à gauche de celle de droite.
      expect(read("--inward", spot), where).toBe(onRight ? -1 : 1);
      // Aux deux coins du haut, un voisin à côté et un dessous : le minuteur passe en biais.
      const topCorner = spot.row === 0 && (spot.col === 0 || onRight);
      expect(read("--top-corner", spot), where).toBe(topCorner ? 1 : 0);
    }
    // Sur une rangée, le minuteur passe à cheval sous la case ; sur une colonne, en bas de sa case,
    // sous la file (la place exacte est calculée plus bas, case par case).
    expect(declared(css, ".slide-timer", "translate")).toMatch(/calc\(var\(--on-row\) \* 50%\)$/);
    // Le nom de l'organite visé en chantier passe sous ce débord (la moitié de la pastille).
    expect(declared(css, ".slide-organelle.is-building .slide-aim", "top")).toMatch(
      /^calc\(100% \+ var\(--font-size-1\) \/ 2 \+ var\(--space-2\)/,
    );
  });

  it("les couches de la lame sont des jetons, jamais un chiffre (F-08)", () => {
    expect(sheet("SlideLayer.css")).not.toMatch(/z-index:\s*\d/);
  });
});

/** Les jetons de la charte (theme/tokens.css), en pixels : un jeton qui change change les boîtes. */
const TOKENS = sheet("../theme/tokens.css");
function tokenPx(name: string): number {
  const found = /^([\d.]+)px$/.exec(declared(TOKENS, ":root", name) ?? "");
  if (found === null) throw new Error(`${name} : pas une longueur en pixels dans tokens.css`);
  return Number(found[1]);
}

/*
 * Les tailles de case essayées, mesurées dans le navigateur le 22/12/2026 pendant un chantier du
 * Noyau, au palier 9 : 40 px, celle des essais ; 47 px, au téléphone de 375 × 812 (ADR 0152) ;
 * 55 px, à l'ordinateur de 1280 × 800 ; 82 px, à la tablette de 768 × 1024, la plus grande. Les
 * pastilles gardent leur taille en pixels, la case suit l'écran. Sous 40 px (31 px au téléphone de
 * 375 × 667), les pastilles se touchent : c'est dit dans game/slideLayout.ts et dans l'ADR 0152.
 */
const MEASURED_CASES = [40, 47, 55, 82] as const;
/*
 * Les listes de séparation sont écrites pour une case de 40 px. Plus grande, l'eau s'élargit :
 * `crowding` sépare encore juste ce qui toucherait jusqu'à 55 px, `CORE_CROWDING` à 40 px
 * seulement. Au-delà, une pastille se sépare parfois sans toucher : jamais un chevauchement. Les
 * voisins séparés sans toucher, mesurés à chaque taille : un changement d'une liste, dans un sens
 * ou dans l'autre, fait échouer l'essai (dans l'un, une pastille touche ; dans l'autre, celle-ci
 * change).
 */
/** Une case, colonne puis rangée. */
const cell = (spot: Spot): string => `${String(spot.col)},${String(spot.row)}`;
/** La pastille d'un chantier, puis la case voisine dont la file la sépare sans la toucher. */
const LOOSE: Readonly<Record<number, readonly string[]>> = {
  40: [],
  47: [],
  55: [],
  82: [
    "2,0 / 0,1",
    "3,0 / 5,1",
    "4,5 / 5,4",
    "4,5 / 5,5",
    "3,5 / 5,4",
    "3,5 / 5,5",
    "2,5 / 0,4",
    "2,5 / 0,5",
    "1,5 / 0,4",
    "1,5 / 0,5",
  ],
};
/** Les cases dont la file sépare la pastille du Noyau sans la toucher. */
const CORE_ALL = ["0,4", "5,4", "0,5", "5,5"];
const CORE_LOOSE: Readonly<Record<number, readonly string[]>> = {
  40: [],
  47: CORE_ALL,
  55: CORE_ALL,
  82: CORE_ALL,
};

/**
 * La file sur la lame (T1-322, F-10), calculée par les formules de la feuille, pour une case de la
 * lame (`CASE`) : la pastille de file (le bord, l'icône de 20 px, un chiffre de Plex Mono à 12 px,
 * la marge de droite), le niveau détouré de deux chiffres en Plex Mono à 13 px, le minuteur
 * « 12 min ».
 */
describe.each(MEASURED_CASES)(
  "la file sur la lame ne touche jamais un voisin, case de %i px (T1-322, F-10)",
  (CASE) => {
    const SPACE: Readonly<Record<string, number>> = Object.fromEntries(
      [1, 2, 3, 4, 5, 6].map((n) => [String(n), tokenPx(`--space-${String(n)}`)]),
    );
    const STEP = tokenPx("--space-1");
    const MARGIN = tokenPx("--space-2");
    const DIGIT = tokenPx("--font-size-1") * 0.6;
    const QUEUE = { w: 1 + 20 + DIGIT + STEP + 1, h: 22 };
    const TIMER = { w: 1 + STEP + 6 * DIGIT + STEP + 1, h: 14 };
    const LEVEL = { w: 2 * tokenPx("--font-size-2") * 0.6, h: tokenPx("--font-size-2") };
    const css = sheet("SlideLayer.css");
    type Box = readonly [number, number, number, number];

    /** Une propriété d'une règle de la feuille, dans le premier bloc de ce sélecteur qui la porte. */
    const rule = (selector: string, name: string): string => {
      const blocks = css.matchAll(
        new RegExp(`(?:^|\\n)${selector.replace(/[.()]/g, "\\$&")} \\{([^}]*)\\}`, "g"),
      );
      for (const block of blocks) {
        const found = new RegExp(`(?:^|[\\s;])${name}: ([^;]+);`).exec(block[1] ?? "");
        if (found !== null) return found[1] ?? "";
      }
      return "";
    };
    /** Les variables que les classes du rendu posent pour une case. */
    const placed = (spot: Spot): Readonly<Record<string, number>> => ({
      low: spot.row === SLIDE_SIZE - 1 ? 1 : 0,
      beside: isBeside(spot) ? 1 : 0,
    });

    it("les classes du rendu posent la rangée du bas et le voisin du dessus ; ailleurs, 0", () => {
      expect(rule(".slide-organelle", "--low")).toBe("0");
      expect(rule(".slide-organelle", "--beside")).toBe("0");
      expect(rule(".slide-organelle.is-low", "--low")).toBe("1");
      expect(rule(".slide-organelle.is-beside", "--beside")).toBe("1");
    });
    /**
     * Une formule calculée pour une case : `%` est la case (ou la pastille, pour `translate`) ;
     * `given` impose la valeur de variables posées par le rendu (`--edge`). `--low` et `--beside`
     * viennent des classes que le rendu pose pour la case (`is-low`, `is-beside`).
     */
    const value = (
      formula: string,
      spot: Spot,
      percent: number,
      given: Readonly<Record<string, number>> = {},
    ): number => {
      let text = formula;
      for (let round = 0; round < 6 && text.includes("var("); round++) {
        text = text.replace(/var\(--([\w-]+)\)/g, (_, name: string) => {
          const fixed = given[name] ?? placed(spot)[name];
          if (fixed !== undefined) return String(fixed);
          if (name === "row") return String(spot.row);
          if (name === "col") return String(spot.col);
          if (name === "slide-size") return String(SLIDE_SIZE);
          if (name.startsWith("space-")) return String(SPACE[name.slice(6)] ?? Number.NaN);
          if (name.startsWith("font-size-")) return String(tokenPx(`--${name}`));
          return `(${new RegExp(`--${name}: ([^;]+);`).exec(css)?.[1] ?? "NaN"})`;
        });
      }
      return solve(
        text.replace(/([\d.]+)%/g, (_, n: string) => String((Number(n) * percent) / 100)),
      );
    };
    /** Les deux valeurs de `translate`, séparées hors des parenthèses (la seconde vaut 0 si absente). */
    const translateOf = (formula: string): [string, string] => {
      const [x = formula, y = "0"] = spaced(formula);
      return [x, y];
    };
    const queue = (spot: Spot, building: boolean): Box => {
      const pick = (name: string): string =>
        (building ? rule(".slide-organelle.is-building .slide-queued", name) : "") ||
        rule(".slide-queued", name);
      const [dx] = translateOf(pick("translate"));
      const x = value(pick("left"), spot, CASE) + value(dx, spot, QUEUE.w);
      const y = value(pick("top"), spot, CASE);
      return [x, y, x + QUEUE.w, y + QUEUE.h];
    };
    const timer = (spot: Spot): Box => {
      const [dx, dy] = translateOf(rule(".slide-timer", "translate"));
      const x = value(rule(".slide-timer", "left"), spot, CASE) + value(dx, spot, TIMER.w);
      const y =
        CASE -
        value(rule(".slide-timer", "bottom"), spot, CASE) -
        TIMER.h +
        value(dy, spot, TIMER.h);
      return [x, y, x + TIMER.w, y + TIMER.h];
    };
    /** Le niveau, détouré, posé sur l'organite (propriétaire, 21/12/2026, ADR 0152, décision 13). */
    const levelAt = (): Box => {
      const right = value(rule(".slide-level", "right"), { col: 0, row: 0 }, CASE);
      const bottom = value(rule(".slide-level", "bottom"), { col: 0, row: 0 }, CASE);
      return [CASE - right - LEVEL.w, CASE - bottom - LEVEL.h, CASE - right, CASE - bottom];
    };
    const level = levelAt();
    const moved = (box: Box, spot: Spot): Box => [
      box[0] + spot.col * CASE,
      box[1] + spot.row * CASE,
      box[2] + spot.col * CASE,
      box[3] + spot.row * CASE,
    ];
    /** L'écart entre deux rectangles ; négatif s'ils se chevauchent. */
    const apart = (a: Box, b: Box): number =>
      Math.max(a[0] - b[2], b[0] - a[2], a[1] - b[3], b[1] - a[3]);
    /**
     * L'écart entre une pastille et l'anneau d'une case : aux bouts ronds par défaut, ou aux coins
     * arrondis de ce rayon.
     */
    const fromRing = (box: Box, spot: Spot, round = (box[3] - box[1]) / 2): number => {
      const cx = (spot.col + 0.5) * CASE;
      const cy = (spot.row + 0.5) * CASE;
      const x = Math.max(box[0] + round, Math.min(cx, box[2] - round));
      const y = Math.max(box[1] + round, Math.min(cy, box[3] - round));
      return Math.hypot(cx - x, cy - y) - round - CASE / 2;
    };
    /** L'écart entre un rectangle et une pastille aux bouts ronds, posée à plat. */
    const fromPill = (box: Box, pill: Box): number => {
      const r = (pill[3] - pill[1]) / 2;
      const y = (pill[1] + pill[3]) / 2;
      const dx = Math.max(box[0] - (pill[2] - r), pill[0] + r - box[2], 0);
      const dy = Math.max(box[1] - y, y - box[3], 0);
      return Math.hypot(dx, dy) - r;
    };
    const corner = (spot: Spot): boolean =>
      (spot.col === 0 || spot.col === SLIDE_SIZE - 1) &&
      (spot.row === 0 || spot.row === SLIDE_SIZE - 1);
    const bottomCorner = (spot: Spot): boolean =>
      spot.row === SLIDE_SIZE - 1 && (spot.col === 0 || spot.col === SLIDE_SIZE - 1);
    const stacked = (a: Spot, b: Spot): boolean =>
      a.col === b.col &&
      ((bottomCorner(a) && b.row === a.row - 1) || (bottomCorner(b) && a.row === b.row - 1));
    const where = (spot: Spot, building: boolean): string =>
      `${JSON.stringify(spot)} ${building ? "en chantier" : "au repos"}`;

    it("sur chaque case, en chantier ou non : ni l'anneau d'un voisin, ni son niveau, ni le bord de la lame", () => {
      for (const spot of SPOTS)
        for (const building of [true, false]) {
          const box = moved(queue(spot, building), spot);
          expect(box.every(Number.isFinite), where(spot, building)).toBe(true);
          // Le bord de la lame : son champ, et la marge autour.
          expect(box[0], where(spot, building)).toBeGreaterThanOrEqual(-MARGIN);
          expect(box[1], where(spot, building)).toBeGreaterThanOrEqual(-MARGIN);
          expect(box[2], where(spot, building)).toBeLessThanOrEqual(SLIDE_SIZE * CASE + MARGIN);
          expect(box[3], where(spot, building)).toBeLessThanOrEqual(SLIDE_SIZE * CASE + MARGIN);
          // Son niveau au repos, son minuteur en chantier : un cran d'écart.
          const own = moved(building ? timer(spot) : level, spot);
          expect(apart(box, own), where(spot, building)).toBeGreaterThanOrEqual(STEP);
          for (const other of SPOTS) {
            if (other === spot) continue;
            const also = `${where(spot, building)} / ${JSON.stringify(other)}`;
            expect(fromRing(box, other), also).toBeGreaterThanOrEqual(2);
            expect(apart(box, moved(level, other)), also).toBeGreaterThanOrEqual(2);
            // La file d'un voisin, au repos : aucune pastille n'en couvre une autre. Seule exception
            // connue : à un coin du bas, la file n'a d'eau qu'en biais, là où se pose celle de la case
            // du dessus ; elles ne se croisent que si toutes deux attendent.
            if (stacked(spot, other)) continue;
            expect(apart(box, moved(queue(other, false), other)), also).toBeGreaterThanOrEqual(2);
          }
        }
    });

    it("la pastille d'attente ne couvre ni la file, ni le minuteur, ni le niveau", () => {
      const SIZE = 18;
      expect(sheet("WaitBadge.css")).toContain(`height: ${String(SIZE)}px;`);
      const aside = ".slide-organelle:not(.is-beside):has(> .slide-queued) .on-slot";
      const top = Number.parseFloat(rule(aside, "top"));
      const left = Number.parseFloat(rule(aside, "left"));
      const rest: Box = [CASE - SIZE, 0, CASE, SIZE];
      const shifted: Box = [left, top, left + SIZE, top + SIZE];
      for (const spot of SPOTS) {
        const box = isBeside(spot) ? rest : shifted;
        for (const [name, other] of Object.entries({
          "sa file": queue(spot, false),
          "sa file, en chantier": queue(spot, true),
          "son minuteur": timer(spot),
          "son niveau": level,
        }))
          expect(apart(box, other), `${JSON.stringify(spot)}, ${name}`).toBeGreaterThanOrEqual(0);
      }
      expect(apart(rest, level)).toBeGreaterThanOrEqual(0);
    });

    it("au repos, elle ne touche pas le minuteur d'un voisin en chantier, hors des coins", () => {
      for (const spot of SPOTS)
        for (const other of SPOTS) {
          if (other === spot || corner(spot) || corner(other)) continue;
          const box = moved(queue(spot, false), spot);
          expect(
            apart(box, moved(timer(other), other)),
            `${where(spot, false)} / ${JSON.stringify(other)}`,
          ).toBeGreaterThanOrEqual(2);
        }
    });

    it("en chantier, son minuteur ne touche pas l'anneau d'un voisin, ni le bord de la lame", () => {
      for (const spot of SPOTS) {
        const box = moved(timer(spot), spot);
        expect(box[0], JSON.stringify(spot)).toBeGreaterThanOrEqual(-MARGIN);
        expect(box[3], JSON.stringify(spot)).toBeLessThanOrEqual(SLIDE_SIZE * CASE + MARGIN);
        for (const other of SPOTS)
          if (other !== spot)
            expect(
              fromRing(box, other),
              `${JSON.stringify(spot)} / ${JSON.stringify(other)}`,
            ).toBeGreaterThanOrEqual(1);
      }
    });

    it("le niveau, détouré, reste sur son organite, sans toucher un voisin (ADR 0152, décision 13)", () => {
      // Dans sa case, sur le dessin, jamais à cheval sur le bord.
      expect(level[0]).toBeGreaterThanOrEqual(0);
      expect(level[1]).toBeGreaterThanOrEqual(0);
      expect(level[2]).toBeLessThanOrEqual(CASE);
      expect(level[3]).toBeLessThanOrEqual(CASE);
      for (const spot of SPOTS)
        for (const other of SPOTS) {
          if (other === spot) continue;
          const box = moved(level, spot);
          const also = `${JSON.stringify(spot)} / ${JSON.stringify(other)}`;
          expect(fromRing(box, other), also).toBeGreaterThanOrEqual(2);
          // Le minuteur d'un voisin en chantier, aux bouts ronds.
          expect(fromPill(box, moved(timer(other), other)), also).toBeGreaterThanOrEqual(2);
        }
    });

    it("en chantier, sur une colonne de côté, la file et le minuteur laissent le dessin libre", () => {
      for (const spot of SPOTS) {
        if (spot.col !== 0 && spot.col !== SLIDE_SIZE - 1) continue;
        if (corner(spot)) continue;
        const file = moved(queue(spot, true), spot);
        const clock = moved(timer(spot), spot);
        expect(fromRing(file, spot), JSON.stringify(spot)).toBeGreaterThanOrEqual(0);
        expect(fromRing(clock, spot), JSON.stringify(spot)).toBeGreaterThanOrEqual(0);
        // L'une sur l'autre, du côté de la cellule : un cran d'écart, sans se couvrir.
        expect(apart(file, clock), JSON.stringify(spot)).toBeGreaterThanOrEqual(STEP);
      }
    });

    /*
     * En chantier, le minuteur et la file ne font qu'une pastille (propriétaire, 21/12/2026, « Oui »,
     * ADR 0152, décision 15). Sous une rangée, en long : « 12 min », un cran, le point, l'icône de
     * 20 px, le chiffre. À côté d'une colonne, en hauteur : le minuteur dessus, la file dessous, en
     * pilule comme toute pastille (G-45) : ses bouts ronds ont la moitié de son plus petit côté.
     */
    const JOINED_ROW = {
      w: 1 + STEP + 6 * DIGIT + STEP + DIGIT + 20 + DIGIT + STEP + 1,
      h: 22,
      r: 11,
    };
    const SIDE = { w: 1 + STEP + 6 * DIGIT + STEP + 1, h: 1 + STEP + 12 + 20 + 1 };
    const JOINED_SIDE = { ...SIDE, r: Math.min(SIDE.w, SIDE.h) / 2 };
    /**
     * La pastille réunie d'une case ; `edge` vaut 1 quand la case de la colonne de côté qui la
     * borde est occupée (`is-edge`, ui/SlideOrganelle.tsx) : elle s'aligne alors sur le bord de sa case.
     */
    const joined = (spot: Spot, edge = 1): { readonly box: Box; readonly round: number } => {
      const side = isBeside(spot);
      const given = { edge };
      const size = side ? JOINED_SIDE : JOINED_ROW;
      const pick = (name: string): string =>
        (side ? rule(".slide-organelle.is-beside .slide-joined", name) : "") ||
        rule(".slide-joined", name);
      const [dx, dy] = translateOf(pick("translate"));
      const x = value(pick("left"), spot, CASE, given) + value(dx, spot, size.w, given);
      const y = value(pick("top"), spot, CASE, given) + value(dy, spot, size.h, given);
      return { box: moved([x, y, x + size.w, y + size.h], spot), round: size.r };
    };
    const same = (a: Spot, b: Spot): boolean => a.col === b.col && a.row === b.row;

    it("en chantier, minuteur et file réunis : ni un anneau, ni un niveau, ni la file d'un voisin, ni le bord de la lame (ADR 0152, décision 15)", () => {
      for (const spot of SPOTS)
        for (const edge of edgeSpot(spot) === null ? [1] : [0, 1]) {
          const { box, round } = joined(spot, edge);
          const here = `${JSON.stringify(spot)} bord ${String(edge)}`;
          // Sans bord, la case de la colonne de côté est vide : rien à y toucher.
          const empty = edge === 0 ? edgeSpot(spot) : null;
          expect(box.every(Number.isFinite), here).toBe(true);
          expect(box[0], here).toBeGreaterThanOrEqual(-MARGIN);
          expect(box[1], here).toBeGreaterThanOrEqual(-MARGIN);
          expect(box[2], here).toBeLessThanOrEqual(SLIDE_SIZE * CASE + MARGIN);
          expect(box[3], here).toBeLessThanOrEqual(SLIDE_SIZE * CASE + MARGIN);
          // Le dessin de l'organite reste libre.
          expect(fromRing(box, spot, round), here).toBeGreaterThanOrEqual(0);
          for (const other of SPOTS) {
            if (same(other, spot) || (empty !== null && same(other, empty))) continue;
            const also = `${here} / ${JSON.stringify(other)}`;
            expect(fromRing(box, other, round), also).toBeGreaterThanOrEqual(2);
            expect(apart(box, moved(level, other)), also).toBeGreaterThanOrEqual(2);
            // Un voisin dont la file attend là où la pastille se poserait : elle se sépare en deux.
            if (crowding(spot).some((near) => same(near, other))) continue;
            expect(apart(box, moved(queue(other, false), other)), also).toBeGreaterThanOrEqual(2);
          }
        }
    });

    it("sur une rangée, centrée sur son organite, sauf au bout quand la colonne de côté est occupée (propriétaire, 21/12/2026, « Oui »)", () => {
      for (const spot of SPOTS) {
        if (isBeside(spot) || corner(spot)) continue;
        const { box } = joined(spot, 0);
        expect((box[0] + box[2]) / 2, JSON.stringify(spot)).toBeCloseTo((spot.col + 0.5) * CASE);
        // Centrée au bout d'une rangée, elle toucherait l'anneau de la colonne de côté.
        const blocking = edgeSpot(spot);
        if (blocking !== null)
          expect(fromRing(box, blocking, JOINED_ROW.r), JSON.stringify(spot)).toBeLessThan(2);
      }
    });

    it("elle ne se sépare que pour un voisin dont la file la toucherait, sauf ceux mesurés plus grand", () => {
      const loose = SPOTS.flatMap((spot) =>
        crowding(spot)
          .filter((near) => apart(joined(spot).box, moved(queue(near, false), near)) >= 2)
          .map((near) => `${cell(spot)} / ${cell(near)}`),
      );
      expect(loose).toEqual(LOOSE[CASE]);
    });

    /*
     * Le Noyau en chantier : sa pastille (le minuteur seul, ou réuni à la file) se pose sous la
     * cellule, centrée sous lui, dans l'eau au-dessus de la rangée du bas ; son niveau reste au
     * milieu du médaillon (propriétaire, 21/12/2026, « Oui », ADR 0152, décision 15). Le Noyau, un
     * bouton de `--touch` au centre des 4 × 4 cases du milieu (la lentille, `cqw`).
     */
    const TOUCH = tokenPx("--touch");
    const CORE_PILL = ".cell-core-timer, .cell-core-joined";
    const corePill = (wide: number): Box => {
      const cells = sheet("CellSlots.css");
      const top = declared(cells, CORE_PILL, "top") ?? "NaN";
      const lens = (SLIDE_SIZE - 2) * CASE;
      const text = top
        .replace(/var\(--space-(\d)\)/g, (_, n: string) => String(SPACE[n] ?? Number.NaN))
        .replace(/([\d.]+)cqw/g, (_, n: string) => String((Number(n) * lens) / 100))
        .replace(/([\d.]+)%/g, (_, n: string) => String((Number(n) * TOUCH) / 100));
      expect(declared(cells, CORE_PILL, "left")).toBe("50%");
      expect(declared(cells, CORE_PILL, "translate")).toBe("-50% -100%");
      const middle = (SLIDE_SIZE / 2) * CASE;
      const bottom = middle - TOUCH / 2 + solve(text);
      return [middle - wide / 2, bottom - 22, middle + wide / 2, bottom];
    };

    it("le Noyau en chantier : sa pastille sous la cellule, centrée sous lui, sans toucher la rangée du bas ni une pastille voisine", () => {
      for (const [name, wide] of [
        // Le minuteur seul garde ses marges du Noyau : un cran et demi de chaque côté.
        ["minuteur", 1 + 2 * (2 * STEP) + 6 * DIGIT + 1],
        ["réunie", JOINED_ROW.w],
      ] as const) {
        const box = corePill(wide);
        expect(box.every(Number.isFinite), name).toBe(true);
        // Sous la cellule : plus bas que sa membrane, à sa plus grande taille (cell/draw.ts).
        expect(box[1] - (SLIDE_SIZE / 2) * CASE, name).toBeGreaterThanOrEqual(0.277 * 4 * CASE);
        for (const other of SPOTS) {
          const also = `${name} / ${JSON.stringify(other)}`;
          expect(fromRing(box, other), also).toBeGreaterThanOrEqual(2);
          expect(apart(box, moved(level, other)), also).toBeGreaterThanOrEqual(2);
          if (name === "réunie" && CORE_CROWDING.some((near) => same(near, other))) continue;
          expect(apart(box, moved(queue(other, false), other)), also).toBeGreaterThanOrEqual(2);
        }
      }
    });

    it("la pastille du Noyau ne se sépare que pour une file qui la toucherait, sauf celles mesurées plus grand", () => {
      const loose = CORE_CROWDING.filter(
        (near) => apart(corePill(JOINED_ROW.w), moved(queue(near, false), near)) >= 2,
      ).map(cell);
      expect(loose).toEqual(CORE_LOOSE[CASE]);
    });

    /*
     * Le nom visé d'un organite de la rangée du bas, quand une pastille de chantier prend l'eau
     * au-dessus de la rangée (celle du Noyau, ou la pastille réunie d'un organite du bas ; T1-322) :
     * avec la file d'un coin du bas et le bas de la membrane, elles la prennent toute ; le nom
     * passe sous sa case. Sa boîte : le plus long des noms d'organite, en
     * français et en anglais, à 0,6 cadratin la lettre (plus large que le Plex Sans), ses marges et
     * son bord.
     */
    const AIM_CORE =
      ".slide:has(.slide-organelle.is-low.is-joined:not(.is-beside), .cell-core-timer, .cell-core-joined) .slide-organelle.is-low .slide-aim";
    const longest = Math.max(
      ...ORGANELLE_IDS.flatMap((id) =>
        (["fr", "en"] as const).map((lang) => translate(lang, `organelle.${id}.name`).length),
      ),
    );
    const AIM = {
      w: longest * DIGIT + 2 * (SPACE["2"] ?? Number.NaN) + 2,
      h: tokenPx("--font-size-1") + 2 * STEP + 2,
    };
    const aimedLow = (spot: Spot): Box => {
      expect(declared(css, AIM_CORE, "bottom")).toBe("auto");
      expect(declared(css, ".slide-aim", "left")).toBe("50%");
      expect(declared(css, ".slide-aim", "transform")).toBe("translateX(-50%)");
      const y = value(declared(css, AIM_CORE, "top") ?? "NaN", spot, CASE);
      const x = CASE / 2 - AIM.w / 2;
      return moved([x, y, x + AIM.w, y + AIM.h], spot);
    };

    it("une pastille de chantier au-dessus de la rangée du bas : le nom visé d'un organite du bas laisse libres les pastilles, les files, les anneaux et la membrane (T1-322, F-14)", () => {
      for (const spot of SPOTS.filter((one) => one.row === SLIDE_SIZE - 1)) {
        const box = aimedLow(spot);
        const here = JSON.stringify(spot);
        expect(box.every(Number.isFinite), here).toBe(true);
        // Sous la rangée du bas : loin de la membrane et de l'eau du dessus.
        expect(box[1], here).toBeGreaterThanOrEqual(SLIDE_SIZE * CASE + STEP);
        for (const wide of [1 + 2 * (2 * STEP) + 6 * DIGIT + 1, JOINED_ROW.w])
          expect(apart(box, corePill(wide)), here).toBeGreaterThanOrEqual(2);
        // La pastille réunie d'un organite du bas, le sien compris, au bord ou centrée.
        for (const other of SPOTS.filter((one) => one.row === SLIDE_SIZE - 1))
          for (const edge of [0, 1])
            expect(
              apart(box, joined(other, edge).box),
              `${here} / réunie ${JSON.stringify(other)}`,
            ).toBeGreaterThanOrEqual(2);
        for (const other of SPOTS) {
          const also = `${here} / ${JSON.stringify(other)}`;
          expect(fromRing(box, other), also).toBeGreaterThanOrEqual(2);
          expect(apart(box, moved(level, other)), also).toBeGreaterThanOrEqual(2);
          if (!same(other, spot))
            expect(apart(box, moved(queue(other, false), other)), also).toBeGreaterThanOrEqual(2);
        }
      }
    });
  },
);

describe("le niveau sur la lame", () => {
  it("le niveau perd sa pastille : un chiffre détouré, d'un trait net, sans halo (G-06, G-30)", () => {
    const marks = sheet("SlotMarks.css");
    expect(declared(marks, ".slot-mark:not(.slot-mark-level)", "border")).toBe("var(--line)");
    expect(declared(marks, ".slot-mark:not(.slot-mark-level)", "background")).toBe("var(--panel)");
    expect(declared(marks, ".slot-mark-level", "-webkit-text-stroke")).toBe("var(--detour)");
    expect(declared(marks, ".slot-mark-level", "paint-order")).toBe("stroke fill");
    expect(marks).not.toMatch(/text-shadow|drop-shadow|blur/);
  });
});
