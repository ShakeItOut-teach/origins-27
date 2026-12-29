/**
 * L'Emballeur et l'Estomac effacés des sauvegardes (ADR 0136, après l'ADR 0135, partie 6) : une
 * partie d'avant la version 28 perd leurs niveaux, ce qui les visait au chantier et dans la file
 * est rendu, et rien d'autre ne change (règles B-20 et B-31).
 */
import { describe, expect, it } from "vitest";
import { BALANCE, RETIRED_ORGANELLES } from "@o27/data";
import { SAVE_VERSION, deserializeState, serializeState, summarizeAbsence } from "./index";
import { SAVE_V27, SAVE_V27_RETIRED } from "./saves.fixture";
import { levelCost, levelDuration, topLevel } from "./stats";
import {
  inThisVersion,
  withExperience,
  withSingleSorties,
  withoutCounter,
} from "./save-former.fixture";

type Raw = Record<string, unknown> & {
  now: number;
  resources: { sugar: number; bricks: number; proteins: number };
};

const raw = (): Raw => JSON.parse(SAVE_V27_RETIRED) as Raw;
const JUNCTIONS = levelCost(deserializeState(SAVE_V27_RETIRED), "junctions", 1);

/** La partie figée, changée par `edit` : une autre forme de la même partie de la version 27. */
function variant(edit: (save: Raw) => void): string {
  const save = raw();
  edit(save);
  return JSON.stringify(save);
}

