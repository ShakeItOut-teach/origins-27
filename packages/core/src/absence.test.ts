import { BALANCE, BANNER_IDS, RESOURCE_IDS, TROOP_IDS } from "@o27/data";
import type { BannerId } from "@o27/data";
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import {
  DAY_MS,
  MICRO,
  advance,
  applyOrder,
  capacity,
  createPlayer,
  deserializeState,
  humanCard,
  oceanRivals,
  partyOf,
  resolveDuel,
  serializeState,
  stampPresence,
  summarizeAbsence,
  withCrowd,
  worthTelling,
} from "./index";
import type { AbsenceSummary, PlayerState, Report } from "./index";
import { firstSortie } from "./sorties";
import { formerSave } from "./save-former.fixture";

const SEASON = 1_800_000_000_000;
/** Jour 10, midi : alliances ouvertes, océan ouvert. */
const NOW = SEASON + 9 * DAY_MS + 12 * 3_600_000;
const HOUR = 3_600_000;

function flag(index: number): BannerId {
  const found = BANNER_IDS[index];
  if (found === undefined) throw new Error("bannière attendue");
  return found;
}

/** Un humain du palier 9, avec des chasseuses et des réserves à moitié pleines. */
function human(seed: number, slot: number, hunters: number, banner: BannerId): PlayerState {
  const born = createPlayer(seed, SEASON, NOW, { worldSeed: 27, slot });
  const ready: PlayerState = {
    ...born,
    organelles: { ...born.organelles, vacuole: born.organelles.vacuole + 30 },
    tier: 9,
    energy: BALANCE.energy.max,
    troops: partyOf({ hunter: hunters }),
    shieldUntil: 0,
    nextRaidAt: NOW + 20 * DAY_MS,
  };
  const half = (id: "sugar" | "bricks" | "proteins"): number => Math.floor(capacity(ready, id) / 2);
  const step = advance(
    {
      ...ready,
      resources: { sugar: half("sugar"), bricks: half("bricks"), proteins: half("proteins") },
    },
    NOW,
  ).state;
  if (step.alliance === null) throw new Error("alliance attendue");
  return { ...step, alliance: { ...step.alliance, banner } };
}

/** Alice attaque Bob avec 40 chasseuses ; Bob en a 10. Bob a été vu juste avant. */
function duel() {
  const alone = human(7, 4, 40, flag(0));
  const near = oceanRivals(alone)[0];
  if (near === undefined) throw new Error("voisin attendu");
  const bob0 = human(8, Number(near.id.slice(2)), 10, flag(1));
  const alice = withCrowd(alone, { cards: [humanCard(bob0)] });
  const bob = stampPresence(withCrowd(bob0, { cards: [humanCard(alone)] }), NOW);
  const sent = applyOrder(
    alice,
    { type: "sendRaid", rival: `o:${String(bob.slot)}`, party: partyOf({ hunter: 40 }) },
    NOW,
    { opponent: bob },
  );
  if (!sent.ok) throw new Error("envoi attendu");
  const result = resolveDuel({ attack: "x", attacker: sent.state, defender: bob, helpers: [] });
  return { bob, sent: sent.state, result };
}

function sum(record: Readonly<Record<string, number>>): number {
  return Object.values(record).reduce((total, value) => total + value, 0);
}

const NOTHING: Report = {
  at: 0,
  kind: "hunt",
  won: false,
  who: "",
  sugar: 0,
  bricks: 0,
  proteins: 0,
  lost: 0,
  troops: 0,
};

