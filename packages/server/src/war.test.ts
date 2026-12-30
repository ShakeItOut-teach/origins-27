import {
  DAY_MS,
  cellFree,
  deserializeState,
  partyOf,
  pathWonLoot,
  playerCell,
  serializeState,
  firstSortie,
} from "@o27/core";
import type { GameEvent, PlayerState } from "@o27/core";
import { HEROES, SEASON_DAYS } from "@o27/data";
import type { Order } from "@o27/data";
import { describe, expect, it, vi } from "vitest";
import type { MemoryWar } from "./memory";
import { catchUpMeasures } from "./heroMeasure";
import { handleOrder, handleState } from "./service";
import type { ServerDeps } from "./service";
import { settleDue } from "./war";
import { ALICE, AS_BORN, BOB, CAROL, NOW, SEASON, id, stateOf, world } from "./war.fixture";

describe("la file des attaques entre humains", () => {
  it("une attaque partie entre dans la file, puis se joue à son heure pour les deux joueurs", async () => {
    const { repo, war, time, deps, bob0 } = await world();
    const sent = await handleOrder(deps, ALICE, {
      orderId: id(1),
      order: { type: "sendRaid", rival: `o:${String(bob0.slot)}`, party: partyOf({ hunter: 60 }) },
    });
    expect(sent.status === "done" && sent.outcome).toMatchObject({ ok: true });
    const [queued] = war.attacks();
    expect(queued?.status).toBe("pending");
    expect(queued?.defender).toBe(BOB);
    if (queued === undefined) return;

    // Bob revient après l'heure du combat : sa visite joue l'attaque.
    time.now = queued.record.resolveAt + 1000;
    const bob = await handleState(deps, BOB);
    expect(bob.status).toBe("done");
    if (bob.status !== "done") return;
    expect(war.attacks()[0]?.status).toBe("resolved");
    expect(war.attacks()[0]?.summary?.attackerWon).toBe(true);
    // Les branches des 27 chemins des deux camps, aux trois fourches, pour compter les victoires
    // entre branches (C-17).
    expect(war.attacks()[0]?.summary).toMatchObject({
      paths: {
        attacker: { breath: null, sense: null, body: null },
        defender: { breath: null, sense: null, body: null },
      },
    });
    expect(war.attacks()[0]?.battle?.attacker.troops.length).toBe(1);
    const report = bob.state.reports.find((entry) => entry.kind === "defense");
    expect(report?.who).toBe("o:4");
    expect(report?.battle?.attacker.troops[0]?.count).toBe(60);
    expect(bob.state.resources.sugar).toBeLessThan(bob0.resources.sugar);

    // Alice, à son retour, a le rapport et le butin.
    const alice = await stateOf(repo, ALICE);
    expect(firstSortie(alice, "raid")?.outcome?.won).toBe(true);
    time.now = (firstSortie(alice, "raid")?.returnsAt ?? 0) + 1000;
    const back = await handleState(deps, ALICE);
    if (back.status !== "done") throw new Error("état attendu");
    expect(back.state.reports[0]?.kind).toBe("raid");
    expect(back.state.reports[0]?.battle?.defender.troops[0]?.count).toBe(10);
  });

  it("le Grand prédateur ne rapporte que ce qu'il a pris à l'espèce humaine (ADR 0129)", async () => {
    const { repo, time, deps, alice0, bob0 } = await world(SEASON, "greatPredator");
    // Le bonus est bien celui d'Alice : contre un rival simulé, il grandirait son butin.
    expect(pathWonLoot(alice0, 1_000)).toBeGreaterThan(1_000);
    const sent = await handleOrder(deps, ALICE, {
      orderId: id(1),
      order: { type: "sendRaid", rival: `o:${String(bob0.slot)}`, party: partyOf({ hunter: 60 }) },
    });
    expect(sent.status === "done" && sent.outcome).toMatchObject({ ok: true });
    const queued = firstSortie(await stateOf(repo, ALICE), "raid");
    time.now = (queued?.resolveAt ?? 0) + 1000;
    await handleState(deps, BOB);
    const fought = firstSortie(await stateOf(repo, ALICE), "raid");
    expect(fought?.outcome?.won).toBe(true);
    expect(fought?.sugar).toBeGreaterThan(0);

    time.now = (fought?.returnsAt ?? 0) + 1000;
    const back = await handleState(deps, ALICE);
    if (back.status !== "done") throw new Error("état attendu");
    const report = back.state.reports.find((entry) => entry.kind === "raid");
    // Ce que Bob a perdu, sans les 25 % du Grand prédateur : rien n'est créé en plus.
    expect(report).toMatchObject({
      won: true,
      sugar: fought?.sugar,
      bricks: fought?.bricks,
      proteins: fought?.proteins,
      lost: 0,
    });
  });

  it("un combat joué pendant l'absence du défenseur ne touche pas son cliché et figure à son retour", async () => {
    const { repo, war, time, deps, bob0 } = await world();
    // Bob passe à midi, puis s'en va.
    expect((await handleState(deps, BOB)).status).toBe("done");
    const seen = time.now;
    await handleOrder(deps, ALICE, {
      orderId: id(1),
      order: { type: "sendRaid", rival: `o:${String(bob0.slot)}`, party: partyOf({ hunter: 60 }) },
    });
    const queued = war.attacks()[0];
    if (queued === undefined) throw new Error("attaque attendue");

    // C'est la visite d'Alice qui joue le combat, et l'écrit dans la partie de Bob.
    time.now = queued.record.resolveAt + 1000;
    expect((await handleState(deps, ALICE)).status).toBe("done");
    const written = await stateOf(repo, BOB);
    const report = written.reports.find((entry) => entry.kind === "defense");
    expect(report?.won).toBe(false);
    expect(written.now).toBeGreaterThan(seen);
    expect(written.presence?.at).toBe(seen);

    // Bob revient une heure plus tard : le combat est dans son bilan, le pillage en perte.
    time.now += 3_600_000;
    const back = await handleState(deps, BOB);
    if (back.status !== "done") throw new Error("état attendu");
    expect(back.absence.since).toBe(seen);
    expect(back.absence.elapsedMs).toBe(time.now - seen);
    expect(back.absence.attacksSuffered).toBe(1);
    expect(back.absence.lost.sugar).toBeGreaterThanOrEqual(report?.sugar ?? 0);
    const fell = war.attacks()[0]?.summary?.defenderLost ?? 0;
    expect(fell).toBeGreaterThan(0);
    expect(back.absence.troops.hunter).toEqual({ home: 10 - fell, away: 0, lost: fell });
    expect((await stateOf(repo, BOB)).presence?.at).toBe(time.now);
  });

  it("des renforts partis : le combat chez l'allié ne touche pas le cliché de celui qui aide", async () => {
    const { repo, war, time, deps, bob0 } = await world();
    await handleOrder(deps, ALICE, {
      orderId: id(1),
      order: { type: "sendRaid", rival: `o:${String(bob0.slot)}`, party: partyOf({ hunter: 60 }) },
    });
    const queued = war.attacks()[0];
    if (queued === undefined) throw new Error("attaque attendue");
    await handleOrder(deps, CAROL, {
      orderId: id(2),
      order: {
        type: "reinforceAlly",
        attack: queued.id,
        slot: bob0.slot,
        party: partyOf({ hunter: 30 }),
      },
    });
    const sentAt = time.now;
    time.now = queued.record.resolveAt + 1000;
    await handleState(deps, ALICE);
    const carol = await stateOf(repo, CAROL);
    expect(carol.escort?.battle).toBeDefined();
    expect(carol.presence?.at).toBe(sentAt);
    // Rentrée, Carol trouve le combat de ses renforts dans son bilan.
    time.now = (carol.escort?.returnsAt ?? 0) + 1000;
    const back = await handleState(deps, CAROL);
    if (back.status !== "done") throw new Error("état attendu");
    expect(back.absence.escortsFought).toBe(1);
  });

  it("un combat qui tomberait après la fermeture n'est jamais joué ; personne ne perd rien", async () => {
    // La saison ferme une minute après le départ de l'attaque (R-139).
    const { repo, war, time, deps, bob0 } = await world(NOW + 60_000 - SEASON_DAYS * DAY_MS);
    const party = partyOf({ hunter: 60 });
    const sent = await handleOrder(deps, ALICE, {
      orderId: id(1),
      order: { type: "sendRaid", rival: `o:${String(bob0.slot)}`, party },
    });
    expect(sent.status === "done" && sent.outcome).toMatchObject({ ok: true });
    const queued = war.attacks()[0];
    if (queued === undefined) throw new Error("attaque attendue");
    expect(queued.record.resolveAt).toBeGreaterThan(NOW + 60_000);

    time.now = queued.record.resolveAt + 1000;
    expect((await handleState(deps, BOB)).status).toBe("done");
    expect((await handleState(deps, ALICE)).status).toBe("done");
    expect(war.attacks()[0]?.status).toBe("pending");
    const bob = await stateOf(repo, BOB);
    expect(bob.troops).toEqual(bob0.troops);
    expect(bob.reports.some((entry) => entry.kind === "defense")).toBe(false);
    // Les chasseuses d'Alice restent en sortie dans sa partie figée : la puissance les compte.
    expect(firstSortie(await stateOf(repo, ALICE), "raid")?.party).toEqual(party);
  });

  it("le serveur juge les garde-fous sur la vraie partie de la cible", async () => {
    const { repo, deps, bob0 } = await world();
    // Bob passe en mode absent : sa vitrine ne le dit pas encore, sa partie, si.
    const away = await handleOrder(deps, BOB, { orderId: id(5), order: { type: "goAway" } });
    expect(away.status === "done" && away.outcome.ok).toBe(true);
    const stored = await stateOf(repo, BOB);
    expect(stored.shieldUntil).toBeGreaterThan(NOW);
    const refused = await handleOrder(deps, ALICE, {
      orderId: id(6),
      order: { type: "sendRaid", rival: `o:${String(bob0.slot)}`, party: partyOf({ hunter: 10 }) },
    });
    expect(refused.status === "done" && refused.outcome).toEqual({ ok: false, error: "shielded" });
  });

  it("un allié du banc envoie des renforts ; ils comptent dans la défense, à son nom", async () => {
    const { repo, war, time, deps, bob0 } = await world();
    await handleOrder(deps, ALICE, {
      orderId: id(1),
      order: { type: "sendRaid", rival: `o:${String(bob0.slot)}`, party: partyOf({ hunter: 60 }) },
    });
    const queued = war.attacks()[0];
    if (queued === undefined) throw new Error("attaque attendue");
    const bogus = await handleOrder(deps, CAROL, {
      orderId: id(2),
      order: {
        type: "reinforceAlly",
        attack: id(999),
        slot: bob0.slot,
        party: partyOf({ hunter: 30 }),
      },
    });
    expect(bogus.status === "done" && bogus.outcome).toEqual({ ok: false, error: "noAttack" });
    const help = await handleOrder(deps, CAROL, {
      orderId: id(3),
      order: {
        type: "reinforceAlly",
        attack: queued.id,
        slot: bob0.slot,
        party: partyOf({ hunter: 30 }),
      },
    });
    expect(help.status === "done" && help.outcome).toMatchObject({ ok: true });

    time.now = queued.record.resolveAt + 1000;
    await handleState(deps, ALICE);
    const summary = war.attacks()[0]?.summary;
    expect(summary?.helpers).toBe(1);
    const bob = await stateOf(repo, BOB);
    const lines = bob.reports.find((entry) => entry.kind === "defense")?.battle?.defender.lines;
    expect(lines?.some((entry) => entry.key === "reinforcements" && entry.name !== undefined)).toBe(
      true,
    );
    const carol = await stateOf(repo, CAROL);
    expect(carol.escort?.returnsAt).not.toBeNull();
    // Seuls les deux camps gardent la case de l'autre : pas l'allié venu en renfort (ADR 0063).
    expect(carol.escort?.battle).toBeDefined();
    expect(carol.escort?.battle).not.toHaveProperty("foeAt");
  });

  it("une attaque rappelée sort de la file sans combat", async () => {
    const { war, time, deps, bob0 } = await world();
    await handleOrder(deps, ALICE, {
      orderId: id(1),
      order: { type: "sendRaid", rival: `o:${String(bob0.slot)}`, party: partyOf({ hunter: 20 }) },
    });
    time.now += 1000;
    await handleOrder(deps, ALICE, { orderId: id(2), order: { type: "cancelRaid" } });
    expect(war.attacks()[0]?.status).toBe("cancelled");
  });

  it("l'espionnage d'un humain lit sa vraie partie, et la cible en est prévenue dans le fil", async () => {
    const { repo, war, deps, bob0 } = await world();
    const rival = `o:${String(bob0.slot)}`;
    const spied = await handleOrder(deps, ALICE, {
      orderId: id(4),
      order: { type: "spyRival", rival },
    });
    expect(spied.status === "done" && spied.outcome.ok).toBe(true);
    const alice = await stateOf(repo, ALICE);
    expect(alice.intel[rival]?.level).toBe(5);
    expect(alice.intel[rival]?.defense).toBeGreaterThan(0);
    expect(war.spies()).toMatchObject([{ spy: ALICE, target: BOB, success: true }]);
    // Le rapport d'espionnage du journal (ADR 0146) : ce que la sonde a vu chez Bob.
    const report = alice.reports[0];
    expect(report).toMatchObject({ kind: "spy", won: true, who: rival });
    expect(report?.spy?.level).toBe(5);
    expect(report?.spy?.defense).toBe(alice.intel[rival]?.defense);
    const stored = await repo.load(ALICE);
    expect(stored?.state).toContain(`"kind":"spy"`);
  });

  it("le combat entre humains nomme le héros de chaque camp et la Paroi du défenseur (ADR 0146)", async () => {
    const owned = { level: 4, stars: 2, experience: 0 };
    const { repo, war, time, deps, bob0 } = await world(SEASON, null, {
      alice: (state) => ({
        ...state,
        heroes: {
          ...state.heroes,
          owned: { "heros-helicoprion": owned },
          offense: "heros-helicoprion",
        },
      }),
      bob: (state) => ({
        ...state,
        organelles: { ...state.organelles, wall: 2 },
        heroes: { ...state.heroes, owned: { "heros-archelon": owned }, defense: "heros-archelon" },
      }),
    });
    await handleOrder(deps, ALICE, {
      orderId: id(1),
      order: { type: "sendRaid", rival: `o:${String(bob0.slot)}`, party: partyOf({ hunter: 60 }) },
    });
    const queued = war.attacks()[0];
    if (queued === undefined) throw new Error("attaque attendue");
    time.now = queued.record.resolveAt + 1000;
    expect((await handleState(deps, BOB)).status).toBe("done");
    // Le détail gardé par la file (celui du fil d'alliance) et le rapport de Bob, relu de sa partie.
    const kept = war.attacks()[0]?.battle;
    expect(kept?.attacker.hero).toMatchObject({ hero: "heros-helicoprion", level: 4, stars: 2 });
    expect(kept?.defender.hero).toMatchObject({ hero: "heros-archelon", level: 4, stars: 2 });
    const bob = await stateOf(repo, BOB);
    const defense = bob.reports.find((entry) => entry.kind === "defense")?.battle;
    expect(defense?.defender.hero?.percent).toBeGreaterThan(0);
    expect(defense?.defender.lines.find((line) => line.key === "wall")?.level).toBe(2);
    expect(
      firstSortie(await stateOf(repo, ALICE), "raid")?.outcome?.battle?.attacker.hero?.hero,
    ).toBe("heros-helicoprion");
  });

  it("héros changé en route : le combat entre humains nomme celui de l'heure du combat (ADR 0146)", async () => {
    // Contre un humain, la force se calcule au combat : le héros nommé est celui qui a compté.
    const { repo, war, time, deps, bob0 } = await world(SEASON, null, {
      alice: (state) => ({
        ...state,
        heroes: {
          ...state.heroes,
          owned: { "heros-helicoprion": { level: 4, stars: 2, experience: 0 } },
          offense: "heros-helicoprion",
        },
      }),
      bob: (state) => state,
    });
    await handleOrder(deps, ALICE, {
      orderId: id(1),
      order: { type: "sendRaid", rival: `o:${String(bob0.slot)}`, party: partyOf({ hunter: 60 }) },
    });
    // Pendant le trajet, le héros d'Alice monte au niveau 9.
    const stored = await repo.load(ALICE);
    if (stored === null) throw new Error("partie attendue");
    const before = deserializeState(stored.state);
    const raised: PlayerState = {
      ...before,
      heroes: {
        ...before.heroes,
        owned: { "heros-helicoprion": { level: 9, stars: 2, experience: 0 } },
      },
    };
    await repo.commit({
      playerId: ALICE,
      expectedVersion: stored.version,
      state: serializeState(raised),
      order: null,
    });
    const queued = war.attacks()[0];
    if (queued === undefined) throw new Error("attaque attendue");
    time.now = queued.record.resolveAt + 1000;
    expect((await handleState(deps, BOB)).status).toBe("done");
    expect(war.attacks()[0]?.battle?.attacker.hero).toMatchObject({
      hero: "heros-helicoprion",
      level: 9,
    });
    expect(
      firstSortie(await stateOf(repo, ALICE), "raid")?.outcome?.battle?.attacker.hero?.level,
    ).toBe(9);
  });

  it("chaque camp garde la case de l'autre au moment du combat, même s'il bouge ensuite (ADR 0063)", async () => {
    const { repo, war, time, deps, alice0, bob0 } = await world();
    const aliceHome = playerCell(alice0);
    const bobHome = playerCell(bob0);
    await handleOrder(deps, ALICE, {
      orderId: id(1),
      order: { type: "sendRaid", rival: `o:${String(bob0.slot)}`, party: partyOf({ hunter: 60 }) },
    });
    const queued = war.attacks()[0];
    if (queued === undefined) throw new Error("attaque attendue");
    time.now = queued.record.resolveAt + 1000;
    const bob = await handleState(deps, BOB);
    if (bob.status !== "done") throw new Error("état attendu");

    // Bob, attaqué, voit où était Alice ; le fil d'alliance, lui, ne dit pas où était Bob.
    const defense = bob.state.reports.find((entry) => entry.kind === "defense");
    expect(defense?.battle?.foeAt).toEqual({ x: aliceHome.x, y: aliceHome.y });
    expect(war.attacks()[0]?.battle).not.toHaveProperty("foeAt");

    // Bob se déplace ensuite : son rapport et celui d'Alice gardent l'endroit du combat.
    const spot = [3, 4, 5, 6, 7, 8]
      .flatMap((d) => [
        { x: bobHome.x + d, y: bobHome.y },
        { x: bobHome.x - d, y: bobHome.y },
        { x: bobHome.x, y: bobHome.y + d },
        { x: bobHome.x, y: bobHome.y - d },
      ])
      .find((cell) => cellFree(bob.state, cell, time.now));
    if (spot === undefined) throw new Error("case libre attendue");
    const moved = await handleOrder(deps, BOB, {
      orderId: id(2),
      order: { type: "moveCell", x: spot.x, y: spot.y },
    });
    expect(moved.status === "done" && moved.outcome.ok).toBe(true);
    const bobMove = (await stateOf(repo, BOB)).move;
    if (bobMove === null) throw new Error("trajet attendu");

    const alice = await stateOf(repo, ALICE);
    time.now = Math.max(firstSortie(alice, "raid")?.returnsAt ?? 0, bobMove.arrivesAt) + 1000;
    const back = await handleState(deps, ALICE);
    if (back.status !== "done") throw new Error("état attendu");
    const raid = back.state.reports.find((entry) => entry.kind === "raid");
    expect(raid?.battle?.foeAt).toEqual({ x: bobHome.x, y: bobHome.y });
    const later = await handleState(deps, BOB);
    if (later.status !== "done") throw new Error("état attendu");
    expect(playerCell(later.state)).toEqual({ x: spot.x, y: spot.y });
    expect(later.state.reports.find((entry) => entry.kind === "defense")?.battle?.foeAt).toEqual({
      x: aliceHome.x,
      y: aliceHome.y,
    });
  });

  it("un joueur attaqué ne se déplace pas ; le combat joué, il le peut (R-141)", async () => {
    const { repo, war, time, deps, bob0 } = await world();
    const home = playerCell(bob0);
    const spot = [3, 4, 5, 6, 7, 8]
      .flatMap((d) => [
        { x: home.x + d, y: home.y },
        { x: home.x - d, y: home.y },
        { x: home.x, y: home.y + d },
        { x: home.x, y: home.y - d },
      ])
      .find((cell) => cellFree(bob0, cell, NOW));
    if (spot === undefined) throw new Error("case libre attendue");
    const move = { type: "moveCell" as const, x: spot.x, y: spot.y };
    await handleOrder(deps, ALICE, {
      orderId: id(1),
      order: { type: "sendRaid", rival: `o:${String(bob0.slot)}`, party: partyOf({ hunter: 60 }) },
    });
    const queued = war.attacks()[0];
    if (queued === undefined) throw new Error("attaque attendue");
    expect(await war.underAttack(BOB)).toBe(true);
    expect(await war.underAttack(ALICE)).toBe(false);
    const refused = await handleOrder(deps, BOB, { orderId: id(2), order: move });
    expect(refused.status === "done" && refused.outcome).toEqual({
      ok: false,
      error: "underAttack",
    });

    time.now = queued.record.resolveAt + 1000;
    expect((await handleState(deps, BOB)).status).toBe("done");
    expect(await war.underAttack(BOB)).toBe(false);
    const gone = await handleOrder(deps, BOB, { orderId: id(3), order: move });
    expect(gone.status === "done" && gone.outcome.ok).toBe(true);
    expect((await stateOf(repo, BOB)).move).toMatchObject({ x: spot.x, y: spot.y });
  });
});

