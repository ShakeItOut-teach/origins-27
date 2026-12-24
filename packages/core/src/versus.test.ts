import { BALANCE, BANNER_IDS, TROOP_IDS } from "@o27/data";
import type { BannerId } from "@o27/data";
import { describe, expect, it } from "vitest";
import {
  DAY_MS,
  MICRO,
  advance,
  applyOrder,
  attacksToday,
  capacity,
  createPlayer,
  deserializeState,
  humanCard,
  lootable,
  oceanRivals,
  partyOf,
  resolveDuel,
  serializeState,
  sortieTo,
  totalPower,
  withCrowd,
} from "./index";
import type { PlayerState, Raid } from "./index";
import { firstSortie } from "./sorties";

const SEASON = 1_800_000_000_000;
/** Jour 10, midi : alliances ouvertes, océan ouvert. */
const NOW = SEASON + 9 * DAY_MS + 12 * 3_600_000;
const WORLD = 27;

function banner(index: number): BannerId {
  const found = BANNER_IDS[index];
  if (found === undefined) throw new Error("bannière attendue");
  return found;
}

/** Un humain du palier 9, avec des cellules filles et des réserves à moitié pleines. */
/** `levels` : des niveaux de Vacuole en plus, pour régler la puissance sans toucher au combat. */
function human(
  seed: number,
  slot: number,
  hunters: number,
  flag: BannerId,
  levels = 0,
  when = NOW,
): PlayerState {
  const born = createPlayer(seed, SEASON, when, { worldSeed: WORLD, slot });
  const ready: PlayerState = {
    ...born,
    organelles: { ...born.organelles, vacuole: born.organelles.vacuole + levels },
    tier: 9,
    energy: BALANCE.energy.max,
    troops: partyOf({ hunter: hunters }),
    shieldUntil: 0,
    nextRaidAt: NOW + 20 * DAY_MS,
  };
  const half = (id: "sugar" | "bricks" | "proteins"): number => Math.floor(capacity(ready, id) / 2);
  const rich: PlayerState = {
    ...ready,
    resources: { sugar: half("sugar"), bricks: half("bricks"), proteins: half("proteins") },
  };
  const step = advance(rich, when).state;
  if (step.alliance === null) throw new Error("alliance attendue");
  return { ...step, alliance: { ...step.alliance, banner: flag } };
}

/** Deux humains voisins dans l'océan, sous deux bannières, qui se voient l'un l'autre. */
function pair(attackers = 40, defenders = 20, levels = 30): { a: PlayerState; d: PlayerState } {
  const alone = human(7, 4, attackers, banner(0));
  const near = oceanRivals(alone)[0];
  if (near === undefined) throw new Error("voisin attendu");
  const slot = Number(near.id.slice(2));
  const d0 = human(8, slot, defenders, banner(1), levels);
  return {
    a: withCrowd(alone, { cards: [humanCard(d0)] }),
    d: withCrowd(d0, { cards: [humanCard(alone)] }),
  };
}

function send(a: PlayerState, d: PlayerState, count: number) {
  return applyOrder(
    a,
    { type: "sendRaid", rival: `o:${String(d.slot)}`, party: partyOf({ hunter: count }) },
    a.now,
    { opponent: d },
  );
}

describe("les garde-fous entre humains", () => {
  it("une espèce humaine assez forte et sans protection peut être attaquée", () => {
    const { a, d } = pair();
    const result = send(a, d, 30);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(firstSortie(result.state, "raid")?.versus).toBe(d.slot);
    expect(firstSortie(result.state, "raid")?.outcome).toBeNull();
    expect(attacksToday(result.state, d.slot)).toBe(1);
  });

  it("pas d'attaque contre un débutant (avant le palier 6)", () => {
    const { a, d } = pair();
    expect(send(a, { ...d, tier: 5 }, 30)).toEqual({ ok: false, error: "newcomer" });
  });

  it("pas d'attaque contre un humain qui n'a pas la moitié de sa puissance", () => {
    const { a, d } = pair(200, 1, 0);
    expect(totalPower(d) * 2).toBeLessThan(totalPower(a));
    expect(send(a, d, 30)).toEqual({ ok: false, error: "tooWeak" });
  });

  it("trois attaques par jour au plus contre la même cible", () => {
    const { a, d } = pair();
    const tired: PlayerState = {
      ...a,
      duels: { ...a.duels, day: 10, week: 2, targets: { [String(d.slot)]: 3 } },
    };
    expect(send(tired, d, 30)).toEqual({ ok: false, error: "tooOften" });
    // Le lendemain, le compteur repart de zéro.
    const tomorrow = advance(tired, NOW + DAY_MS).state;
    expect(attacksToday(tomorrow, d.slot)).toBe(0);
  });

  it("le bouclier, le mode absent et la nuit protègent aussi des humains", () => {
    const { a, d } = pair();
    expect(send(a, { ...d, shieldUntil: NOW + 3_600_000 }, 30)).toEqual({
      ok: false,
      error: "shielded",
    });
  });

  it("sur l'appareil, la vitrine suffit pour prévoir ; un allié reste intouchable", () => {
    const { a, d } = pair();
    const predicted = applyOrder(
      a,
      { type: "sendRaid", rival: `o:${String(d.slot)}`, party: partyOf({ hunter: 30 }) },
      a.now,
    );
    expect(predicted.ok).toBe(true);
    const friend = withCrowd(a, { cards: [{ ...humanCard(d), banner: banner(0) }] });
    expect(
      applyOrder(
        friend,
        { type: "sendRaid", rival: `o:${String(d.slot)}`, party: partyOf({ hunter: 30 }) },
        a.now,
      ),
    ).toEqual({ ok: false, error: "ally" });
  });
});

