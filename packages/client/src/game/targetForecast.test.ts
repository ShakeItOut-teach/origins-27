import {
  createPlayer,
  DAY_MS,
  foePower,
  huntForce,
  oceanRivals,
  partyOf,
  preyOffer,
  raidForce,
  raidWins,
  rivalPaths,
} from "@o27/core";
import { STRONG_AGAINST, TROOP_IDS } from "@o27/data";
import type { TroopId } from "@o27/data";
import { describe, expect, it } from "vitest";
import { cutTargets, CUT_LIMITS } from "./cutTargets";
import { FORECAST_ICONS, forecastVoice, guardText, missingText } from "./cutText";
import { notEnoughText } from "./sendText";
import { setScience, translate } from "./text";
import {
  byGuard,
  counterOf,
  fightOf,
  gaugeOf,
  huntFight,
  justEnough,
  rivalFight,
  shortfall,
  tableGuard,
  tableVerdict,
  verdictOf,
} from "./targetForecast";
import type { Fight, Guard } from "./targetForecast";

type Party = Record<TroopId, number>;
const [STRONG, WEAK] = TROOP_IDS as unknown as [TroopId, TroopId];
/** Un combat d'essai : 5 par cellule forte, 2 par cellule faible. */
const fight = (guard: Guard): Fight => ({
  force: (party) => party[STRONG] * 5 + party[WEAK] * 2,
  bubble: { percent: 25, force: (party) => party[STRONG] * 6 + party[WEAK] * 3 },
  guard,
  wins: raidWins,
});
const army = (strong: number, weak: number): Party => ({
  ...partyOf(),
  [STRONG]: strong,
  [WEAK]: weak,
});

describe("le verdict", () => {
  it("à égalité, la garde tient ; un point de plus, c'est gagné", () => {
    expect(verdictOf(fight({ known: "exact", value: 10 }), army(2, 0))).toBe("lose");
    expect(verdictOf(fight({ known: "exact", value: 10 }), army(2, 1))).toBe("win");
  });

  it("dans une fourchette, incertain ; au-dessus, gagné ; à son bas, perdu", () => {
    const range = fight({ known: "range", low: 10, high: 20 });
    expect(verdictOf(range, army(3, 0))).toBe("maybe");
    expect(verdictOf(range, army(5, 0))).toBe("win");
    expect(verdictOf(range, army(2, 0))).toBe("lose");
  });

  it("sans espionnage, la garde d'un joueur est inconnue", () => {
    expect(verdictOf(fight({ known: "none" }), army(9, 9))).toBe("unknown");
  });
});

