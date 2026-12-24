import {
  advance,
  applyOrder,
  createPlayer,
  duelsAt,
  isAlly,
  nearRivals,
  partyOf,
  spiedLevel,
  spiesAt,
  spyCapacity,
  withCrowd,
} from "@o27/core";
import type { PlayerState, Rival, VersusContext } from "@o27/core";
import { BALANCE } from "@o27/data";
import { describe, expect, it } from "vitest";
import { allied, neighbour, NOW, SEASON, withHuman } from "./neighbours.fixture";
import { raidSituation, relationOf, spyFoiled, spyingOn } from "./rivalView";
import { fillText, translate } from "./text";

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const VERSUS = BALANCE.rivals.versus;

const receptors = (state: PlayerState, receptor: number, spies = 2): PlayerState => ({
  ...state,
  organelles: { ...state.organelles, receptor },
  spies,
  spiesAt: state.now,
});

const reported = (state: PlayerState, rival: Rival, level: number, left = HOUR): PlayerState => ({
  ...state,
  spiedUntil: { [rival.id]: state.now + left },
  spyLevels: { [rival.id]: level },
});

function spy(state: PlayerState, rival: Rival, context: VersusContext = {}): PlayerState {
  const done = applyOrder(state, { type: "spyRival", rival: rival.id }, state.now, context);
  if (!done.ok) throw new Error(`espionnage refusé : ${done.error}`);
  return done.state;
}

describe("espionner un rival", () => {
  const base = allied();
  const rival = neighbour(base);

  it("ce qu'on peut espionner : jamais un allié, et rien de plus quand le rapport est au niveau atteint", () => {
    const state = receptors(base, 3);
    expect(spyingOn(state, neighbour(state, true)).more).toBe(false);
    expect(spyingOn(receptors(base, 0), rival).more).toBe(false);
    expect(spyingOn(state, rival)).toMatchObject({
      more: true,
      level: 0,
      probes: spiesAt(state, state.now).spies,
      most: spyCapacity(state),
    });
    const seen = reported(state, rival, 3);
    expect(spyingOn(seen, rival).more).toBe(false);
    expect(spyingOn(reported(state, rival, 2), rival).more).toBe(true);
    expect(spyingOn({ ...seen, now: seen.now + 2 * HOUR }, rival).more).toBe(true);
  });

  it("avec l'Œil, on peut espionner de nouveau tant que le rapport est sous le niveau d'espion", () => {
    const eye = {
      ...receptors(base, 5),
      paths: { ...base.paths, sense: { path: "ocellus", at: base.now } as const },
    };
    expect(spyingOn(reported(eye, rival, 6), rival).more).toBe(true);
    expect(spyingOn(reported(eye, rival, 7), rival).more).toBe(false);
  });

  it("une espèce trop jeune ne s'espionne pas", () => {
    const young = withHuman(receptors(base, 5), rival, { tier: 5 });
    expect(spyingOn(young.state, young.rival).more).toBe(false);
    const grown = withHuman(receptors(base, 5), rival, { tier: 6 });
    expect(spyingOn(grown.state, grown.rival).more).toBe(true);
  });

  it("un rapport expiré n'est pas un espionnage déjoué", () => {
    const early = { ...base, seasonStart: base.now };
    const spied = spy(receptors(early, 5), rival);
    expect(spiedLevel(spied, rival.id)).toBe(5);
    const late = advance(spied, spied.now + 2 * HOUR + 1000).state;
    expect(spiedLevel(late, rival.id)).toBe(0);
    expect(spyFoiled(late, rival.id)).toBe(false);

    const foiled = spy(receptors({ ...base, seasonStart: base.now - 20 * 24 * HOUR }, 1), rival);
    expect(spyFoiled(foiled, rival.id)).toBe(true);
    expect(spyFoiled(spy(receptors(foiled, 30), rival), rival.id)).toBe(false);
  });

  it("contre un vrai joueur, l'échec se lit dans le rapport rendu par le serveur, même avec un rapport plus ancien", () => {
    const human = withHuman(receptors(base, 4), rival);
    const slot = Number(rival.id.slice(2));
    const born = createPlayer(8, SEASON, NOW, { worldSeed: 27, slot });
    const opponent = {
      ...born,
      tier: 6,
      organelles: { ...born.organelles, receptor: 9 },
    };
    const older = reported(human.state, human.rival, 3);
    expect(spyFoiled(spy(older, human.rival), rival.id)).toBe(false);
    const foiled = spy(older, human.rival, { opponent });
    expect(spiedLevel(foiled, rival.id)).toBe(3);
    expect(spyFoiled(foiled, rival.id)).toBe(true);
  });
});