describe("une visite règle la file sans se bloquer (B-12, B-28, B-29, ADR 0161)", () => {
  const raidOn = (state: PlayerState, hunters: number): Order => ({
    type: "sendRaid",
    rival: `o:${String(state.slot)}`,
    party: partyOf({ hunter: hunters }),
  });

  async function accepted(deps: ServerDeps, player: string, n: number, order: Order) {
    const reply = await handleOrder(deps, player, { orderId: id(n), order });
    expect(reply.status === "done" && reply.outcome).toMatchObject({ ok: true });
  }

  function help(war: MemoryWar, target: PlayerState): Order {
    const queued = war.attacks().at(-1);
    if (queued === undefined) throw new Error("attaque attendue");
    const party = partyOf({ hunter: 5 });
    return { type: "reinforceAlly", attack: queued.id, slot: target.slot, party };
  }

  const lastFight = (war: MemoryWar): number =>
    Math.max(...war.attacks().map((attack) => attack.record.resolveAt));

  it("un combat illisible n'empêche pas le suivant de se jouer, et l'erreur est au journal", async () => {
    const { repo, war, time, deps, bob0, carol0 } = await world();
    await accepted(deps, ALICE, 1, raidOn(bob0, 30));
    await accepted(deps, ALICE, 2, raidOn(carol0, 30));
    time.now = lastFight(war) + 1000;
    const [first] = await war.dueAttacks(time.now, ALICE, 1);
    if (first === undefined) throw new Error("attaque attendue");
    const crowd = await deps.crowd?.();
    if (crowd === undefined) throw new Error("foule attendue");
    const stored = await repo.load(first.defender);
    const expectedVersion = stored?.version ?? 0;
    await repo.commit({ playerId: first.defender, expectedVersion, state: "{}", order: null });
    const logs: unknown[] = [];
    const log = (error: unknown) => logs.push(error);
    const seen = await handleState({ ...deps, crowd: () => Promise.resolve(crowd), log }, ALICE);
    expect(seen.status).toBe("done");
    const status = (mine: boolean) =>
      war.attacks().find((attack) => (attack.id === first.id) === mine)?.status;
    expect([status(true), status(false)]).toEqual(["pending", "resolved"]);
    expect(logs).toHaveLength(1);
    expect(String(logs[0])).toContain("sauvegarde invalide");
  });

  it("sans la foule, un combat dû attend : aucune partie n'avance", async () => {
    const { repo, war, time, deps, bob0 } = await world();
    await accepted(deps, ALICE, 1, raidOn(bob0, 30));
    time.now = lastFight(war) + 1000;
    const versions = async () => [
      (await repo.load(ALICE))?.version,
      (await repo.load(BOB))?.version,
    ];
    const before = await versions();
    const failure = new Error("foule illisible");
    const logs: unknown[] = [];
    const crowd = (must = false) =>
      must ? Promise.reject(failure) : Promise.resolve({ cards: [] });
    const seen = await handleState({ ...deps, crowd, log: (error) => logs.push(error) }, CAROL);
    expect(seen.status).toBe("done");
    expect(war.attacks()[0]?.status).toBe("pending");
    expect(await versions()).toEqual(before);
    expect(logs).toEqual([failure]);

    expect((await handleState(deps, CAROL)).status).toBe("done");
    expect(war.attacks()[0]?.status).toBe("resolved");
  });

  it.each([ALICE, BOB, CAROL])(
    "une seule lecture ratée de la foule : le combattant ou l'allié en renfort est refusé, rien n'est écrit, puis le combat se joue une fois (%s)",
    async (player) => {
      const { repo, war, time, deps, bob0 } = await world();
      await accepted(deps, ALICE, 1, raidOn(bob0, 30));
      await accepted(deps, CAROL, 2, help(war, bob0));
      const back = firstSortie(await stateOf(repo, ALICE), "raid")?.returnsAt ?? 0;
      time.now = player === BOB ? lastFight(war) + 1000 : back + 12 * 3_600_000 + 1000;
      const games = () => Promise.all([ALICE, BOB, CAROL].map((one) => repo.load(one)));
      const before = await games();
      const downOnce = (): ServerDeps => {
        const crowd = vi.fn(() => Promise.resolve({ cards: [] }));
        return { ...deps, crowd: crowd.mockRejectedValueOnce(new Error("foule illisible")) };
      };
      const order = { orderId: id(3), order: { type: "harvest", taps: 1 } };
      await expect(handleState(downOnce(), player)).rejects.toThrow("attend la foule");
      await expect(handleOrder(downOnce(), player, order)).rejects.toThrow("attend la foule");
      expect(await games()).toEqual(before);
      expect(war.attacks()[0]?.status).toBe("pending");

      const reply = await handleOrder(deps, player, order);
      expect(reply.status === "done" && reply.outcome.ok).toBe(true);
      expect((await handleState(deps, player)).status).toBe("done");
      expect(war.attacks()[0]).toMatchObject({ status: "resolved", summary: { helpers: 1 } });
      const fights = (await stateOf(repo, BOB)).reports.filter(({ kind }) => kind === "defense");
      expect(fights.map(({ at }) => at)).toEqual([lastFight(war)]);
    },
  );

  it("deux attaques contre la même cible : la première arrivée se bat, même si l'autre attaquant ouvre le jeu d'abord", async () => {
    const { repo, war, time, deps, alice0, bob0, carol0 } = await world();
    const carol = serializeState({ ...carol0, alliance: alice0.alliance });
    await repo.commit({ playerId: CAROL, expectedVersion: 1, state: carol, order: null });
    await accepted(deps, ALICE, 1, raidOn(bob0, 60));
    await accepted(deps, CAROL, 2, raidOn(bob0, 30));
    const [late, early] = war.attacks();
    expect(early?.record.resolveAt).toBeLessThan(late?.record.resolveAt ?? 0);
    time.now = lastFight(war) + 1000;
    await handleState(deps, ALICE);
    expect(war.attacks().map((attack) => [attack.record.attacker, attack.status])).toEqual([
      [ALICE, "bounced"],
      [CAROL, "resolved"],
    ]);
  });

  it("les parties d'un combat s'écrivent par identifiant croissant, renforts compris", async () => {
    const { war, time, deps, carol0 } = await world();
    await accepted(deps, ALICE, 1, raidOn(carol0, 60));
    await accepted(deps, BOB, 2, help(war, carol0));
    time.now = lastFight(war) + 1000;
    const written: string[][] = [];
    const settle: MemoryWar["settle"] = (settlement) => {
      written.push(settlement.writes.map((entry) => entry.playerId));
      return war.settle(settlement);
    };
    await handleState({ ...deps, war: { ...war, settle } }, ALICE);
    expect(written).toEqual([[ALICE, BOB, CAROL]]);
    expect(war.attacks()[0]?.summary?.helpers).toBe(1);
  });

  it("ce qu'un allié en renfort gagne pendant le rattrapage d'un duel se mesure aussi (C-17)", async () => {
    const { repo, war, time, deps, bob0 } = await world();
    await accepted(deps, ALICE, 1, raidOn(bob0, 60));
    await accepted(deps, CAROL, 2, help(war, bob0));
    const stored = await repo.load(CAROL);
    if (stored === null) throw new Error("partie attendue");
    const carol = deserializeState(stored.state);
    const toLevel = carol.organelles.nucleus + 1;
    const works = { organelle: "nucleus", toLevel, endsAt: carol.now + 1, durationMs: 1 };
    const state = JSON.stringify({ ...carol, construction: { ...works, helped: true } });
    await repo.commit({
      playerId: CAROL,
      expectedVersion: stored.version,
      state,
      order: null,
    });
    time.now = lastFight(war) + 1000;
    const told: (readonly GameEvent[])[] = [];
    await handleState({ ...deps, onCatchUp: (events) => told.push(events) }, ALICE);
    expect(catchUpMeasures(told.flat())).toContainEqual({
      measure: "chests:earned",
      amount: HEROES.nucleusChests,
    });
  });

  it("un combat avec trois alliés en renfort lit toutes les parties en un seul appel", async () => {
    const reads = async (allies: readonly string[]) => {
      const { repo, war, time, deps, bob0 } = await world();
      await accepted(deps, ALICE, 1, raidOn(bob0, 60));
      await accepted(deps, CAROL, 2, help(war, bob0));
      const state = (await repo.load(CAROL))?.state ?? "";
      for (const playerId of allies) {
        await repo.commit({ playerId, expectedVersion: 0, state, order: null });
      }
      time.now = lastFight(war) + 1000;
      const rows = await war.dueAttacks(time.now, ALICE, 1);
      const calls: (readonly string[])[] = [];
      const watched: ServerDeps["repo"] = {
        ...repo,
        load: (one) => {
          calls.push([one]);
          return repo.load(one);
        },
        loadMany: (ids) => {
          calls.push(ids);
          return repo.loadMany(ids);
        },
      };
      const escortsOf = () => Promise.resolve([CAROL, ...allies, "sans-partie"]);
      await settleDue({ repo: watched, war: { ...war, escortsOf } }, ALICE, time.now);
      expect(rows).toHaveLength(1);
      expect(war.attacks()[0]?.summary?.helpers).toBe(1 + allies.length);
      return calls;
    };
    expect(await reads([])).toEqual([[ALICE, BOB, CAROL, "sans-partie"]]);
    expect(await reads(["joueur-dan", "joueur-eve"])).toEqual([
      [ALICE, BOB, CAROL, "joueur-dan", "joueur-eve", "sans-partie"],
    ]);
  });

  it("un combat déjà réglé par une autre visite ne se retente pas ; une version périmée, si", async () => {
    const visit = async (late: (real: MemoryWar["settle"], n: number) => MemoryWar["settle"]) => {
      const { war, time, deps, bob0 } = await world();
      await accepted(deps, ALICE, 1, raidOn(bob0, 60));
      time.now = lastFight(war) + 1000;
      let settles = 0;
      const settle: MemoryWar["settle"] = (settlement) => {
        settles += 1;
        return late(war.settle, settles)(settlement);
      };
      await handleState({ ...deps, war: { ...war, settle } }, ALICE);
      return { settles, status: war.attacks()[0]?.status };
    };
    const other = await visit((real) => async (settlement) => {
      await real(settlement);
      return false;
    });
    expect(other).toEqual({ settles: 1, status: "resolved" });
    const stale = await visit((real, n) => (n === 1 ? () => Promise.resolve(false) : real));
    expect(stale).toEqual({ settles: 2, status: "resolved" });
  });
});