describe("« Juste assez » et ce qui manque", () => {
  it("le plus petit groupe qui gagne : une cellule de moins, et il perd", () => {
    const exact = fight({ known: "exact", value: 11 });
    const best = justEnough(exact, army(5, 5));
    if (best === null) throw new Error("rien ne suffit");
    expect(exact.force(best)).toBeGreaterThan(11);
    for (const id of [STRONG, WEAK]) {
      if (best[id] === 0) continue;
      expect(exact.force({ ...best, [id]: best[id] - 1 })).toBeLessThanOrEqual(11);
    }
  });

  it("contre une fourchette, assez pour son haut ; sans garde connue, rien", () => {
    const best = justEnough(fight({ known: "range", low: 5, high: 14 }), army(5, 5));
    expect(best === null ? 0 : fight({ known: "none" }).force(best)).toBeGreaterThan(14);
    expect(justEnough(fight({ known: "none" }), army(5, 5))).toBeNull();
  });

  it("toutes les cellules filles ne suffisent pas : rien n'est proposé, et la fiche le dit", () => {
    const tough = fight({ known: "exact", value: 100 });
    expect(justEnough(tough, army(2, 2))).toBeNull();
    const missing = shortfall(tough, army(2, 2), army(2, 2));
    expect(missing).toEqual({ need: 87, add: null });
    // Le nom de l'organite suit les mots du joueur (G-34) : vrais termes par défaut, ou mots simples.
    expect(notEnoughText(tough.guard, "fr")).toBe(
      "Toutes vos cellules filles n’y suffisent pas encore : faites-en naître dans l’organite Centrosome.",
    );
    expect(notEnoughText(tough.guard, "en")).toBe(
      "All your daughter cells are not enough yet: grow more at the Centrosome.",
    );
    setScience(false);
    try {
      expect(notEnoughText(tough.guard, "fr")).toContain("dans l’organite Pouponnière.");
      expect(notEnoughText(tough.guard, "en")).toContain("at the Nursery.");
    } finally {
      setScience(true);
    }
  });

  it("ce qui manque : l'attaque, et la façon la plus courte de l'ajouter", () => {
    const exact = fight({ known: "exact", value: 11 });
    const missing = shortfall(exact, army(1, 0), army(4, 4));
    expect(missing?.need).toBe(7);
    expect(missing?.add).toEqual({ troop: STRONG, count: 2 });
    expect(shortfall(exact, army(3, 0), army(4, 4))).toBeNull();
    // La phrase suit le nombre (G-35) : « une cellule de plus », « 2 cellules de plus ».
    const name = translate("fr", `troop.${STRONG}.name`);
    expect(missingText({ need: 7, add: { troop: STRONG, count: 2 } }, "fr")).toBe(
      `Il vous manque 7 d’attaque, soit 2 cellules «\u00a0${name}\u00a0» de plus.`,
    );
    expect(missingText({ need: 3, add: { troop: STRONG, count: 1 } }, "fr")).toBe(
      `Il vous manque 3 d’attaque, soit une cellule «\u00a0${name}\u00a0» de plus.`,
    );
  });
});

describe("la jauge d'un envoi (ADR 0174)", () => {
  it("garde exacte : un repère, et le remplissage le dépasse seulement quand on gagne", () => {
    const exact = fight({ known: "exact", value: 10 });
    const lost = gaugeOf(exact, army(2, 0), army(4, 0));
    const won = gaugeOf(exact, army(3, 0), army(4, 0));
    expect(lost?.low).toBe(lost?.high);
    expect(lost?.fill).toBeLessThanOrEqual(lost?.low ?? 0);
    expect(won?.fill).toBeGreaterThan(won?.high ?? 1);
  });

  it("garde estimée : une plage ; inconnue : pas de jauge", () => {
    const span = gaugeOf(fight({ known: "range", low: 10, high: 20 }), army(1, 0), army(4, 0));
    expect(span?.high).toBeGreaterThan(span?.low ?? 1);
    expect(gaugeOf(fight({ known: "none" }), army(1, 0), army(4, 0))).toBeNull();
  });

  it("tout tient dans la piste, même une garde bien plus forte que l'armée, et l'échelle ne bouge pas", () => {
    for (const value of [1, 10, 9999]) {
      const exact = fight({ known: "exact", value });
      const none = gaugeOf(exact, army(0, 0), army(4, 4));
      const all = gaugeOf(exact, army(4, 4), army(4, 4));
      expect(none?.fill).toBe(0);
      expect(all?.fill).toBeLessThanOrEqual(1);
      expect(all?.high).toBeLessThan(1);
      expect(all?.high).toBe(none?.high);
    }
  });
});