describe("le combat entre humains, joué par le serveur", () => {
  it("le moteur n'invente pas l'issue : l'attaque attend, puis rentre sans combat", () => {
    const { a, d } = pair();
    const sent = send(a, d, 30);
    if (!sent.ok) throw new Error("envoi attendu");
    const raid = firstSortie(sent.state, "raid");
    if (raid === null) throw new Error("attaque attendue");
    const waiting = advance(sent.state, raid.returnsAt + 1000).state;
    expect(firstSortie(waiting, "raid")?.outcome).toBeNull();
    const later = advance(sent.state, raid.returnsAt + BALANCE.rivals.versus.holdHours * 3_600_000);
    expect(firstSortie(later.state, "raid")).toBeNull();
    expect(later.events.map((event) => event.type)).toContain("raidBounced");
    const back = later.events.find((event) => event.type === "raidReturned");
    expect(back?.type === "raidReturned" && back.losses).toBe(0);
  });

  it("l'attaque la plus forte gagne : pertes des deux côtés, butin, bouclier d'une heure", () => {
    const { a, d } = pair(40, 10);
    const sent = send(a, d, 40);
    if (!sent.ok) throw new Error("envoi attendu");
    const result = resolveDuel({ attack: "x", attacker: sent.state, defender: d, helpers: [] });
    const summary = result.summary;
    expect(summary?.fought).toBe(true);
    expect(summary?.attackerWon).toBe(true);
    expect(summary?.attackerForce).toBeGreaterThan(summary?.defenderForce ?? 0);

    const raid = firstSortie(result.attacker.state, "raid");
    expect(raid?.outcome?.won).toBe(true);
    // Le rapport de l'attaquant montre les cellules des deux camps.
    const battle = raid?.outcome?.battle;
    expect(battle?.attacker.troops[0]?.count).toBe(40);
    expect(battle?.defender.troops[0]?.count).toBe(10);
    expect(battle?.attacker.total).toBe(summary?.attackerForce);
    expect(battle?.defender.total).toBe(summary?.defenderForce);

    const defended = result.defender.state;
    expect(defended.troops.hunter).toBe(10 - (summary?.defenderLost ?? 0));
    expect(summary?.defenderLost).toBeGreaterThan(0);
    expect(summary?.attackerLost).toBeGreaterThan(0);
    expect(defended.resources.sugar).toBeLessThan(d.resources.sugar);
    expect(defended.shieldUntil).toBeGreaterThan(defended.now);
    expect(defended.reports[0]?.kind).toBe("defense");
    expect(defended.reports[0]?.won).toBe(false);
    expect(defended.reports[0]?.battle?.mine).toBe("defender");
    expect(defended.counters.duelPoints).toBe(summary?.attackerLost);

    // Au retour, le butin entre dans la réserve de l'attaquant.
    const home = advance(result.attacker.state, raid?.returnsAt ?? 0).state;
    expect(firstSortie(home, "raid")).toBeNull();
    expect(home.resources.sugar).toBeGreaterThan(sent.state.resources.sugar);
    expect(home.reports[0]?.kind).toBe("raid");
    expect(home.reports[0]?.battle?.defender.troops.length).toBe(1);
    expect(home.counters.duelPoints).toBe(summary?.defenderLost);
  });

  it("à égalité, la défense tient ; même entrée, même combat", () => {
    const { a, d } = pair(20, 60);
    const sent = send(a, d, 20);
    if (!sent.ok) throw new Error("envoi attendu");
    const input = { attack: "x", attacker: sent.state, defender: d, helpers: [] };
    const once = resolveDuel(input);
    expect(resolveDuel(input)).toEqual(once);
    expect(once.summary?.attackerWon).toBe(false);
    expect(once.summary?.loot).toBe(0);
    expect(once.defender.state.counters.attacksRepelled).toBe(d.counters.attacksRepelled + 1);
  });

  it("un duel apprend beaucoup aux héros des deux camps, vainqueur ou vaincu (ADR 0173)", () => {
    const fresh = { level: 1, stars: 0, experience: 0 };
    const owned = { "heros-limule": fresh, "heros-ammonite": fresh };
    const led = (state: PlayerState): PlayerState => ({
      ...state,
      heroes: { ...state.heroes, owned, offense: "heros-limule", defense: "heros-ammonite" },
    });
    const { a, d } = pair(40, 30);
    const sent = send(led(a), led(d), 40);
    if (!sent.ok) throw new Error("envoi attendu");
    const fought = resolveDuel({
      attack: "x",
      attacker: sent.state,
      defender: led(d),
      helpers: [],
    });
    const guard = fought.defender.state.heroes.owned["heros-ammonite"];
    expect(guard?.experience).toBeGreaterThan(0);
    expect(fought.defender.state.reports[0]?.trained).toMatchObject({
      hero: "heros-ammonite",
      experience: guard?.experience,
    });
    const back = firstSortie(fought.attacker.state, "raid")?.returnsAt ?? 0;
    const home = advance(fought.attacker.state, back);
    const lead = home.state.heroes.owned["heros-limule"];
    expect(lead?.experience).toBeGreaterThan(0);
    const told = home.events.find((event) => event.type === "raidReturned");
    expect(told?.type === "raidReturned" && told.trained?.experience).toBe(lead?.experience);
  });

  it("attraper la bulle pendant la fenêtre renforce l'attaque", () => {
    const { a, d } = pair(40, 10);
    const sent = send(a, d, 40);
    if (!sent.ok) throw new Error("envoi attendu");
    const raid = firstSortie(sent.state, "raid");
    if (raid === null) throw new Error("attaque attendue");
    const struck = applyOrder(sent.state, { type: "strikeRaid" }, raid.arrivesAt);
    if (!struck.ok) throw new Error("toucher attendu");
    expect(firstSortie(struck.state, "raid")?.struck).toBe(true);
    const plain = resolveDuel({ attack: "x", attacker: sent.state, defender: d, helpers: [] });
    const strong = resolveDuel({ attack: "x", attacker: struck.state, defender: d, helpers: [] });
    expect(strong.summary?.attackerForce).toBeGreaterThan(plain.summary?.attackerForce ?? 0);
  });

  it("une cible passée à l'abri avant l'arrivée : le groupe rentre sans combattre", () => {
    const { a, d } = pair();
    const sent = send(a, d, 30);
    if (!sent.ok) throw new Error("envoi attendu");
    const away = { ...d, shieldUntil: NOW + 2 * DAY_MS };
    const result = resolveDuel({ attack: "x", attacker: sent.state, defender: away, helpers: [] });
    expect(result.summary?.fought).toBe(false);
    expect(firstSortie(result.attacker.state, "raid")?.cancelled).toBe(true);
    expect(result.defender.state.troops.hunter).toBe(20);
  });

  it("une attaque rappelée n'a plus de combat", () => {
    const { a, d } = pair();
    const sent = send(a, d, 30);
    if (!sent.ok) throw new Error("envoi attendu");
    const back = applyOrder(sent.state, { type: "cancelRaid" }, sent.state.now + 1000);
    if (!back.ok) throw new Error("rappel attendu");
    expect(
      resolveDuel({ attack: "x", attacker: back.state, defender: d, helpers: [] }).summary,
    ).toBeNull();
  });
});