describe("une attaque menée par un héros de mouvement garde des instants entiers (B-20)", () => {
  const led = (state: PlayerState): PlayerState => ({
    ...state,
    heroes: {
      ...state.heroes,
      owned: { "heros-basilosaurus": { level: 3, stars: 0, experience: 0 } },
      offense: "heros-basilosaurus",
    },
  });

  async function aliceAttacks(refuseRaid: boolean) {
    const played = await world(SEASON, null, { alice: led, bob: AS_BORN });
    const closed = { ...played.war, syncRaids: () => Promise.reject(new Error("bigint")) };
    const sent = await handleOrder(
      { ...played.deps, war: refuseRaid ? closed : played.war },
      ALICE,
      {
        orderId: id(1),
        order: {
          type: "sendRaid",
          rival: `o:${String(played.bob0.slot)}`,
          party: partyOf({ hunter: 60 }),
        },
      },
    );
    expect(sent.status === "done" && sent.outcome.ok).toBe(true);
    return played;
  }

  async function bobIsFought(played: Awaited<ReturnType<typeof world>>): Promise<void> {
    const { repo, war, time, deps } = played;
    const record = war.attacks()[0]?.record;
    if (record === undefined) throw new Error("attaque attendue");
    for (const moment of [record.startedAt, record.arrivesAt, record.resolveAt]) {
      expect(Number.isSafeInteger(moment)).toBe(true);
    }
    time.now = record.resolveAt + 1000;
    expect((await handleState(deps, BOB)).status).toBe("done");
    expect(war.attacks()[0]?.status).toBe("resolved");
    time.now = (firstSortie(await stateOf(repo, ALICE), "raid")?.returnsAt ?? 0) + 1000;
    const back = await handleState(deps, ALICE);
    if (back.status !== "done") throw new Error("état attendu");
    expect(back.state.sorties).toEqual([]);
    expect(back.state.reports[0]?.kind).toBe("raid");
  }

  it("elle part, se relit à la visite suivante, entre dans la file et se règle", async () => {
    const played = await aliceAttacks(false);
    played.time.now += 1000;
    expect((await handleState(played.deps, ALICE)).status).toBe("done");
    await bobIsFought(played);
  });

  it("le combat réglé remet ses événements une seule fois : l'expérience contre un vrai joueur se mesure (C-17, ADR 0173)", async () => {
    const played = await aliceAttacks(false);
    const told: (readonly GameEvent[])[] = [];
    const deps: ServerDeps = { ...played.deps, onCatchUp: (events) => told.push(events) };
    played.time.now =
      Math.max(...played.war.attacks().map(({ record }) => record.resolveAt)) + 1000;
    expect((await handleState(deps, BOB)).status).toBe("done");
    expect((await handleState(deps, BOB)).status).toBe("done");
    expect(told).toHaveLength(1);
    const back = firstSortie(await stateOf(played.repo, ALICE), "raid")?.returnsAt ?? 0;
    played.time.now = back + 1000;
    const home = await handleState(deps, ALICE);
    if (home.status !== "done") throw new Error("état attendu");
    const trained = home.state.reports.find((report) => report.trained !== undefined)?.trained;
    expect(trained?.experience).toBeGreaterThan(0);
    expect(catchUpMeasures(told.at(-1) ?? [])).toContainEqual({
      measure: "experience:human",
      amount: trained?.experience,
    });
    const visits = told.length;
    expect((await handleState(deps, ALICE)).status).toBe("done");
    expect(told).toHaveLength(visits);
  });

  it("déjà enregistrée avec une demi-milliseconde, que la file avait refusée : la visite la répare", async () => {
    const played = await aliceAttacks(true);
    const { repo, war, time, deps } = played;
    expect(war.attacks()).toEqual([]);
    const stored = await repo.load(ALICE);
    if (stored === null) throw new Error("partie attendue");
    const broken = stored.state.replace(
      /("startedAt":\d+,"arrivesAt":\d+)(,"resolveAt":\d+)/,
      "$1.5$2.5",
    );
    expect(broken).not.toBe(stored.state);
    await repo.commit({
      playerId: ALICE,
      expectedVersion: stored.version,
      state: broken,
      order: null,
    });

    time.now += 1000;
    expect((await handleState(deps, ALICE)).status).toBe("done");
    expect((await repo.load(ALICE))?.state).not.toContain(".5");
    await bobIsFought(played);
  });
});

