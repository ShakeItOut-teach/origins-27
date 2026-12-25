import {
  APEX_LINEAGES,
  FIGURE_IDS,
  HERO_IDS,
  OUTLINE_IDS,
  PLAIN_PORTRAIT,
  PORTRAIT,
  WATER_IDS,
} from "@o27/data";
import type { HeroId, Portrait } from "@o27/data";
import { describe, expect, it } from "vitest";
import {
  applyOrder,
  createPlayer,
  figureGap,
  humanCard,
  outlineGap,
  ranking,
  readCrowd,
  shownPortrait,
  titleLineage,
  withApexTitle,
  withCrowd,
} from "./index";
import type { ApexTitle, HumanCard, PlayerState } from "./index";

const SEASON = 1_800_000_000_000;
const WORLD = { worldSeed: 27, slot: 4 };

const born = (): PlayerState => createPlayer(7, SEASON, SEASON, WORLD);

function having(change: {
  readonly hero?: HeroId;
  readonly repelled?: number;
  readonly title?: ApexTitle | null;
}): PlayerState {
  const state = born();
  const owned =
    change.hero === undefined ? {} : { [change.hero]: { level: 1, stars: 0, experience: 0 } };
  return {
    ...state,
    heroes: { ...state.heroes, owned },
    counters: { ...state.counters, attacksRepelled: change.repelled ?? 0 },
    apexTitle: change.title ?? null,
  };
}

const choose = (state: PlayerState, change: Partial<Portrait>) =>
  applyOrder(state, { type: "choosePortrait", ...PLAIN_PORTRAIT, ...change }, SEASON);

function chosen(state: PlayerState, change: Partial<Portrait>): PlayerState {
  const result = choose(state, change);
  if (!result.ok) throw new Error(result.error);
  return result.state;
}

const REFUSED = { ok: false, error: "notEarned" };

describe("choisir sa photo de profil (ADR 0187)", () => {
  it("une partie neuve n'a rien choisi, et son titre n'est pas encore lu", () => {
    const state = born();
    expect(state.portrait).toBeNull();
    expect(state.apexTitle).toBeNull();
    expect(shownPortrait(state)).toEqual(PLAIN_PORTRAIT);
  });

  it("l'eau, la membrane et les cils sont libres dès la naissance, et rien d'autre ne bouge", () => {
    const state = born();
    for (const water of WATER_IDS) {
      for (const outline of ["membrane", "cilia"] as const) {
        const next = chosen(state, { water, outline });
        expect(next).toEqual({ ...state, portrait: { figure: "cell", water, outline } });
        expect(shownPortrait(next)).toEqual({ figure: "cell", water, outline });
      }
    }
  });

  it("un héros se montre une fois trouvé, jamais avant, et jamais un autre à sa place", () => {
    for (const hero of HERO_IDS) {
      expect(choose(born(), { figure: hero })).toEqual(REFUSED);
      expect(chosen(having({ hero }), { figure: hero }).portrait?.figure).toBe(hero);
    }
    expect(choose(having({ hero: "heros-limule" }), { figure: "heros-megalodon" })).toEqual(
      REFUSED,
    );
  });

  it("la cuirasse attend dix attaques repoussées", () => {
    const outline = "cuirass";
    expect(choose(having({ repelled: PORTRAIT.cuirassRepelled - 1 }), { outline })).toEqual(
      REFUSED,
    );
    const won = having({ repelled: PORTRAIT.cuirassRepelled });
    expect(chosen(won, { outline }).portrait?.outline).toBe(outline);
  });

  it("l'animal et les fougères demandent l'APEX de la saison juste avant, et seulement le sien", () => {
    for (const title of [null, "none"] as const) {
      expect(choose(having({ title }), { outline: "ferns" })).toEqual(REFUSED);
      for (const figure of APEX_LINEAGES) {
        expect(choose(having({ title }), { figure })).toEqual(REFUSED);
      }
    }
    const holder = having({ title: "stegosaur" });
    expect(chosen(holder, { figure: "stegosaur", outline: "ferns" }).portrait).toEqual({
      figure: "stegosaur",
      water: "night",
      outline: "ferns",
    });
    expect(choose(holder, { figure: "pterosaur" })).toEqual(REFUSED);
  });

  it("un refus ne garde rien du choix, même quand deux mots sur trois sont permis", () => {
    const state = born();
    const before: unknown = JSON.parse(JSON.stringify(state));
    expect(choose(state, { water: "cobalt", outline: "ferns" })).toEqual(REFUSED);
    expect(state).toEqual(before);
  });
});

describe("ce qui manque à un choix pas encore gagné (F-01)", () => {
  it("un héros pas trouvé, un titre pas gagné, et combien d'attaques sur combien", () => {
    const state = having({ hero: "heros-limule", repelled: 6 });
    expect(figureGap(state, "heros-limule")).toBeNull();
    expect(figureGap(state, "heros-megalodon")).toEqual({ kind: "hero" });
    expect(figureGap(state, "stegosaur")).toEqual({ kind: "title" });
    expect(outlineGap(state, "ferns")).toEqual({ kind: "title" });
    expect(outlineGap(state, "cuirass")).toEqual({
      kind: "repelled",
      done: 6,
      needed: PORTRAIT.cuirassRepelled,
    });
  });

  it("dit la même chose que l'ordre, pour chaque figure et chaque contour", () => {
    const states = [
      born(),
      having({ hero: "heros-limule", repelled: PORTRAIT.cuirassRepelled }),
      having({ title: "stegosaur", repelled: PORTRAIT.cuirassRepelled - 1 }),
    ];
    for (const state of states) {
      for (const figure of FIGURE_IDS)
        expect(choose(state, { figure }).ok, figure).toBe(figureGap(state, figure) === null);
      for (const outline of OUTLINE_IDS)
        expect(choose(state, { outline }).ok, outline).toBe(outlineGap(state, outline) === null);
    }
  });

  it("le titre porté est une lignée, ou rien", () => {
    expect(titleLineage(born())).toBeNull();
    expect(titleLineage(having({ title: "none" }))).toBeNull();
    expect(titleLineage(having({ title: "pterosaur" }))).toBe("pterosaur");
  });
});

