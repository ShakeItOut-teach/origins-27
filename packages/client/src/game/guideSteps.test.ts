import { applyOrder, createPlayer, preyOffer, visiblePrey } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { TUTORIALS, tutorialChapter } from "@o27/data";
import type { HeroId } from "@o27/data";
import { describe, expect, it } from "vitest";
import {
  GUIDE_CHAPTERS,
  GUIDE_STEPS,
  dueChapter,
  guidePlace,
  guidePrey,
  guideRival,
  guideStep,
  nearestHero,
} from "./guideSteps";
import type { GuideLook } from "./guideSteps";

const WORLDS = [3, 10, 27, 38, 59];
const SLOTS = Array.from({ length: 60 }, (_, index) => 1 + index * 8);

const look = (state: PlayerState, seen: readonly string[] = []): GuideLook => ({
  state,
  seen: new Set(seen),
  scene: false,
  late: false,
});

const born = createPlayer(7, 0, 1_000, { worldSeed: 27, slot: 4 });
const built = { ...born.organelles, mitochondrion: 1, ribosome: 1 };

describe("l'ordre du guide (ADR 0279)", () => {
  it("produire, choisir ses mots, grandir, l'armée, la récolte, les héros, puis le combat", () => {
    const order = GUIDE_STEPS.map((step) => step.id);
    const path = [
      ...["mitochondrion-start", "mitochondrion-finish", "ribosome-start", "ribosome-finish"],
      ...["names", "nucleus-start", "nucleus-finish", "nursery-start", "nursery-finish"],
      ...["attack", "defense", "carry", "back", "train", "go", "send", "marches", "harvest"],
      ...["harvest-report", "symbiosome-start", "symbiosome-finish", "chests", "march"],
      ...["hunt", "hunt-report", "raid", "raid-report", "night", "quest", "end"],
    ];
    expect(order).toEqual(path);
  });

  it("aucune étape ne parle des gènes, et les chapitres suivent la table de déblocage", () => {
    expect(GUIDE_CHAPTERS).not.toContain("Mutate");
    const tiers = GUIDE_CHAPTERS.map((id) => {
      const tutorial = TUTORIALS.find((one) => one.id === id);
      if (tutorial === undefined) throw new Error(id);
      return tutorialChapter(tutorial);
    });
    expect(tiers.slice(0, -1)).toEqual([...tiers.slice(0, -1)].sort((one, two) => one - two));
  });
});

describe("l'étape se lit dans la partie (ADR 0279)", () => {
  const at = (state: PlayerState, seen: readonly string[] = []) =>
    guideStep(look(state, seen))?.id ?? null;

  it("une partie neuve commence par la production", () => {
    expect(at(born)).toBe("mitochondrion-start");
    const ready = { ...born, resources: { ...born.resources, sugar: 50_000_000 } };
    const step = applyOrder(ready, { type: "build", organelle: "mitochondrion" }, ready.now);
    expect(step.ok && at(step.state)).toBe("mitochondrion-finish");
  });

  it("un chapitre déjà récompensé ne se rejoue pas", () => {
    const paid = { ...born, tier: 1, organelles: built, tutorialRewards: ["Build", "Bricks"] };
    expect(at(paid as PlayerState)).toBe("names");
    expect(at({ ...paid, tutorialRewards: ["Build", "Bricks", "Nucleus"] })).toBe("nursery-start");
  });

  it("une partie plus avancée que le guide n'a plus aucune étape", () => {
    expect(at({ ...born, tier: 6 })).toBeNull();
  });

  it("un chapitre fini est payé une fois, dans l'ordre", () => {
    expect(dueChapter(look(born))).toBe("Harvest");
    const first = { ...born, tutorialRewards: ["Harvest"] } as PlayerState;
    expect(dueChapter(look(first))).toBeNull();
    const second = { ...first, organelles: { ...born.organelles, mitochondrion: 1 } };
    expect(dueChapter(look(second))).toBe("Build");
  });
});

describe("la marche 1, juste après les coffres (ADR 0279, 0280)", () => {
  const march = GUIDE_STEPS.find((step) => step.id === "march");
  const army = { ...born, tier: 4, troops: { ...born.troops, hunter: 10 } };
  const led = (offense: HeroId | null, defense: HeroId | null) => {
    const owned = { level: 1, stars: 0, experience: 0 };
    const own = Object.fromEntries([offense, defense].map((hero) => [hero ?? "", owned]));
    return { ...army, heroes: { ...army.heroes, offense, defense, owned: own } } as PlayerState;
  };
  const said = (state: PlayerState) => march?.aims(look(state))[0];

  it("elle nomme le héros qui mène et compte ses tueuses", () => {
    const fill = { n: 10, hero: { hero: "heros-limule" } };
    expect(said(led("heros-limule", null))).toMatchObject({ say: "guide.marchTeam", fill });
  });

  it("sans héros d'attaque, elle dit qui garde la cellule, ou rien", () => {
    expect(said(led(null, "heros-ammonite"))).toMatchObject({ say: "guide.marchKeeper" });
    expect(said(led(null, null))).toMatchObject({ say: "guide.marchAlone", fill: { n: 10 } });
  });

  it("enregistrée, ou sans cellule à la maison, elle laisse passer à la chasse", () => {
    expect(march?.done(look(army))).toBe(false);
    expect(march?.done(look(army, ["march"]))).toBe(true);
    expect(march?.done(look({ ...army, troops: born.troops }))).toBe(true);
  });
});

describe("le guide trouve toujours où mener (ADR 0279)", () => {
  it("partout dans l'océan : une récolte d'ATP, la proie la plus faible, un rival simulé", () => {
    for (const worldSeed of WORLDS) {
      for (const slot of SLOTS) {
        const state = { ...createPlayer(slot, 0, 1_000, { worldSeed, slot }), tier: 5 };
        const place = guidePlace(state);
        expect([worldSeed, slot, place]).not.toContain(undefined);
        const prey = visiblePrey(worldSeed, slot);
        const weakest = Math.min(...prey.map((one) => preyOffer(one).power));
        const aimed = prey.find((one) => one.id === guidePrey(state));
        expect(aimed === undefined ? null : preyOffer(aimed).power).toBe(weakest);
        expect(guideRival(state)).toBeDefined();
      }
    }
  });

  it("le héros le plus proche est celui à qui il manque le moins d'essences", () => {
    const near = nearestHero(born);
    const cells = { ...born.heroes.cells };
    for (const hero of Object.keys(cells) as (keyof typeof cells)[]) cells[hero] = 0;
    const last = Object.keys(cells).at(-1) as keyof typeof cells;
    const close = { ...born, heroes: { ...born.heroes, cells: { ...cells, [last]: 999 } } };
    expect(near?.missing).toBeGreaterThan(0);
    expect(nearestHero(close)?.hero).toBe(last);
  });
});