describe("l'Emballeur et l'Estomac quittent les sauvegardes (ADR 0136)", () => {
  it("une partie de la version 27 perd leurs niveaux, et retrouve ce qu'elle avait payé", () => {
    const before = raw();
    const state = deserializeState(SAVE_V27_RETIRED);
    expect(state.version).toBe(SAVE_VERSION);
    expect(state.organelles.golgi).toBe(0);
    expect(state.organelles.lysosome).toBe(0);
    expect(state.presence?.organelles.golgi).toBe(0);
    expect(state.presence?.organelles.lysosome).toBe(0);
    // Le chantier de l'Emballeur n'est plus : le Plasmide, premier gardé de la file, démarre.
    expect(state.construction).toEqual({
      organelle: "plasmid",
      toLevel: 4,
      endsAt: before.now + levelDuration(state, "plasmid", 4),
      durationMs: levelDuration(state, "plasmid", 4),
      helped: false,
    });
    expect(state.buildQueue).toEqual([]);
    // La file rend ce qui y avait été payé ; le chantier, son prix, recalculé.
    const building = levelCost(state, "golgi", 5);
    expect(building.sugar).toBeGreaterThan(0);
    expect(state.resources).toEqual({
      sugar:
        before.resources.sugar + 1_200_000_000 + 2_500_000_000 + building.sugar + JUNCTIONS.sugar,
      bricks:
        before.resources.bricks + 800_000_000 + 1_700_000_000 + building.bricks + JUNCTIONS.bricks,
      proteins: before.resources.proteins,
    });
  });

  it("tout le reste de la partie est identique avant et après", () => {
    const before = JSON.parse(inThisVersion(SAVE_V27_RETIRED)) as Raw;
    const written = JSON.parse(serializeState(deserializeState(SAVE_V27_RETIRED))) as Raw;
    const after = { ...written, ...withSingleSorties(written) } as Raw;
    const changed = [
      "version",
      "organelles",
      "presence",
      "resources",
      "construction",
      "buildQueue",
      "heroes",
      "evolutions",
      "sorties",
    ];
    const rest = (save: Raw): Record<string, unknown> =>
      Object.fromEntries(Object.entries(save).filter(([key]) => !changed.includes(key)));
    expect(rest(after)).toEqual(rest(before));
    const heroes = JSON.parse(
      withExperience(withoutCounter(JSON.stringify(before.heroes))),
    ) as object;
    expect(after.heroes).toEqual({ ...heroes, bonus: 0, bonusOpened: 0 });
    // Les évolutions gagnent seulement les trois recherches des héros, à zéro (version 32).
    expect(after.evolutions).toEqual({
      ...(before.evolutions as object),
      ferocity: 0,
      rampart: 0,
      current: 0,
    });
    const without = (levels: unknown): Record<string, unknown> =>
      Object.fromEntries(
        Object.entries(levels as Record<string, number>).filter(
          ([id]) => !RETIRED_ORGANELLES.some((retired) => retired === id),
        ),
      );
    const housed = (levels: unknown) => ({ ...without(levels), symbiosome: 1 });
    expect(without(after.organelles)).toEqual(housed(before.organelles));
    const presence = (save: Raw) => save.presence as Record<string, unknown>;
    expect(without(presence(after).organelles)).toEqual(housed(presence(before).organelles));
    // Le cliché de présence ne change que par ses organites et le remboursement (testé à part).
    expect({ ...presence(after), organelles: null, resources: null }).toEqual({
      ...presence(before),
      organelles: null,
      resources: null,
    });
    // Le fond de la réserve ne bouge pas : seules les ressources payées reviennent.
    expect(after.resources.proteins).toBe(before.resources.proteins);
  });

  it("le bilan du retour ne compte pas le remboursement comme un gain de l'absence", () => {
    // La même partie sans les deux organites : son bilan ne doit pas changer d'un sou.
    const plain = deserializeState(SAVE_V27);
    const erased = deserializeState(SAVE_V27_RETIRED);
    const flows = (state: typeof plain) => {
      const { gained, lost } = summarizeAbsence(state, state);
      return { gained, lost };
    };
    expect(flows(erased)).toEqual(flows(plain));
    // Le cliché de présence reçoit le même remboursement que la réserve.
    const before = raw();
    const presence = before.presence as { resources: Raw["resources"] };
    expect(erased.presence?.resources.sugar).toBe(
      presence.resources.sugar + erased.resources.sugar - before.resources.sugar,
    );
    expect(erased.presence?.resources.proteins).toBe(presence.resources.proteins);
  });

  it("relue deux fois, la partie n'est remboursée qu'une fois", () => {
    const once = deserializeState(SAVE_V27_RETIRED);
    const twice = deserializeState(serializeState(once));
    expect(twice).toEqual(once);
    expect(serializeState(twice)).toBe(serializeState(once));
  });

  it("une partie de la version 28 n'est jamais retouchée", () => {
    const written = JSON.parse(serializeState(deserializeState(SAVE_V27_RETIRED))) as Raw;
    // Une forme impossible en version 28, gardée telle quelle : l'effacement ne vaut qu'avant.
    const kept = { ...written, organelles: { ...(written.organelles as object), golgi: 2 } };
    const state = deserializeState(JSON.stringify(kept));
    expect(state.organelles.golgi).toBe(2);
    expect(state.resources).toEqual(written.resources);
  });

  it("le prix noté par la fenêtre d'annulation est rendu tel quel, et la fenêtre se ferme", () => {
    const text = variant((save) => {
      save.undo = {
        target: "construction",
        what: "golgi",
        level: 5,
        until: save.now + 60_000,
        paid: { sugar: 777_000_000, bricks: 555_000_000, proteins: 0 },
      };
    });
    const before = raw();
    const state = deserializeState(text);
    expect(state.undo).toBeNull();
    expect(state.resources.sugar).toBe(
      before.resources.sugar + 3_700_000_000 + 777_000_000 + JUNCTIONS.sugar,
    );
    expect(state.resources.bricks).toBe(
      before.resources.bricks + 2_500_000_000 + 555_000_000 + JUNCTIONS.bricks,
    );
  });

  it("une fenêtre d'annulation d'autre chose reste ouverte", () => {
    const state = deserializeState(SAVE_V27_RETIRED);
    expect(state.undo).toEqual(raw().undo);
  });

  it("un chantier gardé reste en cours ; seule la file perd ce qui visait les deux retirés", () => {
    const construction = { organelle: "plasmid", toLevel: 4, endsAt: 1800828000000, helped: true };
    const text = variant((save) => {
      save.construction = construction;
      save.buildQueue = [
        { organelle: "lysosome", toLevel: 4, paid: { sugar: 1_000, bricks: 2_000 } },
        { organelle: "receptor", toLevel: 6, paid: { sugar: 30_000, bricks: 40_000 } },
        { organelle: "golgi", toLevel: 5, paid: { sugar: 500, bricks: 600 } },
      ];
    });
    const before = raw();
    const state = deserializeState(text);
    const durationMs = levelDuration(state, "plasmid", 4);
    expect(state.construction).toEqual({ ...construction, durationMs });
    expect(state.buildQueue).toEqual([
      { organelle: "receptor", toLevel: 6, paid: { sugar: 30_000, bricks: 40_000 } },
    ]);
    expect(state.resources.sugar).toBe(before.resources.sugar + 1_500 + JUNCTIONS.sugar);
    expect(state.resources.bricks).toBe(before.resources.bricks + 2_600 + JUNCTIONS.bricks);
  });

  it("sans rien d'autre dans la file, le chantier retiré laisse la cellule au repos", () => {
    const text = variant((save) => {
      save.buildQueue = [];
    });
    const state = deserializeState(text);
    expect(state.construction).toBeNull();
    expect(state.buildQueue).toEqual([]);
  });

  it("le concours de la semaine garde la progression du joueur", () => {
    const level = BALANCE.power.perOrganelleLevel;
    const lost = (4 + 3) * level;
    const [house, junctions] = [level, level];
    // Semaine 0 : le concours de la puissance, où comptent les organites.
    const power = (base: number): string =>
      variant((save) => {
        save.contest = { week: 0, base };
      });
    expect(deserializeState(power(lost + 500)).contest).toEqual({
      week: 0,
      base: 500 + house - junctions,
    });
    // Une base plus basse que ce qui est retiré s'arrête à zéro.
    expect(deserializeState(power(lost - 1)).contest).toEqual({ week: 0, base: house - junctions });
    // Semaine 1 : le concours des cellules filles, que les organites ne touchent pas.
    const troops = variant((save) => {
      save.contest = { week: 1, base: 900 };
    });
    expect(deserializeState(troops).contest).toEqual({ week: 1, base: 900 });
  });

  it("une partie abîmée ne fait ni tourner le moteur sans fin, ni dépasser un entier sûr (B-31)", () => {
    const text = variant((save) => {
      save.construction = { organelle: "golgi", toLevel: 9e15, endsAt: 1800828000000 };
      save.buildQueue = [
        { organelle: "lysosome", toLevel: 4, paid: { sugar: Number.MAX_SAFE_INTEGER, bricks: 1 } },
        { organelle: "golgi", toLevel: 6, paid: { sugar: 1, bricks: Number.MAX_SAFE_INTEGER } },
      ];
    });
    const state = deserializeState(text);
    expect(state.resources.sugar).toBe(Number.MAX_SAFE_INTEGER);
    expect(state.resources.bricks).toBe(Number.MAX_SAFE_INTEGER);
    expect(topLevel("golgi")).toBeLessThan(1_000);
    // Elle se réécrit et se relit encore.
    expect(deserializeState(serializeState(state)).resources).toEqual(state.resources);
  });
});