describe("ce qu'on voit sans avoir choisi", () => {
  it("qui a été APEX porte son animal et ses fougères, jusqu'à ce qu'il choisisse", () => {
    const holder = withApexTitle(born(), "triceratops");
    const worn = { figure: "triceratops", water: "night", outline: "ferns" };
    expect(shownPortrait(holder)).toEqual(worn);
    expect(holder.portrait).toBeNull();
    expect(shownPortrait(chosen(holder, { water: "ochre" }))).toEqual({
      ...PLAIN_PORTRAIT,
      water: "ochre",
    });
  });

  it("lu, sans titre : sa cellule", () => {
    const state = withApexTitle(born(), "none");
    expect(state.apexTitle).toBe("none");
    expect(shownPortrait(state)).toEqual(PLAIN_PORTRAIT);
  });

  it("un titre déjà lu ne change plus", () => {
    const holder = withApexTitle(born(), "pterosaur");
    expect(withApexTitle(holder, "none")).toBe(holder);
    const none = withApexTitle(born(), "none");
    expect(withApexTitle(none, "pterosaur")).toBe(none);
  });
});

function shown(state: PlayerState): HumanCard {
  return JSON.parse(JSON.stringify(humanCard(state))) as HumanCard;
}

function received(portrait: unknown): Portrait | undefined {
  const { portrait: own, ...bare } = shown({ ...born(), slot: 9 });
  expect(own).toEqual(PLAIN_PORTRAIT);
  const card = portrait === undefined ? bare : { ...bare, portrait };
  const { cards } = readCrowd({ cards: [card] });
  expect(cards).toHaveLength(1);
  return cards[0]?.portrait;
}

describe("le portrait dans la vitrine (B-18)", () => {
  it("montre les trois mots, jamais le titre lui-même", () => {
    const holder = chosen(withApexTitle(born(), "ankylosaur"), { water: "violet" });
    const text = JSON.stringify(humanCard(holder));
    expect(humanCard(holder).portrait).toEqual({ ...PLAIN_PORTRAIT, water: "violet" });
    expect(text).not.toContain("ankylosaur");
    expect(text).not.toContain("apexTitle");
  });

  it("chaque mot connu se relit tel quel", () => {
    for (const figure of FIGURE_IDS) {
      expect(received({ ...PLAIN_PORTRAIT, figure })).toEqual({ ...PLAIN_PORTRAIT, figure });
    }
    for (const outline of OUTLINE_IDS) {
      expect(received({ ...PLAIN_PORTRAIT, outline })?.outline).toBe(outline);
    }
  });

  it("une vitrine d'avant, ou abîmée, donne la cellule ; un mot inconnu ne perd que lui", () => {
    for (const broken of [undefined, null, 7, "heros-limule", [], {}, { figure: 3 }]) {
      expect(received(broken)).toEqual(PLAIN_PORTRAIT);
    }
    expect(received({ figure: "licorne", water: "ochre", outline: "cilia" })).toEqual({
      figure: "cell",
      water: "ochre",
      outline: "cilia",
    });
    expect(received({ ...PLAIN_PORTRAIT, email: "a@b.fr" })).toEqual(PLAIN_PORTRAIT);
  });
});

describe("la place et le portrait dans un classement", () => {
  const ALICE: PlayerState = {
    ...born(),
    portrait: { figure: "cell", water: "cobalt", outline: "cilia" },
  };
  const bob = (portrait: Portrait): HumanCard => ({ ...shown({ ...born(), slot: 9 }), portrait });

  it("chaque ligne dit sa place, une seule fois ; les organismes simulés ont leur cellule", () => {
    const { rows, mine } = ranking(ALICE, "power");
    expect(new Set(rows.map((row) => row.slot)).size).toBe(rows.length);
    expect(mine).toMatchObject({ slot: 4, portrait: ALICE.portrait });
    expect(rows.find((row) => row.me)).toEqual(mine);
    for (const row of rows.filter((entry) => !entry.human)) {
      expect(row.portrait).toEqual(PLAIN_PORTRAIT);
    }
  });

  it("le portrait d'un autre joueur suit sa vitrine, même vue au même instant (B-30)", () => {
    const seen = (portrait: Portrait) =>
      ranking(withCrowd(ALICE, { cards: [bob(portrait)] }), "power").rows.find(
        (row) => row.slot === 9,
      )?.portrait;
    const first: Portrait = { figure: "heros-limule", water: "night", outline: "cuirass" };
    expect(seen(first)).toEqual(first);
    for (const change of [
      { figure: "tyrannosaur" },
      { water: "violet" },
      { outline: "ferns" },
    ] as const) {
      const next = { ...first, ...change };
      expect(seen(next)).toEqual(next);
      expect(seen(first)).toEqual(first);
    }
  });
});
