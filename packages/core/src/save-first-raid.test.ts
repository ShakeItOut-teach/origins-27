import { describe, expect, it } from "vitest";
import { SAVE_VERSION, createPlayer, deserializeState, serializeState } from "./index";
import { inHalfPoints, renumbered, withDuration, withoutTapBudget } from "./save-former.fixture";
import { SAVE_V45 } from "./saves-accelerateurs.fixture";
import { SAVE_V33_RAID } from "./saves-sorties.fixture";
import { SAVE_V46 } from "./saves-premiere-attaque.fixture";

interface Save {
  readonly tutorialRewards: readonly string[];
  readonly sorties: readonly { readonly type: string }[];
  readonly reports: readonly object[];
}

const V45 = JSON.parse(SAVE_V45) as Save;
const [REPORT] = V45.reports;
const QUIET = { sorties: V45.sorties.filter(({ type }) => type !== "raid") };

const opened = (change: object) => deserializeState(JSON.stringify({ ...V45, ...change }));

describe("l'exemple figé de la version 46 (B-20, ADR 0241)", () => {
  it("se relit, la première attaque faite, et ne change que de numéro", () => {
    expect(SAVE_V46).toContain('"version":46');
    const state = deserializeState(SAVE_V46);
    expect(state.firstRaidDone).toBe(true);
    expect(serializeState(state)).toBe(renumbered(SAVE_V46, 46));
  });

  it("une partie neuve ne l'a pas faite, et le reste une fois relue", () => {
    const born = createPlayer(7, 0, 1000);
    const back = deserializeState(serializeState(born));
    expect(back.firstRaidDone).toBe(false);
    expect(back).toEqual(born);
  });

  it("refuse une valeur abîmée", () => {
    for (const bad of ["1", '"oui"', "null", "{}"]) {
      const broken = SAVE_V46.replace('"firstRaidDone":true', `"firstRaidDone":${bad}`);
      expect(() => deserializeState(broken), bad).toThrow(TypeError);
    }
  });
});

describe("une partie de la version 45 (B-20, C-16)", () => {
  it("jamais attaqué : son attaque est offerte, et seuls le numéro et l'unité d'énergie changent", () => {
    const state = opened(QUIET);
    expect(state.firstRaidDone).toBe(false);
    const former = inHalfPoints(withoutTapBudget(JSON.stringify({ ...V45, ...QUIET })));
    const quiet = JSON.parse(withDuration(former, state)) as object;
    expect(JSON.parse(serializeState(state))).toEqual({ ...quiet, version: SAVE_VERSION });
  });

  it("une attaque en route, même annulée : faite", () => {
    expect(opened({}).firstRaidDone).toBe(true);
    const sorties = V45.sorties.map((sortie) => ({ ...sortie, cancelled: true }));
    expect(opened({ sorties }).firstRaidDone).toBe(true);
  });

  it("une attaque en route gardée à l'ancienne, avant la version 34 : faite", () => {
    expect(deserializeState(SAVE_V33_RAID).firstRaidDone).toBe(true);
    const quiet = JSON.stringify({ ...(JSON.parse(SAVE_V33_RAID) as object), raid: null });
    expect(deserializeState(quiet).firstRaidDone).toBe(false);
  });

  it("le tuto « Attaquer » récompensé, un rapport d'attaque ou un rival pillé : faite", () => {
    expect(opened({ ...QUIET, tutorialRewards: ["Harvest", "Attack"] }).firstRaidDone).toBe(true);
    const reports = [{ ...REPORT, kind: "raid", who: "o:315" }];
    expect(opened({ ...QUIET, reports }).firstRaidDone).toBe(true);
    expect(opened({ ...QUIET, beatenRivals: ["o:315"] }).firstRaidDone).toBe(true);
  });

  it("dans le doute, offerte : une chasse, une attaque subie, un autre tuto ne comptent pas", () => {
    const reports = [{ ...REPORT, kind: "defense", who: "o:315" }, REPORT];
    const state = opened({ ...QUIET, reports, tutorialRewards: ["Hunt", "Spy"] });
    expect(state.reports.map(({ kind }) => kind)).toEqual(["defense", "hunt"]);
    expect(state.firstRaidDone).toBe(false);
  });

  it("un champ venu trop tôt ne décide de rien", () => {
    expect(opened({ ...QUIET, firstRaidDone: true }).firstRaidDone).toBe(false);
  });
});