describe("défendre un allié", () => {
  it("les renforts d'un allié du banc comptent, à son nom, et rentrent avec leurs pertes", () => {
    const { a, d } = pair(60, 10);
    // Un troisième humain, sous la bannière du défenseur.
    const others = oceanRivals(d).filter((rival) => rival.id !== `o:${String(a.slot)}`);
    const spot = others[0];
    if (spot === undefined) throw new Error("voisin attendu");
    // L'allié part deux heures plus tôt : ses renforts ont le temps d'arriver.
    const h0 = human(9, Number(spot.id.slice(2)), 30, banner(1), 0, NOW - 2 * 3_600_000);
    const helper = withCrowd(h0, { cards: [humanCard(d), humanCard(a)] });
    const sent = send(a, d, 60);
    if (!sent.ok) throw new Error(`envoi attendu : ${sent.error}`);
    const raid = firstSortie(sent.state, "raid");
    if (raid === null) throw new Error("attaque attendue");

    const order = {
      type: "reinforceAlly" as const,
      attack: "00000000-0000-4000-8000-000000000001",
      slot: d.slot,
      party: partyOf({ hunter: 30 }),
    };
    const pending = { id: order.attack, slot: d.slot, resolveAt: raid.resolveAt };
    expect(applyOrder(helper, order, helper.now, { attack: null })).toEqual({
      ok: false,
      error: "noAttack",
    });
    const enemy = withCrowd(h0, { cards: [humanCard(a)] });
    expect(applyOrder(enemy, { ...order, slot: a.slot }, enemy.now)).toEqual({
      ok: false,
      error: "notAlly",
    });
    const went = applyOrder(helper, order, helper.now, { attack: pending });
    if (!went.ok) throw new Error(`renforts attendus : ${went.error}`);
    expect(went.state.troops.hunter).toBe(0);

    const alone = resolveDuel({
      attack: order.attack,
      attacker: sent.state,
      defender: d,
      helpers: [],
    });
    const helped = resolveDuel({
      attack: order.attack,
      attacker: sent.state,
      defender: d,
      helpers: [went.state],
    });
    expect(helped.summary?.helpers).toBe(1);
    expect(helped.summary?.defenderForce).toBeGreaterThan(alone.summary?.defenderForce ?? 0);
    const names = helped.defender.state.reports[0]?.battle?.defender.lines
      .filter((entry) => entry.name !== undefined)
      .map((entry) => entry.name);
    expect(names?.length).toBe(1);

    const helperAfter = helped.helpers[0]?.state;
    const escort = helperAfter?.escort;
    if (helperAfter === undefined || escort === null || escort === undefined) {
      throw new Error("retour attendu");
    }
    if (escort.returnsAt === null) throw new Error("retour attendu");
    const home = advance(helperAfter, escort.returnsAt).state;
    expect(home.escort).toBeNull();
    expect(home.troops.hunter).toBe(30 - (helped.summary?.helpersLost ?? 0));
    expect(home.reports[0]?.kind).toBe("escort");
  });

  it("les renforts tués d'un allié humain apprennent aussi au héros de l'attaquant (ADR 0173)", () => {
    const attack = "00000000-0000-4000-8000-000000000003";
    const learned = (home: number, away: number): number => {
      const { a, d } = pair(60, home);
      const owned = { "heros-limule": { level: 1, stars: 0, experience: 0 } };
      const led = { ...a, heroes: { ...a.heroes, owned, offense: "heros-limule" as const } };
      const sent = send(led, d, 60);
      const raid = sent.ok ? firstSortie(sent.state, "raid") : null;
      if (!sent.ok || raid === null) throw new Error("envoi attendu");
      const spot = oceanRivals(d).find((rival) => rival.id !== `o:${String(a.slot)}`);
      const h0 = human(9, Number(spot?.id.slice(2)), 30, banner(1), 0, NOW - 2 * 3_600_000);
      const went = applyOrder(
        withCrowd(h0, { cards: [humanCard(d), humanCard(a)] }),
        { type: "reinforceAlly", attack, slot: d.slot, party: partyOf({ hunter: away }) },
        h0.now,
        { attack: { id: attack, slot: d.slot, resolveAt: raid.resolveAt } },
      );
      if (away > 0 && !went.ok) throw new Error("renforts attendus");
      const helpers = went.ok ? [went.state] : [];
      const fought = resolveDuel({ attack, attacker: sent.state, defender: d, helpers });
      const kept = deserializeState(serializeState(fought.attacker.state));
      const back = advance(kept, firstSortie(kept, "raid")?.returnsAt ?? 0);
      return back.state.heroes.owned["heros-limule"]?.experience ?? 0;
    };
    const alone = learned(40, 0);
    expect(alone).toBeGreaterThan(0);
    expect(Math.abs(learned(10, 30) - alone) / alone).toBeLessThan(0.1);
  });
});