describe("deux attaques du même joueur le même jour, jouées par le serveur (B-01, T1-H8)", () => {
  it("seule la première défense apprend ×10 au héros, et le compte tient d'une visite à l'autre", async () => {
    const guard = "heros-ammonite";
    const guarded = (state: PlayerState): PlayerState => ({
      ...state,
      troops: partyOf({ hunter: 200 }),
      heroes: {
        ...state.heroes,
        owned: { [guard]: { level: 1, stars: 0, experience: 0 } },
        defense: guard,
      },
    });
    const many = (state: PlayerState) => ({ ...state, troops: partyOf({ hunter: 400 }) });
    const { repo, war, time, deps, bob0 } = await world(SEASON, null, {
      alice: many,
      bob: guarded,
    });
    const learned: number[] = [];
    for (const order of [1, 2]) {
      const sent = await handleOrder(deps, ALICE, {
        orderId: id(order),
        order: {
          type: "sendRaid",
          rival: `o:${String(bob0.slot)}`,
          party: partyOf({ hunter: 100 }),
        },
      });
      if (sent.status !== "done") throw new Error("envoi attendu");
      expect(sent.outcome).toMatchObject({ ok: true });
      time.now = (firstSortie(sent.state, "raid")?.returnsAt ?? 0) + 1000;
      const bob = await handleState(deps, BOB);
      if (bob.status !== "done") throw new Error("état attendu");
      learned.push(bob.state.reports[0]?.trained?.experience ?? 0);
      expect((await handleState(deps, ALICE)).status).toBe("done");
    }
    expect(war.attacks().map(({ status }) => status)).toEqual(["resolved", "resolved"]);
    const [first = 0, second = 0] = learned;
    expect(second).toBeGreaterThan(0);
    expect(first).toBeGreaterThan(5 * second);
    expect(Object.values((await stateOf(repo, BOB)).duels.guarded)).toEqual([2]);
  });
});