describe("le cliché de présence", () => {
  it("une partie neuve n'en a pas ; le poser fige ce que le joueur a, à cet instant", () => {
    const state = createPlayer(7, SEASON, NOW);
    expect(state.presence).toBeNull();
    const seen = stampPresence(state, NOW);
    expect(seen.presence).toEqual({
      at: NOW,
      resources: state.resources,
      organelles: state.organelles,
      tier: state.tier,
    });
    // L'état reçu n'est pas touché.
    expect(state.presence).toBeNull();
  });

  it("ni le temps, ni un ordre, ni un combat ne le changent", () => {
    const { bob, result } = duel();
    const presence = bob.presence;
    expect(presence).not.toBeNull();
    expect(advance(bob, NOW + 8 * HOUR).state.presence).toBe(presence);
    const tapped = applyOrder(bob, { type: "harvest", taps: 3 }, NOW + 1000);
    expect(tapped.ok && tapped.state.presence).toBe(presence);
    expect(result.defender.state.presence).toBe(presence);
  });

  it("se sauvegarde et se relit à l'identique", () => {
    const seen = stampPresence(createPlayer(7, SEASON, NOW), NOW);
    const text = serializeState(seen);
    expect(deserializeState(text)).toEqual(seen);
    expect(serializeState(deserializeState(text))).toBe(text);
    // Sans cliché, rien n'est écrit.
    expect(serializeState(createPlayer(7, SEASON, NOW))).not.toContain("presence");
  });

  it("un cliché abîmé est refusé", () => {
    const text = serializeState(stampPresence(createPlayer(7, SEASON, NOW), NOW));
    const good = `"presence":{"at":${String(NOW)}`;
    expect(text).toContain(good);
    for (const bad of [
      `"presence":{"at":-1`,
      `"presence":{"at":"${String(NOW)}"`,
      `"presence":{"at":1.5`,
    ]) {
      expect(() => deserializeState(text.replace(good, bad))).toThrow(TypeError);
    }
    const raw = JSON.parse(text) as { presence: Record<string, unknown> };
    const presence = raw.presence;
    for (const broken of [
      7,
      { ...presence, tier: -1 },
      { ...presence, resources: { sugar: 1 } },
      { ...presence, organelles: { nucleus: 1 } },
      { at: NOW, tier: 0 },
    ]) {
      expect(() => deserializeState(JSON.stringify({ ...raw, presence: broken }))).toThrow(
        TypeError,
      );
    }
    // Avant la version 21, le cliché n'existait pas : il est ignoré.
    const old = deserializeState(formerSave(text, 20));
    expect(old.presence).toBeNull();
  });
});