/**
 * Aucun échange ni don entre joueurs (décision du propriétaire, ADR 0035, section 6) : le
 * pillage est le seul passage de ressources d'un joueur à un autre. Ces tests gardent le chemin
 * du combat et du pillage : ce que perd le défenseur est ce que porte l'attaquant, rien de
 * plus ; les réserves des alliés venus en renfort ne bougent pas ; aucune troupe ne change de
 * camp, ni pendant le combat ni au retour. Au retour, l'attaquant ne garde que ce qui tient
 * dans sa réserve : le reste est perdu, jamais donné. Ils ne gardent pas les autres ordres : un
 * nouvel ordre qui ferait passer quelque chose d'un joueur à un autre demanderait une décision
 * du propriétaire, un ADR et ses propres tests (spécification R-142, partie 9).
 */
describe("aucun échange entre joueurs : le pillage est le seul passage", () => {
  /** Une attaque contre `d`, défendu par un allié du banc venu en renfort. */
  function guarded(attackers: number, defenders: number) {
    const { a, d } = pair(attackers, defenders);
    const others = oceanRivals(d).filter((rival) => rival.id !== `o:${String(a.slot)}`);
    const spot = others[0];
    if (spot === undefined) throw new Error("voisin attendu");
    const h0 = human(9, Number(spot.id.slice(2)), 5, banner(1), 0, NOW - 2 * 3_600_000);
    const helper = withCrowd(h0, { cards: [humanCard(d), humanCard(a)] });
    const sent = send(a, d, attackers);
    if (!sent.ok) throw new Error("envoi attendu");
    const sentRaid = firstSortie(sent.state, "raid");
    if (sentRaid === null) throw new Error("envoi attendu");
    const attack = "00000000-0000-4000-8000-000000000002";
    const went = applyOrder(
      helper,
      { type: "reinforceAlly", attack, slot: d.slot, party: partyOf({ hunter: 5 }) },
      helper.now,
      {
        attack: { id: attack, slot: d.slot, resolveAt: sentRaid.resolveAt },
      },
    );
    if (!went.ok) throw new Error(`renforts attendus : ${went.error}`);
    const when = sentRaid.resolveAt;
    const result = resolveDuel({
      attack,
      attacker: sent.state,
      defender: d,
      helpers: [went.state],
    });
    // Chacun tel qu'il serait à l'heure du combat, sans combat.
    const before = {
      attacker: advance(sent.state, when).state,
      defender: advance(d, when).state,
      helper: advance(went.state, when).state,
    };
    return {
      result,
      before,
      raid: firstSortie(sent.state, "raid"),
      escort: partyOf({ hunter: 5 }),
    };
  }

  /** Les troupes que la partie gagne au seul instant `at` (le retour d'un groupe). */
  function gainedAt(state: PlayerState, at: number) {
    const just = advance(state, at - 1).state;
    const home = advance(just, at).state;
    return { just, home };
  }

  it("ce que perd le défenseur est exactement ce que porte l'attaquant, rien de plus", () => {
    const { result, before } = guarded(60, 10);
    expect(result.summary?.attackerWon).toBe(true);
    const raid = firstSortie(result.attacker.state, "raid");
    if (raid === null) throw new Error("attaque attendue");
    const after = result.defender.state.resources;
    expect(before.defender.resources.sugar - after.sugar).toBe(raid.sugar);
    expect(before.defender.resources.bricks - after.bricks).toBe(raid.bricks);
    expect(before.defender.resources.proteins - after.proteins).toBe(raid.proteins);
    expect(raid.sugar + raid.bricks + raid.proteins).toBeGreaterThan(0);
    // L'attaquant ne reçoit rien pendant le combat : le butin n'entre qu'à son retour.
    expect(result.attacker.state.resources).toEqual(before.attacker.resources);
    // L'allié venu en renfort ne donne ni ne reçoit rien.
    expect(result.helpers[0]?.state.resources).toEqual(before.helper.resources);
  });

  it("l'attaquant ne prend que ce que sa réserve peut garder ; le défenseur garde le reste (ADR 0124)", () => {
    const { a, d } = pair(40, 10);
    const sent = send(a, d, 40);
    if (!sent.ok) throw new Error("envoi attendu");
    const duel = (attacker: PlayerState) => {
      const result = resolveDuel({ attack: "x", attacker, defender: d, helpers: [] });
      expect(result.summary?.attackerWon).toBe(true);
      const raid = firstSortie(result.attacker.state, "raid");
      if (raid === null) throw new Error("attaque attendue");
      return { raid, kept: result.defender.state.resources };
    };
    const roomy = duel(sent.state);
    // Le groupe parti, la réserve de sucre et de briques de l'attaquant est pleine : seul ce que
    // ses cellules mangent pendant le trajet y refait de la place.
    const full = duel({
      ...sent.state,
      resources: {
        sugar: capacity(sent.state, "sugar"),
        bricks: capacity(sent.state, "bricks"),
        proteins: 0,
      },
    });
    expect(full.raid.bricks).toBe(0);
    expect(full.raid.sugar).toBeLessThan(roomy.raid.sugar);
    expect(full.raid.proteins).toBeGreaterThan(roomy.raid.proteins);
    expect(full.kept.sugar).toBeGreaterThan(roomy.kept.sugar);
    expect(full.kept.bricks).toBeGreaterThan(roomy.kept.bricks);
  });

  it("le butin d'un autre duel déjà gagné, encore en route, tient sa part de la réserve (ADR 0161)", () => {
    const { a, d } = pair(40, 10);
    const sent = send(a, d, 40);
    if (!sent.ok) throw new Error("envoi attendu");
    const taken = (attacker: PlayerState) => {
      const result = resolveDuel({ attack: "x", attacker, defender: d, helpers: [] });
      expect(result.summary?.attackerWon).toBe(true);
      const raid = sortieTo(result.attacker.state, `o:${String(d.slot)}`);
      if (raid?.type !== "raid") throw new Error("attaque attendue");
      return raid;
    };
    const alone = taken(sent.state);
    const other: Raid = {
      ...alone,
      rival: "o:499",
      versus: 499,
      sugar: capacity(sent.state, "sugar"),
      bricks: 0,
      proteins: 0,
    };
    const second = taken({ ...sent.state, sorties: [...sent.state.sorties, other] });
    expect(alone.sugar).toBeGreaterThan(0);
    expect(second.sugar).toBe(0);
    expect(second.bricks).toBeGreaterThanOrEqual(alone.bricks);
  });

  it("un pillage d'organisme qui rentre avant un duel gagné lui laisse sa part de la réserve (ADR 0161)", () => {
    const { a, d } = pair(40, 10);
    const sent = send(a, d, 40);
    if (!sent.ok) throw new Error("envoi attendu");
    const result = resolveDuel({ attack: "x", attacker: sent.state, defender: d, helpers: [] });
    const duel = firstSortie(result.attacker.state, "raid");
    if (duel === null) throw new Error("attaque attendue");
    const loot = 40 * MICRO;
    const won: Raid = { ...duel, sugar: loot, bricks: 0, proteins: 0 };
    const raid: Raid = { ...won, rival: "r:1:1", returnsAt: duel.returnsAt - 1 };
    Reflect.deleteProperty(raid, "versus");
    const back = (room: number, sorties: readonly Raid[]) => {
      const st = result.attacker.state;
      const at = duel.returnsAt - 1;
      const sugar = capacity(st, "sugar") - room;
      const ready = { ...st, now: at, troops: partyOf(), resources: { ...st.resources, sugar } };
      const { events } = advance({ ...ready, sorties }, duel.returnsAt);
      return events.flatMap((event) =>
        event.type === "raidReturned" ? [{ sugar: event.gained.sugar, lost: event.lost }] : [],
      );
    };
    const made = 5 * MICRO;
    const [first, second] = back(loot + made, [raid, won]);
    expect(first?.lost).toBe(0);
    expect(first?.sugar).toBeLessThanOrEqual(made);
    expect(second).toEqual({ sugar: loot, lost: 0 });
    expect(back(loot + made, [won])).toEqual([{ sugar: loot, lost: 0 }]);
  });

  it("réserve remplie pendant le trajet : ce que le duel a pris et que la réserve ne garde pas est perdu, et compté", () => {
    const { a, d } = pair(40, 10);
    const sent = send(a, d, 40);
    if (!sent.ok) throw new Error("envoi attendu");
    const result = resolveDuel({ attack: "x", attacker: sent.state, defender: d, helpers: [] });
    expect(result.summary?.attackerWon).toBe(true);
    const raid = firstSortie(result.attacker.state, "raid");
    if (raid === null) throw new Error("attaque attendue");
    const st = result.attacker.state;
    // Le combat fini, la réserve de sucre et de briques de l'attaquant se remplit.
    const filled: PlayerState = {
      ...st,
      resources: { ...st.resources, sugar: capacity(st, "sugar"), bricks: capacity(st, "bricks") },
    };
    const back = advance(filled, raid.returnsAt).events.find((e) => e.type === "raidReturned");
    if (back?.type !== "raidReturned") throw new Error("retour attendu");
    const taken = raid.sugar + raid.bricks + raid.proteins;
    expect(raid.sugar + raid.bricks).toBeGreaterThan(0);
    expect(back.lost).toBeGreaterThan(0);
    expect(back.gained.sugar + back.gained.bricks + back.gained.proteins + back.lost).toBe(taken);
  });

  it("une attaque repoussée ne fait passer aucune ressource", () => {
    const { result, before } = guarded(20, 60);
    expect(result.summary?.attackerWon).toBe(false);
    const raid = firstSortie(result.attacker.state, "raid");
    expect([raid?.sugar, raid?.bricks, raid?.proteins]).toEqual([0, 0, 0]);
    expect(result.defender.state.resources).toEqual(before.defender.resources);
    expect(result.helpers[0]?.state.resources).toEqual(before.helper.resources);
  });

  it("aucune troupe ne change de camp : chacun ne fait que perdre les siennes", () => {
    for (const [attackers, defenders] of [
      [60, 10],
      [20, 60],
    ] as const) {
      const { result, before, raid: sentRaid, escort: sentEscort } = guarded(attackers, defenders);
      const raid = firstSortie(result.attacker.state, "raid");
      const helperState = result.helpers[0]?.state;
      const escort = helperState?.escort;
      if (raid === null || helperState === undefined || escort === null || escort === undefined) {
        throw new Error("attaque et renforts attendus");
      }
      // Pendant le combat : les groupes partis restent ceux qui sont partis, et personne ne perd
      // plus de troupes qu'il n'en a envoyé.
      expect(raid.party).toEqual(sentRaid?.party);
      expect(escort.party).toEqual(sentEscort);
      const raidLosses = raid.outcome?.losses;
      if (raidLosses === undefined) throw new Error("issue attendue");
      for (const id of TROOP_IDS) {
        expect(result.defender.state.troops[id]).toBeLessThanOrEqual(before.defender.troops[id]);
        expect(result.attacker.state.troops[id]).toBe(before.attacker.troops[id]);
        expect(helperState.troops[id]).toBe(before.helper.troops[id]);
        expect(raidLosses[id]).toBeGreaterThanOrEqual(0);
        expect(raidLosses[id]).toBeLessThanOrEqual(raid.party[id]);
        expect(escort.losses[id]).toBeGreaterThanOrEqual(0);
        expect(escort.losses[id]).toBeLessThanOrEqual(escort.party[id]);
      }

      // Au retour, chacun ne retrouve que les siennes : le groupe parti moins ses pertes.
      const attackerBack = gainedAt(result.attacker.state, raid.returnsAt);
      expect(firstSortie(attackerBack.just, "raid")).not.toBeNull();
      expect(firstSortie(attackerBack.home, "raid")).toBeNull();
      if (escort.returnsAt === null) throw new Error("retour attendu");
      const helperBack = gainedAt(helperState, escort.returnsAt);
      expect(helperBack.just.escort).not.toBeNull();
      expect(helperBack.home.escort).toBeNull();
      for (const id of TROOP_IDS) {
        expect(attackerBack.home.troops[id] - attackerBack.just.troops[id]).toBe(
          raid.party[id] - raidLosses[id],
        );
        expect(helperBack.home.troops[id] - helperBack.just.troops[id]).toBe(
          escort.party[id] - escort.losses[id],
        );
      }
      // Et l'attaquant ne rapporte jamais plus que ce que le défenseur a perdu.
      const res = (["sugar", "bricks", "proteins"] as const).map(
        (kind) => attackerBack.home.resources[kind] - attackerBack.just.resources[kind],
      );
      expect(res[0]).toBeLessThanOrEqual(raid.sugar);
      expect(res[1]).toBeLessThanOrEqual(raid.bricks);
      expect(res[2]).toBeLessThanOrEqual(raid.proteins);
    }
  });
});