describe("la partie illisible d'un autre ne bloque pas un joueur sain (B-31)", () => {
  it("la partie illisible d'une cible : espionner et attaquer sont refusés, rien n'est dépensé", async () => {
    const { repo, war, deps, bob0 } = await world();
    const known = await deps.crowd?.();
    if (known === undefined) throw new Error("foule attendue");
    const logged: unknown[] = [];
    const seen: ServerDeps = {
      ...deps,
      crowd: () => Promise.resolve(known),
      log: (error) => logged.push(error),
    };
    const bob = await repo.load(BOB);
    if (bob === null) throw new Error("partie attendue");
    await repo.commit({ playerId: BOB, expectedVersion: bob.version, state: "{}", order: null });
    const before = await stateOf(repo, ALICE);
    const rival = `o:${String(bob0.slot)}`;
    const party = partyOf({ hunter: 60 });
    const refused = [
      { type: "spyRival", rival },
      { type: "sendRaid", rival, party },
    ];
    for (const [index, order] of refused.entries()) {
      const reply = await handleOrder(seen, ALICE, { orderId: id(index + 1), order });
      expect(reply.status === "done" && reply.outcome).toEqual({ ok: false, error: "human" });
      expect(logged).toHaveLength(index + 1);
    }
    const after = await stateOf(repo, ALICE);
    expect(after.spies).toBe(before.spies);
    expect(after.energy).toBe(before.energy);
    expect(after.troops).toEqual(before.troops);
    expect(after.sorties).toEqual([]);
    expect(after.duels).toEqual(before.duels);
    expect(after.spiedUntil).toEqual(before.spiedUntil);
    expect(war.attacks()).toEqual([]);
    expect(war.spies()).toEqual([]);

    const next = await handleOrder(seen, ALICE, {
      orderId: id(3),
      order: { type: "harvest", taps: 1 },
    });
    expect(next.status === "done" && next.outcome.ok).toBe(true);
  });

  it("une panne de la base en lisant la cible reste une panne : l'ordre n'est pas jugé", async () => {
    const { repo, deps, bob0 } = await world();
    const known = await deps.crowd?.();
    if (known === undefined) throw new Error("foule attendue");
    const broken: ServerDeps = {
      ...deps,
      crowd: () => Promise.resolve(known),
      repo: {
        ...repo,
        load: (player) =>
          player === BOB ? Promise.reject(new Error("base en panne")) : repo.load(player),
      },
    };
    const order = { type: "spyRival", rival: `o:${String(bob0.slot)}` };
    await expect(handleOrder(broken, ALICE, { orderId: id(1), order })).rejects.toThrow(
      "base en panne",
    );
    expect(await repo.findOutcome(ALICE, id(1))).toBeNull();
  });
});