describe("le « ×2 » d'une ligne (ADR 0174)", () => {
  const state = createPlayer(7, 0, 1000, { worldSeed: 27, slot: 4 });
  const prey = huntFight(state, "soft", 50);
  const good = TROOP_IDS.filter((id) => STRONG_AGAINST[id] === "soft");

  it("seulement pour les cellules fortes contre cette proie, et du double", () => {
    expect(good.length).toBeGreaterThan(0);
    for (const id of TROOP_IDS) expect(counterOf(prey, id)).toBe(good.includes(id) ? 200 : null);
  });

  it("une cellule de branche que le moteur double contre la branche du rival porte le ×2", () => {
    const SEASON = 1_800_000_000_000;
    const late = {
      ...createPlayer(7, SEASON, SEASON + 20 * DAY_MS, { worldSeed: 27, slot: 4 }),
      tier: 9,
    };
    const shell = oceanRivals(late).find(
      (rival) => !rival.human && rivalPaths(late, rival.id, late.now).body === "shell",
    );
    if (shell === undefined) throw new Error("un rival de corps « shell » attendu");
    expect(STRONG_AGAINST.volvox).toBeNull();
    expect(counterOf(rivalFight(late, shell), "volvox")).toBe(200);
  });

  it("un combat qui n'accorde pas cet avantage ne l'annonce pas", () => {
    const flat = { ...prey, force: (party: Party) => party[good[0] ?? STRONG] };
    expect(counterOf(flat, good[0] ?? STRONG)).toBeNull();
  });
});

describe("la force contre un rival, celle du moteur (T1-17)", () => {
  it("un organisme simulé : ses branches du jour comptent, comme dans resolveRaid", () => {
    const SEASON = 1_800_000_000_000;
    const state = {
      ...createPlayer(7, SEASON, SEASON + 20 * DAY_MS, { worldSeed: 27, slot: 4 }),
      tier: 9,
    };
    const party = partyOf(Object.fromEntries(TROOP_IDS.map((id) => [id, 5])));
    const rivals = oceanRivals(state).filter((rival) => !rival.human);
    expect(rivals.length).toBeGreaterThan(0);
    for (const rival of rivals) {
      const paths = rivalPaths(state, rival.id, state.now);
      expect(rivalFight(state, rival).force(party)).toBe(
        raidForce(party, rival.kind, false, paths),
      );
    }
    // Au moins un organisme a une branche qui change la force : la prévision la voit.
    const countered = rivals.some(
      (rival) =>
        raidForce(party, rival.kind, false, rivalPaths(state, rival.id, state.now)) !==
        raidForce(party, rival.kind, false),
    );
    expect(countered).toBe(true);
  });
});

describe("contre un joueur espionné, la défense du rapport n'est pas une garde exacte (T1-18)", () => {
  // Le duel compte l'attaque contre les branches du défenseur, la défense contre celles de
  // l'attaquant, ses renforts arrivés à temps, et sa partie a bougé depuis le rapport : la
  // défense vue par l'espion n'est qu'un repère.
  const SEASON = 1_800_000_000_000;
  const base = {
    ...createPlayer(7, SEASON, SEASON + 20 * DAY_MS, { worldSeed: 27, slot: 4 }),
    tier: 9,
  };
  const simulated = oceanRivals(base).find((rival) => !rival.human);
  if (simulated === undefined) throw new Error("aucun rival");
  const rival = { ...simulated, human: true };
  const spied = {
    ...base,
    intel: {
      [rival.id]: {
        at: base.now,
        level: 3,
        total: 0,
        sugar: 0,
        bricks: 0,
        proteins: 0,
        defense: 40,
        troopsLow: 0,
        troopsHigh: 0,
        troops: null,
        shieldUntil: 0,
      },
    },
  };
  const all = partyOf(Object.fromEntries(TROOP_IDS.map((id) => [id, 50])));

  it("la défense du rapport se montre, sans verdict sûr", () => {
    const found = rivalFight(spied, rival);
    expect(found.guard).toEqual({ known: "report", value: 40 });
    expect(guardText(found.guard, "fr")).toBe("40");
    // Aucun groupe, si faible ou si fort soit-il, n'est donné gagnant ni perdant d'avance.
    for (const count of [1, 2, 5, 20, 50]) {
      const party = partyOf(Object.fromEntries(TROOP_IDS.map((id) => [id, count])));
      expect(verdictOf(found, party)).toBe("maybe");
    }
  });

  it("« Juste assez » prend le plus petit groupe qui dépasse la défense du rapport", () => {
    const found = rivalFight(spied, rival);
    const best = justEnough(found, all);
    if (best === null) throw new Error("un groupe attendu");
    expect(found.force(best)).toBeGreaterThan(40);
    for (const id of TROOP_IDS.filter((one) => best[one] > 0))
      expect(found.force({ ...best, [id]: best[id] - 1 })).toBeLessThanOrEqual(40);
    expect(verdictOf(found, best)).toBe("maybe");
    expect(shortfall(found, best, all)).toBeNull();
  });

  it("« Ajouter » vise la même défense que « Juste assez »", () => {
    const found = rivalFight(spied, rival);
    const one = partyOf({ hunter: 1 });
    const missing = shortfall(found, one, all);
    if (missing === null || missing.add === null) throw new Error("un ajout attendu");
    const { troop, count } = missing.add;
    expect(missing.need).toBe(41 - found.force(one));
    expect(found.force({ ...one, [troop]: one[troop] + count })).toBeGreaterThan(40);
    expect(found.force({ ...one, [troop]: one[troop] + count - 1 })).toBeLessThanOrEqual(40);
  });

  it("sans espionnage, rien ; contre un organisme simulé espionné ou non, jamais un « rapport »", () => {
    expect(rivalFight(base, rival).guard).toEqual({ known: "none" });
    expect(rivalFight(base, simulated).guard.known).not.toBe("report");
  });
});