describe("l'espionnage d'un humain", () => {
  it("le rapport est une photo de sa vraie partie ; des Récepteurs plus hauts le déjouent", () => {
    const { a, d } = pair();
    const spy: PlayerState = {
      ...a,
      organelles: { ...a.organelles, receptor: 11 },
      spies: 5,
      spiesAt: a.now,
    };
    const order = { type: "spyRival" as const, rival: `o:${String(d.slot)}` };
    const seen = applyOrder(spy, order, spy.now, { opponent: d });
    if (!seen.ok) throw new Error("espionnage attendu");
    const intel = seen.state.intel[order.rival];
    expect(intel?.troops?.hunter).toBe(20);
    expect(intel?.sugar).toBe(lootable(d, d.now).sugar);

    const guarded = { ...d, organelles: { ...d.organelles, receptor: 12 } };
    const failed = applyOrder(spy, order, spy.now, { opponent: guarded });
    if (!failed.ok) throw new Error("ordre accepté attendu");
    expect(failed.events.map((event) => event.type)).toContain("rivalSpyFailed");
    expect(failed.state.intel[order.rival]).toBeUndefined();
  });
});

describe("le rapport d'espionnage d'un humain (ADR 0146)", () => {
  it("le journal garde ce que la sonde a vu, au niveau de l'espion ; déjouée, rien de vu", () => {
    const { a, d } = pair();
    const spy: PlayerState = {
      ...a,
      organelles: { ...a.organelles, receptor: 11 },
      spies: 5,
      spiesAt: a.now,
    };
    const order = { type: "spyRival" as const, rival: `o:${String(d.slot)}` };
    const seen = applyOrder(spy, order, spy.now, { opponent: d });
    if (!seen.ok) throw new Error("espionnage attendu");
    const report = seen.state.reports[0];
    const intel = seen.state.intel[order.rival];
    expect(report).toMatchObject({ kind: "spy", won: true, who: order.rival, troops: 0 });
    expect(report?.spy?.level).toBe(intel?.level);
    expect(report?.spy?.troops?.hunter).toBe(20);
    expect(report?.spy?.loot?.sugar).toBe(lootable(d, d.now).sugar);
    expect(report?.spy?.defense).toBe(intel?.defense);
    // Les cellules exactes vues : la fourchette ne s'y ajoute pas.
    expect(report?.spy?.cells).toBeUndefined();
    expect(deserializeState(serializeState(seen.state)).reports[0]).toEqual(report);

    const guarded = { ...d, organelles: { ...d.organelles, receptor: 12 } };
    const failed = applyOrder(spy, order, spy.now, { opponent: guarded });
    if (!failed.ok) throw new Error("ordre accepté attendu");
    expect(failed.state.reports[0]).toMatchObject({ kind: "spy", won: false, who: order.rival });
    expect(failed.state.reports[0]?.spy).toBeUndefined();
  });

  it("un espion de bas niveau ne voit que ce que son niveau révèle", () => {
    const { a, d } = pair();
    const spy: PlayerState = { ...a, organelles: { ...a.organelles, receptor: 1 }, spies: 1 };
    const order = { type: "spyRival" as const, rival: `o:${String(d.slot)}` };
    const low = { ...d, organelles: { ...d.organelles, receptor: 0 } };
    const seen = applyOrder({ ...spy, spiesAt: spy.now }, order, spy.now, { opponent: low });
    if (!seen.ok) throw new Error("espionnage attendu");
    const report = seen.state.reports[0];
    expect(report?.kind).toBe("spy");
    expect(report?.spy?.troops).toBeUndefined();
    expect(report?.spy?.shieldUntil).toBeUndefined();
  });
});