describe("le bilan d'une absence", () => {
  it("un duel écrit pendant l'absence y figure, et le pillage compte en perte", () => {
    const { result } = duel();
    // Ce que la file des combats écrit dans la partie de Bob, à l'heure du combat.
    const written = result.defender.state;
    const report = written.reports[0];
    expect(report?.kind).toBe("defense");
    expect(report?.won).toBe(false);
    // Bob revient une heure après le combat : la partie chargée contient déjà le duel.
    const back = advance(written, written.now + HOUR).state;
    const summary = summarizeAbsence(back, written);
    expect(summary.since).toBe(NOW);
    expect(summary.elapsedMs).toBe(back.now - NOW);
    expect(summary.attacksSuffered).toBe(1);
    expect(summary.attacksRepelled).toBe(0);
    for (const id of RESOURCE_IDS) {
      expect(summary.lost[id]).toBeGreaterThanOrEqual(report?.[id] ?? 0);
    }
    expect(report?.sugar).toBeGreaterThan(0);
    // Ses chasseuses tombées au combat, par type.
    const fell = result.summary?.defenderLost ?? 0;
    expect(fell).toBeGreaterThan(0);
    expect(summary.troops.hunter).toEqual({ home: 10 - fell, away: 0, lost: fell });
    expect(worthTelling(summary)).toBe(true);
    // L'ancien calcul, parti de la partie chargée, ne voyait pas le combat.
    expect(written.now).toBeGreaterThan(NOW);
  });

  it("ce qui est gagné moins ce qui est perdu est exactement la différence", () => {
    const { bob, sent, result } = duel();
    const raid = firstSortie(result.attacker.state, "raid");
    if (raid === null) throw new Error("attaque attendue");
    fc.assert(
      fc.property(fc.integer({ min: 0, max: 30 * HOUR }), (extra) => {
        const cases: [PlayerState, PlayerState][] = [
          [stampPresence(sent, sent.now), result.attacker.state],
          [bob, result.defender.state],
        ];
        for (const [seen, written] of cases) {
          const start = { ...written, presence: seen.presence };
          const after = advance(start, Math.max(raid.returnsAt, start.now) + extra).state;
          const summary = summarizeAbsence(after, start);
          for (const id of RESOURCE_IDS) {
            const before = seen.presence?.resources[id] ?? 0;
            expect(summary.gained[id] - summary.lost[id]).toBe(after.resources[id] - before);
            expect(summary.gained[id]).toBeGreaterThanOrEqual(0);
            expect(summary.lost[id]).toBeGreaterThanOrEqual(0);
          }
        }
      }),
      { seed: 27, numRuns: 12 },
    );
  });

  it("les troupes par type : en route, puis rentrées avec leur butin et leurs pertes", () => {
    const { sent, result } = duel();
    const seen = stampPresence(sent, NOW);
    const fought = { ...result.attacker.state, presence: seen.presence };
    const lost = result.summary?.attackerLost ?? 0;
    expect(lost).toBeGreaterThan(0);
    // Le combat est joué, les survivantes sont encore en route.
    const away = summarizeAbsence(fought, fought);
    expect(away.troops.hunter).toEqual({ home: 0, away: 40 - lost, lost: 0 });
    expect(away.raidsWon).toBe(0);
    // Rentrées : le butin compte en gain, les pertes par type.
    const raid = firstSortie(fought, "raid");
    if (raid === null) throw new Error("attaque attendue");
    const home = advance(fought, raid.returnsAt + 1000).state;
    const summary = summarizeAbsence(home, fought);
    expect(summary.raidsWon).toBe(1);
    expect(summary.raidsLost).toBe(0);
    expect(summary.troops.hunter).toEqual({ home: 40 - lost, away: 0, lost });
    expect(summary.lostOther).toBe(0);
    expect(summary.gained.sugar).toBeGreaterThanOrEqual(raid.sugar);
    for (const id of TROOP_IDS) {
      if (id !== "hunter") expect(summary.troops[id]).toEqual({ home: 0, away: 0, lost: 0 });
    }
    expect(worthTelling(summary)).toBe(true);
  });

  it("des pertes sans détail par type : une chasse, une attaque d'avant les rapports détaillés", () => {
    const start = stampPresence(createPlayer(7, SEASON, NOW), NOW);
    const after: PlayerState = {
      ...start,
      now: NOW + HOUR,
      reports: [
        { ...NOTHING, at: NOW + 30, kind: "hunt", troops: 3 },
        { ...NOTHING, at: NOW + 20, kind: "raid", troops: 2 },
        { ...NOTHING, at: NOW + 10, kind: "famine", troops: 5 },
        // Avant le cliché : déjà vu, il ne compte pas.
        { ...NOTHING, at: NOW - 10, kind: "hunt", troops: 7 },
      ],
    };
    const summary = summarizeAbsence(after, start);
    expect(summary.lostOther).toBe(5);
    expect(summary.troopsStarved).toBe(5);
    expect(summary.raidsLost).toBe(1);
    expect(sum(Object.fromEntries(TROOP_IDS.map((id) => [id, summary.troops[id].lost])))).toBe(0);
    expect(worthTelling(summary)).toBe(true);
  });

  it("sans cliché (une partie d'avant), la partie chargée sert de départ", () => {
    const loaded = createPlayer(7, SEASON, NOW);
    const after: PlayerState = {
      ...loaded,
      now: NOW + 2 * HOUR,
      tier: 2,
      organelles: { ...loaded.organelles, mitochondrion: 1 },
      resources: { ...loaded.resources, sugar: 5 * MICRO },
      reports: [
        { ...NOTHING, at: NOW + HOUR, kind: "harvest", won: true, sugar: 3 * MICRO },
        { ...NOTHING, at: NOW, kind: "harvest", won: true, sugar: 9 * MICRO },
      ],
    };
    const summary = summarizeAbsence(after, loaded);
    expect(summary.since).toBe(NOW);
    expect(summary.elapsedMs).toBe(2 * HOUR);
    expect(summary.constructionsDone).toEqual([{ organelle: "mitochondrion", level: 1 }]);
    expect(summary.tiersReached).toEqual([1, 2]);
    // Le rapport à l'instant même du cliché compte : la partie l'a peut-être reçu à cette heure-là.
    expect(summary.expeditionsBack).toBe(2);
    expect(summary.gained.sugar).toBe(12 * MICRO);
    expect(summary.lost.sugar).toBe(7 * MICRO);
  });

  it("un retour où il n'y a eu que de la production n'est pas à raconter", () => {
    const base = createPlayer(7, SEASON, NOW);
    const seen = stampPresence(
      { ...base, tier: 1, organelles: { ...base.organelles, mitochondrion: 1 } },
      NOW,
    );
    const after = advance(seen, NOW + 8 * HOUR).state;
    const summary = summarizeAbsence(after, seen);
    expect(summary.gained.sugar).toBeGreaterThan(0);
    expect(worthTelling(summary)).toBe(false);
    // Un chantier fini, lui, se raconte, même après une minute.
    const built = { ...after, now: NOW + 60_000, organelles: { ...after.organelles, ribosome: 1 } };
    expect(worthTelling(summarizeAbsence(built, seen))).toBe(true);
  });

  it("un bilan venu d'un serveur d'avant, sans les champs nouveaux, se lit encore", () => {
    const old = {
      elapsedMs: HOUR,
      gained: { sugar: 0, bricks: 0, proteins: 0 },
      constructionsDone: [],
      tiersReached: [],
      expeditionsBack: 0,
      attacksRepelled: 0,
      attacksSuffered: 0,
      troopsStarved: 0,
    };
    expect(worthTelling(old)).toBe(false);
    expect(worthTelling({ ...old, attacksRepelled: 1 })).toBe(true);
    const fresh: AbsenceSummary = summarizeAbsence(
      createPlayer(7, SEASON, NOW),
      createPlayer(7, SEASON, NOW),
    );
    expect(worthTelling(fresh)).toBe(false);
    expect(worthTelling({ ...fresh, escortsFought: 1 })).toBe(true);
  });
});