describe("ce que la fiche sait d'une attaque", () => {
  const base = allied();
  const near = neighbour(base);
  const block = (state: PlayerState, rival: Rival): string | null =>
    raidSituation(state, rival, 5, "fr").humanBlock;

  it.each([
    ["trop jeune", {}, { tier: 5 }, translate("fr", "versus.newcomer")],
    ["trop faible", { troops: partyOf({ hunter: 4000 }) }, {}, translate("fr", "versus.tooWeak")],
    [
      "déjà attaquée assez de fois",
      {
        duels: {
          ...duelsAt(base, NOW),
          targets: { [near.id.slice(2)]: VERSUS.perTargetPerDay },
        },
      },
      {},
      fillText(translate("fr", "versus.tooOften"), { n: String(VERSUS.perTargetPerDay) }),
    ],
    [
      "protégée",
      {},
      { shieldUntil: NOW + 40 * MINUTE },
      fillText(translate("fr", "versus.shielded"), { t: "40 min" }),
    ],
    ["attaquable", {}, {}, null],
  ] as const)("chaque garde-fou entre joueurs a sa phrase : %s", (_, mine, theirs, said) => {
    const human = withHuman({ ...base, ...mine }, near, theirs);
    expect(block(human.state, human.rival)).toBe(said);
  });

  it.each([
    [119 * MINUTE, "1 h 59"],
    [50 * HOUR, "50 h"],
    [1499 * MINUTE, "24 h 59"],
    [4319 * MINUTE, "71 h 59"],
  ])("une protection dit le temps qui reste, jamais moins", (left, said) => {
    const human = withHuman(base, near, { shieldUntil: NOW + left });
    expect(block(human.state, human.rival)).toBe(
      fillText(translate("fr", "versus.shielded"), { t: said }),
    );
  });

  it("avant le palier des duels, un vrai joueur ne s'attaque pas", () => {
    const human = withHuman(base, near);
    const early = { ...human.state, tier: VERSUS.tier - 1 };
    expect(block(early, human.rival)).toBe(translate("fr", "state.human"));
  });

  it("rien n'arrête une attaque contre un rival simulé à cause d'un garde-fou entre joueurs", () => {
    expect(near.human).toBe(false);
    expect(block(base, near)).toBeNull();
  });

  it("la fiche sait si le rival est un allié, combien de temps il reste fermé et ce que coûte l'attaque", () => {
    const closed = { ...base, placeReadyAt: { [near.id]: NOW + HOUR } };
    expect(raidSituation(closed, near, 7, "fr")).toMatchObject({
      rival: near.id,
      ally: false,
      closedFor: HOUR,
      energy: 7,
    });
    const past = { ...base, placeReadyAt: { [near.id]: NOW - HOUR } };
    expect(raidSituation(past, near, 7, "fr").closedFor).toBe(0);
    expect(raidSituation(base, neighbour(base, true), 7, "fr").ally).toBe(true);
  });

  it("le lien avec un rival : allié, neutre, en guerre, ou aucun", () => {
    const mine = base.alliance?.banner;
    const other = nearRivals(base).find((one) => one.banner !== null && !isAlly(base, one));
    if (mine === undefined || other?.banner === undefined || other.banner === null)
      throw new Error("deux bannières attendues");
    expect(relationOf(base, neighbour(base, true).id)).toBe("ally");
    expect(relationOf(base, other.id)).toBe("neutral");
    const wars = [[mine, other.banner]] as const;
    const atWar = withCrowd(base, { cards: [], politics: { leaders: {}, wars, votes: {} } });
    expect(relationOf(atWar, other.id)).toBe("enemy");
    expect(relationOf({ ...base, alliance: null }, other.id)).toBeNull();
    expect(relationOf(base, "r:1:2")).toBeNull();
  });
});