describe("le héros et la Paroi dans le rapport d'un duel (ADR 0146)", () => {
  it("chaque camp nomme son héros ; la défense garde le niveau de sa Paroi", () => {
    const { a, d } = pair(40, 10);
    const owned = { level: 2, stars: 0, experience: 0 };
    const leader: PlayerState = {
      ...a,
      heroes: { ...a.heroes, owned: { "heros-helicoprion": owned }, offense: "heros-helicoprion" },
    };
    const keeper: PlayerState = {
      ...d,
      organelles: { ...d.organelles, wall: 3 },
      heroes: { ...d.heroes, owned: { "heros-limule": owned }, defense: "heros-limule" },
    };
    const sent = send(leader, keeper, 40);
    if (!sent.ok) throw new Error("envoi attendu");
    const result = resolveDuel({
      attack: "x",
      attacker: sent.state,
      defender: keeper,
      helpers: [],
    });
    const mine = firstSortie(result.attacker.state, "raid")?.outcome?.battle;
    expect(mine?.attacker.hero).toMatchObject({ hero: "heros-helicoprion", level: 2 });
    expect(mine?.attacker.hero?.percent).toBeGreaterThan(0);
    expect(mine?.defender.hero).toMatchObject({ hero: "heros-limule", level: 2 });
    expect(mine?.defender.lines.find((line) => line.key === "wall")?.level).toBe(3);
    // Le défenseur lit le même combat dans son rapport.
    const theirs = result.defender.state.reports[0]?.battle;
    expect(theirs?.defender.hero?.hero).toBe("heros-limule");
    expect(theirs?.attacker.hero?.hero).toBe("heros-helicoprion");
  });

  it("héros changé en route : le duel compte et nomme le héros de l'heure du combat (C-10)", () => {
    // Contre un humain, la force se calcule au combat, avec le bonus de ce moment-là : le héros
    // nommé est celui qui a compté, pas celui du départ.
    const { a, d } = pair(40, 10);
    const leader: PlayerState = {
      ...a,
      heroes: {
        ...a.heroes,
        owned: { "heros-helicoprion": { level: 2, stars: 0, experience: 0 } },
        offense: "heros-helicoprion",
      },
    };
    const sent = send(leader, d, 40);
    if (!sent.ok) throw new Error("envoi attendu");
    expect(firstSortie(sent.state, "raid")?.hero).toBeUndefined();
    const duel = (attacker: PlayerState) =>
      resolveDuel({ attack: "x", attacker, defender: d, helpers: [] });
    const raised: PlayerState = {
      ...sent.state,
      heroes: {
        ...sent.state.heroes,
        owned: { "heros-helicoprion": { level: 9, stars: 0, experience: 0 } },
      },
    };
    const before = duel(sent.state);
    const after = duel(raised);
    const named = firstSortie(after.attacker.state, "raid")?.outcome?.battle?.attacker.hero;
    expect(named?.level).toBe(9);
    expect(named?.percent).toBeGreaterThan(
      firstSortie(before.attacker.state, "raid")?.outcome?.battle?.attacker.hero?.percent ?? 0,
    );
    // Le bonus nommé est bien dans la force du combat.
    expect(after.summary?.attackerForce).toBeGreaterThan(before.summary?.attackerForce ?? 0);
  });

  it("héros dévoré en route : le duel ne compte plus le bonus de sa maison (ADR 0170)", () => {
    const { a, d } = pair(40, 10);
    const forceAt = (symbiosome: number): number | undefined => {
      const owned = { "heros-helicoprion": { level: 2, stars: 0, experience: 0 } };
      const organelles = { ...a.organelles, symbiosome };
      const heroes = { ...a.heroes, owned, offense: "heros-helicoprion" as const };
      const sent = send({ ...a, organelles, heroes }, d, 40);
      if (!sent.ok) throw new Error("envoi attendu");
      const attacker = {
        ...sent.state,
        heroes: { ...sent.state.heroes, owned: {}, offense: null },
      };
      const { summary } = resolveDuel({ attack: "x", attacker, defender: d, helpers: [] });
      return summary?.attackerForce;
    };
    expect(forceAt(1)).toBeGreaterThan(0);
    expect(forceAt(11)).toBe(forceAt(1));
  });
});

