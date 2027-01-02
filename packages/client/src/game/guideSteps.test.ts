import {
  DAY_MS,
  applyOrder,
  createPlayer,
  firstSortie,
  isAlly,
  nearRivals,
  partyOf,
  partyPower,
  preyOffer,
  visiblePrey,
} from "@o27/core";
import type { PlayerState, Report } from "@o27/core";
import { FIRST_TROOP_COUNT, TUTORIALS, tutorialChapter } from "@o27/data";
import { describe, expect, it } from "vitest";
import {
  GUIDE_CHAPTERS,
  GUIDE_STEPS,
  dueChapter,
  guidePlace,
  guidePrey,
  guideRival,
  guideStep,
} from "./guideSteps";
import type { GuideLook } from "./guideAim";
import { allied } from "./neighbours.fixture";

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
const reported = (kind: Report["kind"], won = true): Report => ({
  ...{ at: 2_000, kind, won, who: "o:3", sugar: 0, bricks: 0, proteins: 0, lost: 0, troops: 0 },
});

describe("l'ordre du guide (ADR 0279)", () => {
  it("produire, choisir ses mots, grandir, l'armée, la récolte, les héros, puis le combat", () => {
    const order = GUIDE_STEPS.map((step) => step.id);
    const path = [
      ...["mitochondrion-start", "mitochondrion-finish", "ribosome-start", "ribosome-finish"],
      ...["names", "nucleus-start", "nucleus-finish", "nursery-start", "nursery-finish"],
      ...["defense", "carry", "attack", "train", "send", "marches", "harvest"],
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

  it("né au jour 11, le guide continue après la première chasse", () => {
    const paid = ["Build", "Bricks", "Nucleus", "Divide", "Expedition", "Heroes"] as const;
    const late = createPlayer(7, 0, 11 * DAY_MS, { worldSeed: 27, slot: 4 });
    const quest = { id: "harvest", target: 1, progress: 1, challenge: false, claimed: false };
    const hunted = {
      ...{ ...late, tier: 9, tutorialRewards: [...paid], reports: [reported("hunt")] },
      counters: { ...late.counters, mapHarvests: 1, huntsWon: 1 },
      quests: { day: 11, items: [quest] },
    } as unknown as PlayerState;
    const raided = {
      ...{ ...hunted, firstRaidDone: true },
      reports: [reported("raid"), ...hunted.reports],
    };
    const ends = ["hunt-report", "raid-report", "night", "end"];
    expect([at(hunted), at(hunted, ["hunt-report"])]).toEqual(["hunt-report", "raid"]);
    expect(at(raided, ends.slice(0, 1))).toBe("raid-report");
    expect(at(raided, ends.slice(0, 2))).toBe("night");
    expect(at(raided, ends.slice(0, 3))).toBe("quest");
    const opened = { ...raided, quests: null };
    expect(at(opened, ends.slice(0, 3))).toBe("end");
    expect(at(opened, ends)).toBeNull();
  });

  it("une première attaque rappelée ne dit pas que le rival a résisté", () => {
    const paid = ["Build", "Bricks", "Nucleus", "Divide", "Expedition", "Heroes", "Hunt"] as const;
    const back = { ...born, tier: 5, tutorialRewards: [...paid], firstRaidDone: true };
    expect(at(back)).toBe("night");
    const lost = { ...back, reports: [reported("raid", false)] };
    expect(at(lost)).toBe("raid-report");
    const says = GUIDE_STEPS.find(({ id }) => id === "raid-report")?.aims(look(lost));
    expect(says?.map(({ say }) => say)).toEqual(["guide.raidLost"]);
  });

  it("un chapitre fini est payé une fois, dans l'ordre", () => {
    const first = born;
    expect(dueChapter(look(first))).toBeNull();
    const second = { ...first, organelles: { ...born.organelles, mitochondrion: 1 } };
    expect(dueChapter(look(second))).toBe("Build");
  });
});

describe("les rôles, dans la fiche des cellules filles (ADR 0288)", () => {
  const organelles = { ...built, nucleus: 2, nursery: 1 };
  const paid = ["Build", "Bricks", "Nucleus"] as const;
  const state = { ...born, tier: 2, organelles, tutorialRewards: [...paid] };
  const at = (isAttack: boolean, seen: readonly string[] = ["defense", "carry"]) =>
    guideStep({ ...look(state, seen), isAttack })?.id;

  it("fiche rouverte sur « Attaque » déjà choisi, le guide passe à la naissance", () => {
    expect(at(true)).toBe("train");
    expect(at(false)).toBe("attack");
    expect([at(true, []), at(true, ["defense"])]).toEqual(["defense", "carry"]);
  });

  it("« Vitesse » est le seul onglet montré à son étape", () => {
    const [aim] = GUIDE_STEPS.find(({ id }) => id === "carry")?.aims(look(state)) ?? [];
    expect(aim?.at).toBe('.organelle-sheet.of-nursery [data-testid="troop-role-file"]');
  });
});

describe("la marche 1, juste après les coffres (ADR 0279, 0280)", () => {
  const march = GUIDE_STEPS.find((step) => step.id === "march");
  const army = { ...born, tier: 4, troops: { ...born.troops, hunter: 10 } };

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

  it("le rival montré n'est jamais un allié", () => {
    const { alliance } = allied();
    if (alliance === null) throw new Error("une alliance attendue");
    let met = 0;
    for (const slot of SLOTS) {
      const alone = { ...createPlayer(slot, 0, 1_000, { worldSeed: 27, slot }), tier: 9 };
      const near = nearRivals(alone);
      const banner = near.find(({ id }) => id === guideRival(alone))?.banner ?? null;
      if (banner === null) continue;
      met += 1;
      const state = { ...alone, alliance: { ...alliance, banner } };
      const shown = near.find(({ id }) => id === guideRival(state));
      expect([slot, shown !== undefined && isAlly(state, shown)]).toEqual([slot, false]);
    }
    expect(met).toBeGreaterThan(0);
  });

  it("la première chasse est gagnée par les dix premières cellules, même sans héros", () => {
    const party = partyOf({ hunter: FIRST_TROOP_COUNT });
    for (const worldSeed of WORLDS) {
      for (const slot of SLOTS) {
        const state = { ...createPlayer(slot, 0, 1_000, { worldSeed, slot }), tier: 5 };
        const prey = visiblePrey(worldSeed, slot).find((one) => one.id === guidePrey(state));
        if (prey === undefined) throw new Error("proie attendue");
        const { power } = preyOffer(prey);
        expect([worldSeed, slot, partyPower(party, prey.kind) > power]).toEqual([
          worldSeed,
          slot,
          true,
        ]);
      }
    }
  });

  it("« moins de 30 secondes de trajet » est vrai partout", () => {
    for (const worldSeed of WORLDS) {
      for (const slot of SLOTS) {
        const young = { ...createPlayer(slot, 0, 1_000, { worldSeed, slot }), tier: 3 };
        const place = guidePlace(young) ?? "";
        const sent = applyOrder(young, { type: "sendExpedition", place }, young.now);
        if (!sent.ok) throw new Error(sent.error);
        const back = firstSortie(sent.state, "expedition")?.returnsAt ?? Infinity;
        expect(back - young.now).toBeLessThan(30_000);
      }
    }
  });
});

describe("une phrase par but (ADR 0283)", () => {
  const ready = { ...born, tier: 5, troops: { ...born.troops, hunter: 10 } };

  it("elle reste la même jusqu'au but, de l'onglet au dernier bouton", () => {
    const beside: Readonly<Record<string, string>> = {
      attack: "guide.troops",
      defense: "guide.troops",
      carry: "guide.troops",
      train: "guide.finish",
    };
    for (const step of GUIDE_STEPS) {
      const says = new Set<string>(step.aims(look(ready)).map((aim) => aim.say));
      says.delete(beside[step.id] ?? "");
      expect([step.id, says.size <= 1]).toEqual([step.id, true]);
    }
  });

  it.each([
    ["hunt", "prey-send"],
    ["raid", "rival-raid"],
  ])("la fiche déjà sur « Tout » mène droit à l'envoi : %s (ADR 0284)", (id, send) => {
    const aims = GUIDE_STEPS.find((step) => step.id === id)?.aims(look(ready)) ?? [];
    const places = aims.map((aim) => aim.at ?? "");
    expect(places.some((at) => at.includes("march-pick"))).toBe(false);
    expect(places[0]).toContain('"party-all"][aria-pressed="false"]');
    expect(places[1]).toContain(send);
  });

  it("la proie de l'image est celle qu'on montre", () => {
    const hunt = GUIDE_STEPS.find((step) => step.id === "hunt")?.aims(look(ready)) ?? [];
    const prey = visiblePrey(ready.worldSeed, ready.slot).find(({ id }) => id === guidePrey(ready));
    expect(hunt.length).toBeGreaterThan(3);
    for (const aim of hunt) expect(aim.fill).toEqual({ prey: prey?.kind });
  });
});

describe("ce qui est montré fait avancer (ADR 0279)", () => {
  const states = [
    born,
    { ...born, tier: 4 },
    { ...born, tier: 5, firstRaidDone: true, reports: [reported("raid")] },
  ];

  it("une étape finie par un toucher : chaque écran de cette étape le prend, ou y mène", () => {
    for (const step of GUIDE_STEPS) {
      for (const state of states) {
        const before = { ...look(state), late: true };
        const after = { ...before, seen: new Set([step.id]) };
        if (step.done(before) || !step.done(after)) continue;
        const ends = step
          .aims(before)
          .filter((aim) => aim.marks === true || aim.ok !== undefined || aim.words === true);
        expect([step.id, ends.length > 0]).toEqual([step.id, true]);
      }
    }
  });

  it("rien n'est encadré sans bouton : une phrase seule a le sien, sauf un trajet en cours", () => {
    for (const step of GUIDE_STEPS) {
      for (const state of states) {
        for (const aim of step.aims({ ...look(state), late: true })) {
          const own = aim.ok !== undefined || aim.words === true || aim.waits !== undefined;
          expect([step.id, aim.say, aim.at !== null || own]).toEqual([step.id, aim.say, true]);
          if (aim.ok !== undefined) expect([step.id, aim.at]).toEqual([step.id, null]);
        }
      }
    }
  });
});