describe("la prévision en icônes et chiffres (ADR 0143)", () => {
  it("chaque verdict a son icône ; la marge s'écrit signée, la phrase est dite à voix haute", () => {
    expect(new Set(Object.values(FORECAST_ICONS)).size).toBe(5);
    // Un groupe vide se voit aussi : l'icône des cellules filles, à côté du bouton éteint.
    expect(FORECAST_ICONS.empty).toBe("cells");
    expect(forecastVoice("win", 4, "fr")).toBe("Victoire prévue · +4");
    expect(forecastVoice("unknown", null, "en")).toBe("Guard unknown");
    expect(guardText({ known: "range", low: 10, high: 20 }, "fr")).toBe("10–20");
  });
});

describe("contre le monde, la garde est exacte", () => {
  const state = {
    ...createPlayer(7, 1_800_000_000_000, 1_800_000_000_000 + 5 * DAY_MS, {
      worldSeed: 27,
      slot: 4,
    }),
    tier: 9,
  };

  it("une proie : la force et la garde de core, sans la bulle attrapée", () => {
    const prey = cutTargets(state, { prey: true, world: false, predators: false }, CUT_LIMITS).find(
      (target) => target.kind === "prey",
    );
    if (prey?.kind !== "prey") throw new Error("aucune proie");
    const found = fightOf(state, prey);
    expect(found?.guard).toEqual({
      known: "exact",
      value: foePower(state, preyOffer(prey.prey, state).power),
    });
    const party = army(3, 1);
    expect(found?.force(party)).toBe(huntForce(party, prey.prey.kind, false));
  });

  it("le tableau trié par garde : la plus faible d'abord, aucune ligne perdue", () => {
    const rows = cutTargets(state, { prey: true, world: true, predators: true }, CUT_LIMITS);
    const sorted = byGuard(state, rows);
    expect(sorted).toHaveLength(rows.length);
    expect(new Set(sorted)).toEqual(new Set(rows));
    const guards = sorted.map((target) => tableGuard(state, target));
    expect(guards).toEqual([...guards].sort((a, b) => a - b));
    expect(new Set(guards).size).toBeGreaterThan(1);
  });

  it("un lieu se récolte : pas de combat", () => {
    const place = cutTargets(state, { prey: false, world: false, predators: false }, CUT_LIMITS)[0];
    if (place === undefined) throw new Error("aucun lieu");
    expect(fightOf(state, place)).toBeNull();
    expect(tableVerdict(state, place)).toBe("harvest");
  });
});