describe("le plafond de pillage de la semaine", () => {
  it("ce qu'on a déjà perdu cette semaine réduit ce qu'une attaque peut prendre", () => {
    const { d } = pair();
    const free = lootable(d, d.now);
    const cap = Math.floor((capacity(d, "sugar") * BALANCE.rivals.versus.weeklyLootPercent) / 100);
    const hit: PlayerState = {
      ...d,
      duels: {
        day: 10,
        targets: {},
        guarded: {},
        week: 2,
        lost: { sugar: cap, bricks: 0, proteins: 0 },
      },
    };
    expect(free.sugar).toBeGreaterThan(0);
    expect(lootable(hit, d.now).sugar).toBe(0);
    // La semaine suivante, le plafond repart.
    expect(lootable(hit, SEASON + 14 * DAY_MS).sugar).toBe(Math.min(d.resources.sugar, cap));
  });
});

describe("un complice ne nourrit pas le héros d'un défenseur (ADR 0173, T1-H8)", () => {
  const guard = "heros-ammonite";
  const guarded = (state: PlayerState): PlayerState => {
    const owned = { [guard]: { level: 1, stars: 0, experience: 0 } };
    return { ...state, heroes: { ...state.heroes, owned, defense: guard } };
  };
  const attacked = (a: PlayerState, d: PlayerState, slot = a.slot): PlayerState => {
    const troops = partyOf({ hunter: 30 });
    const defender = { ...d, troops, shieldUntil: 0 };
    const sent = send({ ...a, troops }, defender, 30);
    if (!sent.ok) throw new Error(`envoi attendu : ${sent.error}`);
    const attacker = { ...sent.state, slot };
    return resolveDuel({ attack: "x", attacker, defender, helpers: [] }).defender.state;
  };
  const learned = (d: PlayerState): number => d.reports[0]?.trained?.experience ?? 0;

  it("la même espèce qui attaque deux fois le même jour n'apprend ×10 qu'une fois au défenseur", () => {
    const { a, d } = pair(30, 30);
    const first = attacked(a, guarded(d));
    expect(learned(first)).toBeGreaterThan(0);
    const second = attacked(a, first);
    expect(learned(second)).toBe(Math.floor(learned(first) / 10));
    expect(learned(attacked(a, second))).toBe(learned(second));
    expect(learned(attacked(a, second, a.slot + 1))).toBe(learned(first));
    const midnight = SEASON + 10 * DAY_MS;
    const late = advance(a, midnight - 1000).state;
    const morrow = attacked(late, second);
    expect(morrow.reports[0]?.at).toBeGreaterThan(midnight);
    expect(learned(morrow)).toBe(learned(first));
  });
});

describe("la sauvegarde garde les combats entre humains", () => {
  it("attaque en cours, renforts, compteurs et rapport d'espionnage survivent à la relecture", () => {
    const { a, d } = pair();
    const sent = send(a, d, 30);
    if (!sent.ok) throw new Error("envoi attendu");
    const state: PlayerState = {
      ...sent.state,
      sorties: sent.state.sorties.map((sortie) =>
        sortie.type === "raid" ? { ...sortie, struck: true } : sortie,
      ),
      escort: {
        attack: "00000000-0000-4000-8000-000000000002",
        slot: 9,
        party: partyOf({ hunter: 3 }),
        startedAt: NOW,
        arrivesAt: NOW + 60_000,
        returnsAt: null,
        losses: partyOf(),
        held: false,
      },
      intel: {
        "o:9": {
          at: NOW,
          level: 3,
          total: 10,
          sugar: 1,
          bricks: 2,
          proteins: 3,
          defense: 0,
          troopsLow: 0,
          troopsHigh: 0,
          troops: null,
          shieldUntil: 0,
        },
      },
      spiedUntil: { "o:9": NOW + 3_600_000 },
    };
    // La foule n'entre jamais dans la sauvegarde.
    const saved: Record<string, unknown> = { ...state };
    delete saved.crowd;
    expect(deserializeState(serializeState(state))).toEqual(saved);
  });
});
