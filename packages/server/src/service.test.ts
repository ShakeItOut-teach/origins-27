import {
  SAVE_VERSION,
  DAY_MS,
  MICRO,
  cellDistance,
  deserializeState,
  oceanDeposits,
  oceanRivals,
  placeOffer,
  playerCell,
  productionRate,
  tutorialLoot,
  visiblePlaces,
  firstSortie,
} from "@o27/core";
import { BALANCE, PIGMENT_IDS, PLAIN_PORTRAIT } from "@o27/data";
import { describe, expect, it } from "vitest";
import { describeTake } from "./community";
import { createMemoryRepository } from "./memory";
import { handleOrder, handleState } from "./service";
import type { Repository, ServerDeps } from "./service";

const ALICE = "joueur-alice";
const BOB = "joueur-bob";
const START = 1_000_000;

/** Fabrique un identifiant d'ordre valide et différent à chaque numéro. */
function id(n: number): string {
  return `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
}

function setup(repo: Repository = createMemoryRepository()) {
  const time = { now: START + 60_000 };
  const deps: ServerDeps = {
    repo,
    clock: () => time.now,
    newSeed: () => 42,
    seasonStart: START,
    worldSeed: 27,
  };
  return { deps, time, repo };
}

const PIGMENTS = PIGMENT_IDS.slice(0, 4);

const paint = (n: number) => ({
  orderId: id(n),
  order: { type: "choosePigment", pigment: PIGMENTS[n - 1] ?? "madder" },
});

const build = (n: number) => ({
  orderId: id(n),
  order: { type: "build", organelle: "mitochondrion" },
});

describe("ordre", () => {
  it("le pigment se choisit par le serveur dès la naissance, puis se change (ADR 0075)", async () => {
    const { deps } = setup();
    const choose = (n: number, pigment: unknown) =>
      handleOrder(deps, ALICE, { orderId: id(n), order: { type: "choosePigment", pigment } });
    // Le tout premier geste du joueur, avant même de récolter : la partie naît avec ce pigment.
    const born = await choose(80, "verdigris");
    expect(born).toMatchObject({ status: "done", outcome: { ok: true } });
    if (born.status !== "done") return;
    expect(born.state.pigment).toBe("verdigris");
    const changed = await choose(81, "madder");
    expect(changed).toMatchObject({ status: "done", outcome: { ok: true } });
    const seen = await handleState(deps, ALICE);
    expect(seen).toMatchObject({ status: "done", state: { pigment: "madder" } });
    expect((await choose(82, "or")).status).toBe("invalid");
    expect((await choose(83, 220)).status).toBe("invalid");
  });

  it("la récompense d'un tuto passe par le serveur, une seule fois (ADR 0070)", async () => {
    const { deps } = setup();
    const claim = (n: number, tutorial: string) =>
      handleOrder(deps, ALICE, { orderId: id(n), order: { type: "claimTutorial", tutorial } });
    const first = await claim(90, "Build");
    expect(first).toMatchObject({ status: "done", outcome: { ok: true } });
    if (first.status !== "done") return;
    expect(first.state.tutorialRewards).toEqual(["Build"]);
    const held = BALANCE.birth.sugar + tutorialLoot("Build").sugar;
    expect(first.state.resources.sugar).toBe(held * MICRO);
    const again = await claim(91, "Build");
    expect(again).toMatchObject({
      status: "done",
      outcome: { ok: false, error: "alreadyClaimed" },
    });
    const later = await claim(92, "Hunt");
    expect(later).toMatchObject({ status: "done", outcome: { ok: false, error: "locked" } });
    expect((await claim(93, "Nope")).status).toBe("invalid");
  });

  it("crée le joueur à son premier ordre et applique l'ordre", async () => {
    const { deps } = setup();
    const reply = await handleOrder(deps, ALICE, build(1));
    expect(reply.status).toBe("done");
    if (reply.status !== "done") return;
    expect(reply.outcome.ok).toBe(true);
    expect(reply.state.construction?.organelle).toBe("mitochondrion");
    expect(reply.state.seed).toBe(42);
  });

  it("le premier bâtiment marque la partie comme jouée, pour ne jamais l'écraser (ADR 0284)", async () => {
    const { deps } = setup();
    await handleOrder(deps, ALICE, paint(1));
    const reply = await handleOrder(deps, ALICE, build(2));
    expect(reply).toMatchObject({ status: "done", state: { counters: { harvests: 1 } } });
  });

  it("un site resté ouvert touche encore la cellule : accepté, sans rien donner ni casser (ADR 0284)", async () => {
    const { deps } = setup();
    const born = await handleState(deps, ALICE);
    const old = (n: number, order: object) => handleOrder(deps, ALICE, { orderId: id(n), order });
    const touched = await old(1, { type: "harvest", taps: 100 });
    expect(touched).toMatchObject({ status: "done", outcome: { ok: true } });
    if (touched.status !== "done" || born.status !== "done") throw new Error("état attendu");
    expect(touched.state.resources).toEqual(born.state.resources);
    const claimed = await old(2, { type: "claimTutorial", tutorial: "Harvest" });
    expect(claimed).toMatchObject({ status: "done", outcome: { ok: false, error: "locked" } });
    expect(await handleOrder(deps, ALICE, build(3))).toMatchObject({ outcome: { ok: true } });
  });

  it("rejouer le même identifiant renvoie le même résultat sans rien refaire", async () => {
    const { deps, time } = setup();
    const first = await handleOrder(deps, ALICE, paint(1));
    time.now += 5000;
    const again = await handleOrder(deps, ALICE, paint(1));
    expect(first.status).toBe("done");
    expect(again.status).toBe("done");
    if (first.status !== "done" || again.status !== "done") return;
    expect(again.outcome).toEqual(first.outcome);
    expect(again.state.pigment).toBe(PIGMENTS[0]);
  });

  it("refuse un ordre d'un palier non atteint", async () => {
    const { deps } = setup();
    const reply = await handleOrder(deps, ALICE, {
      orderId: id(1),
      order: { type: "build", organelle: "nursery" },
    });
    expect(reply).toMatchObject({ status: "done", outcome: { ok: false, error: "locked" } });
  });

  it("ignore l'heure et tout champ en trop envoyés par le client", async () => {
    const { deps } = setup();
    const withTime = { ...paint(1), now: START + 999_999_999 };
    expect((await handleOrder(deps, ALICE, withTime)).status).toBe("invalid");
    const inOrder = { orderId: id(2), order: { type: "harvest", taps: 1, now: 5 } };
    expect((await handleOrder(deps, ALICE, inOrder)).status).toBe("invalid");
  });

  it.each([
    ["rien", null],
    ["un texte", "harvest"],
    ["un identifiant qui n'en est pas un", { orderId: "abc", order: { type: "harvest", taps: 1 } }],
    ["un ordre inconnu", { orderId: id(1), order: { type: "cheat" } }],
    ["trop de touchers", { orderId: id(1), order: { type: "harvest", taps: 100_000 } }],
  ])("refuse une demande mal formée : %s", async (_label, body) => {
    const { deps, repo } = setup();
    expect((await handleOrder(deps, ALICE, body)).status).toBe("invalid");
    expect(await repo.load(ALICE)).toBeNull();
  });

  it("deux ordres simultanés du même joueur comptent tous les deux, une seule fois", async () => {
    const { deps } = setup();
    await handleOrder(deps, ALICE, paint(1));
    const replies = await Promise.all([
      handleOrder(deps, ALICE, paint(2)),
      handleOrder(deps, ALICE, paint(3)),
      handleOrder(deps, ALICE, paint(4)),
    ]);
    expect(replies.map((reply) => reply.status)).toEqual(["done", "done", "done"]);
    const final = await handleState(deps, ALICE);
    expect(final.status).toBe("done");
    if (final.status !== "done") return;
    expect(final.state.pigment).toBe(PIGMENTS.at(-1));
  });

  it("deux envois simultanés du même ordre ne comptent qu'une fois", async () => {
    const { deps } = setup();
    const replies = await Promise.all([
      handleOrder(deps, ALICE, paint(1)),
      handleOrder(deps, ALICE, paint(1)),
    ]);
    expect(replies.map((reply) => reply.status)).toEqual(["done", "done"]);
    const final = await handleState(deps, ALICE);
    if (final.status !== "done") throw new Error("état attendu");
    expect(final.state.pigment).toBe(PIGMENTS[0]);
  });

  it("répond « occupé » si l'écriture échoue sans cesse, sans tourner en rond", async () => {
    const memory = createMemoryRepository();
    let commits = 0;
    const { deps } = setup({
      ...memory,
      commit: () => {
        commits += 1;
        return Promise.resolve(false);
      },
    });
    expect((await handleOrder(deps, ALICE, paint(1))).status).toBe("busy");
    expect(commits).toBe(4);
  });

  it("les joueurs ne se mélangent pas", async () => {
    const { deps } = setup();
    await handleOrder(deps, ALICE, paint(1));
    const bob = await handleState(deps, BOB);
    if (bob.status !== "done") throw new Error("état attendu");
    expect(bob.state.pigment).toBeNull();
    expect(bob.created).toBe(true);
  });

  it("le jeu n'avance pas à reculons si l'horloge du serveur recule", async () => {
    const { deps, time } = setup();
    await handleOrder(deps, ALICE, paint(1));
    time.now -= 30_000;
    const reply = await handleOrder(deps, ALICE, paint(2));
    expect(reply).toMatchObject({ status: "done", outcome: { ok: true } });
  });

  it("refuse tout avant le début de la saison", async () => {
    const { deps, time, repo } = setup();
    time.now = START - 1;
    expect((await handleOrder(deps, ALICE, paint(1))).status).toBe("closed");
    expect((await handleState(deps, ALICE)).status).toBe("closed");
    expect(await repo.load(ALICE)).toBeNull();
  });
});

describe("place dans la goutte", () => {
  it("chaque joueur reçoit sa propre place, dans la goutte de la saison", async () => {
    const { deps } = setup();
    const alice = await handleState(deps, ALICE);
    const bob = await handleState(deps, BOB);
    if (alice.status !== "done" || bob.status !== "done") throw new Error("état attendu");
    expect(alice.state.worldSeed).toBe(27);
    expect(bob.state.worldSeed).toBe(27);
    expect(alice.state.slot).not.toBe(bob.state.slot);
    const again = await handleState(deps, ALICE);
    if (again.status !== "done") throw new Error("état attendu");
    expect(again.state.slot).toBe(alice.state.slot);
  });

  it("une partie d'avant la carte reçoit une place sans rien perdre", async () => {
    const { deps, repo } = setup();
    const first = await handleOrder(deps, ALICE, paint(1));
    if (first.status !== "done") throw new Error("ordre attendu");
    const stored = await repo.load(ALICE);
    if (stored === null) throw new Error("partie attendue");
    // On retire ce que la carte a ajouté, pour retrouver la forme d'une ancienne sauvegarde.
    const added = ["worldSeed", "slot", "energy", "energyAt", "expedition", "placeReadyAt"];
    const old = Object.fromEntries(
      Object.entries(JSON.parse(stored.state) as Record<string, unknown>).filter(
        ([key]) => !added.includes(key),
      ),
    );
    await repo.commit({
      playerId: ALICE,
      expectedVersion: stored.version,
      state: JSON.stringify({
        ...old,
        version: 1,
        counters: { ...first.state.counters, harvests: 3 },
      }),
      order: null,
    });

    const back = await handleState(deps, ALICE);
    if (back.status !== "done") throw new Error("état attendu");
    expect(back.state.version).toBe(SAVE_VERSION);
    expect(back.state.counters.harvests).toBe(3);
    expect(back.state.worldSeed).toBe(27);
    expect(back.state.slot).toBeGreaterThan(first.state.slot);
    const later = await handleState(deps, ALICE);
    if (later.status !== "done") throw new Error("état attendu");
    expect(later.state.slot).toBe(back.state.slot);
  });

  it("une expédition envoyée passe par le serveur et revient avec son butin", async () => {
    const { deps, time, repo } = setup();
    const start = await handleState(deps, ALICE);
    if (start.status !== "done") throw new Error("état attendu");
    const stored = await repo.load(ALICE);
    if (stored === null) throw new Error("partie attendue");
    // On place le joueur au palier 3 sans rejouer toute la partie.
    const ready = {
      ...start.state,
      tier: 3,
      counters: { ...start.state.counters, harvests: 10, organellesBuilt: 3, mutationsChosen: 1 },
      mutations: ["thrift"],
    };
    await repo.commit({
      playerId: ALICE,
      expectedVersion: stored.version,
      state: JSON.stringify(ready),
      order: null,
    });
    const [nearest] = visiblePlaces(27, start.state.slot);
    if (nearest === undefined) throw new Error("lieu attendu");

    const sent = await handleOrder(deps, ALICE, {
      orderId: id(50),
      order: { type: "sendExpedition", place: nearest.id },
    });
    expect(sent).toMatchObject({ status: "done", outcome: { ok: true } });
    const unknown = await handleOrder(deps, ALICE, {
      orderId: id(51),
      order: { type: "sendExpedition", place: "pas un lieu" },
    });
    expect(unknown.status).toBe("invalid");

    time.now += placeOffer(nearest).durationMs;
    const back = await handleState(deps, ALICE);
    if (back.status !== "done") throw new Error("état attendu");
    expect(firstSortie(back.state, "expedition")).toBeNull();
    expect(back.state.counters.mapHarvests).toBe(1);
    const { resource, loot } = placeOffer(nearest);
    expect(back.state.resources[resource]).toBe(start.state.resources[resource] + loot);
  });
});

describe("la file des naissances (ADR 0096)", () => {
  it("pendant une naissance, d'autres ordres passent par le serveur, et la file se relit", async () => {
    const { deps, repo } = setup();
    const start = await handleState(deps, ALICE);
    if (start.status !== "done") throw new Error("état attendu");
    const stored = await repo.load(ALICE);
    if (stored === null) throw new Error("partie attendue");
    // On place le joueur au palier 4, Centrosome bâti, sans rejouer toute la partie.
    const ready = {
      ...start.state,
      tier: 4,
      counters: { ...start.state.counters, harvests: 10, organellesBuilt: 3, mutationsChosen: 1 },
      organelles: { ...start.state.organelles, mitochondrion: 4, nursery: 2, nucleus: 3 },
      resources: { sugar: 50_000 * MICRO, bricks: 50_000 * MICRO, proteins: 0 },
    };
    await repo.commit({
      playerId: ALICE,
      expectedVersion: stored.version,
      state: JSON.stringify(ready),
      order: null,
    });

    const first = await handleOrder(deps, ALICE, {
      orderId: id(90),
      order: { type: "trainTroop", troop: "hunter", count: 2 },
    });
    expect(first).toMatchObject({ status: "done", outcome: { ok: true } });
    const second = await handleOrder(deps, ALICE, {
      orderId: id(91),
      order: { type: "trainTroop", troop: "hunter", count: 1 },
    });
    expect(second).toMatchObject({ status: "done", outcome: { ok: true } });
    if (second.status !== "done") throw new Error("réponse attendue");
    // Même sorte : le lot qui naît grossit ; une autre sorte attend dans la file.
    expect(second.state.training).toMatchObject({ troop: "hunter", remaining: 3 });
    const third = await handleOrder(deps, ALICE, {
      orderId: id(92),
      order: { type: "trainTroop", troop: "swift", count: 1 },
    });
    expect(third).toMatchObject({ status: "done", outcome: { ok: true } });
    if (third.status !== "done") throw new Error("réponse attendue");
    expect(third.state.training).toEqual(second.state.training);
    expect(third.state.trainingQueue).toEqual([
      expect.objectContaining({ troop: "swift", count: 1 }),
    ]);

    // La partie gardée en base se relit telle quelle, file comprise.
    const saved = await repo.load(ALICE);
    if (saved === null) throw new Error("partie attendue");
    const reread = deserializeState(saved.state);
    expect(reread.training).toEqual(third.state.training);
    expect(reread.trainingQueue).toEqual(third.state.trainingQueue);
    const visit = await handleState(deps, ALICE);
    if (visit.status !== "done") throw new Error("état attendu");
    expect(visit.state.trainingQueue).toEqual(third.state.trainingQueue);
  });
});

describe("océan et alliances", () => {
  it("au jour 9, récolte, espionnage et alliances passent par le serveur", async () => {
    const { deps, time, repo } = setup();
    const start = await handleState(deps, ALICE);
    if (start.status !== "done") throw new Error("état attendu");
    const stored = await repo.load(ALICE);
    if (stored === null) throw new Error("partie attendue");
    // On place le joueur au palier 8, bien installé, sans rejouer toute la partie.
    const ready = {
      ...start.state,
      tier: 8,
      counters: {
        ...start.state.counters,
        harvests: 10,
        organellesBuilt: 4,
        mutationsChosen: 1,
        mapHarvests: 5,
        huntsWon: 1,
      },
      boostMs: 0,
      startBoostMs: 0,
      mutations: ["thrift"],
      // Les Cils au rang 1 : le Noyau 2 les demande (rotation du lot 3).
      organelles: {
        ...start.state.organelles,
        mitochondrion: 3,
        vacuole: 5,
        ribosome: 2,
        cilia: 1,
      },
      resources: { sugar: 400 * MICRO, bricks: 400 * MICRO, proteins: 50 * MICRO },
      nextRaidAt: START + 30 * DAY_MS,
    };
    await repo.commit({
      playerId: ALICE,
      expectedVersion: stored.version,
      state: JSON.stringify(ready),
      order: null,
    });

    // Avant le jour 9 : pas d'alliance, et ses ordres sont refusés.
    time.now = START + 6 * DAY_MS;
    const early = await handleOrder(deps, ALICE, { orderId: id(60), order: { type: "claimGift" } });
    expect(early).toMatchObject({ status: "done", outcome: { ok: false, error: "locked" } });

    // Le jour 9 : une bannière a recruté le joueur.
    time.now = START + 8 * DAY_MS + 60_000;
    const open = await handleState(deps, ALICE);
    if (open.status !== "done") throw new Error("état attendu");
    expect(open.state.tier).toBe(9);
    expect(open.state.alliance).not.toBeNull();

    const gift = await handleOrder(deps, ALICE, { orderId: id(61), order: { type: "claimGift" } });
    expect(gift).toMatchObject({ status: "done", outcome: { ok: true } });
    const given = await handleOrder(deps, ALICE, {
      orderId: id(62),
      order: { type: "donate", tech: "membrane" },
    });
    expect(given).toMatchObject({ status: "done", outcome: { ok: true } });
    if (given.status !== "done") return;
    expect(given.state.alliance?.donations).toBe(1);

    // Un gisement et un organisme de l'océan : leurs identifiants passent la validation.
    const home = playerCell(given.state);
    const deposit = oceanDeposits(27, time.now, given.state.seasonStart)
      .filter((entry) => entry.zone === 0 && entry.endsAt - time.now > 3_600_000)
      .sort((one, other) => cellDistance(home, one) - cellDistance(home, other))[0];
    if (deposit === undefined) throw new Error("gisement attendu");
    const gatherBody = { orderId: id(63), order: { type: "gather", deposit: deposit.id } };
    const gathered = await handleOrder(deps, ALICE, gatherBody);
    expect(gathered).toMatchObject({ status: "done", outcome: { ok: true } });
    // Ce qui est chargé est noté pour les autres humains, une seule fois.
    const take = describeTake(ALICE, gatherBody, gathered);
    expect(take?.deposit).toBe(deposit.id);
    // Qui a pris : la base en tire son monde, et les gisements d'un monde restent les siens.
    expect(take?.player).toBe(ALICE);
    expect(take?.amount).toBeGreaterThan(0);
    expect(describeTake(ALICE, gatherBody, await handleOrder(deps, ALICE, gatherBody))).toBeNull();
    const [neighbour] = oceanRivals(given.state);
    if (neighbour === undefined) throw new Error("voisin attendu");
    const spied = await handleOrder(deps, ALICE, {
      orderId: id(64),
      order: { type: "spyRival", rival: neighbour.id },
    });
    expect(spied.status).toBe("done");
    // L'accélérateur passe la validation ; sans accélérateur en réserve, le moteur le refuse.
    const boost = await handleOrder(deps, ALICE, {
      orderId: id(66),
      order: { type: "useBoost", target: "construction" },
    });
    expect(boost).toMatchObject({ status: "done", outcome: { ok: false, error: "noBoost" } });
    if (boost.status !== "done") return;
    // Ouvrir un coffre passe la validation ; sans coffre en attente, le moteur le refuse.
    const chest = await handleOrder(deps, ALICE, {
      orderId: id(67),
      order: { type: "openReward", index: 0 },
    });
    expect(chest.status).toBe("done");
    // Recherche militaire et récolte automatique passent aussi par le serveur.
    const auto = await handleOrder(deps, ALICE, {
      orderId: id(68),
      order: { type: "setAutoHarvest", on: true },
    });
    expect(auto).toMatchObject({ status: "done", outcome: { ok: true } });
    const drilled = await handleOrder(deps, ALICE, {
      orderId: id(69),
      order: { type: "drill", power: "guard" },
    });
    expect(drilled.status).toBe("done");
    // Sortir des eaux passe la validation ; trop tôt, le moteur le refuse.
    const apex = await handleOrder(deps, ALICE, { orderId: id(70), order: { type: "leaveWater" } });
    expect(apex).toMatchObject({ status: "done", outcome: { ok: false, error: "locked" } });
    // La file de chantiers : un second chantier attend, puis on le retire, remboursé.
    // Le Noyau d'abord : c'est lui qui ouvre le niveau suivant des autres organites.
    const launched = await handleOrder(deps, ALICE, {
      orderId: id(71),
      order: { type: "upgrade", organelle: "nucleus" },
    });
    expect(launched).toMatchObject({ status: "done", outcome: { ok: true } });
    // Annuler dans la minute (QV-12) : le chantier du Noyau est rendu ; ensuite, rien à annuler.
    const undo = { type: "undoStart", target: "construction" } as const;
    const undone = await handleOrder(deps, ALICE, { orderId: id(75), order: undo });
    expect(undone).toMatchObject({
      status: "done",
      outcome: { ok: true },
      state: { construction: null },
    });
    const twice = await handleOrder(deps, ALICE, { orderId: id(76), order: undo });
    expect(twice).toMatchObject({ status: "done", outcome: { ok: false, error: "nothingToUndo" } });
    const odd = { type: "undoStart", target: "boost" };
    expect((await handleOrder(deps, ALICE, { orderId: id(77), order: odd })).status).toBe(
      "invalid",
    );
    const first = await handleOrder(deps, ALICE, {
      orderId: id(78),
      order: { type: "upgrade", organelle: "nucleus" },
    });
    expect(first).toMatchObject({ status: "done", outcome: { ok: true } });
    const queued = await handleOrder(deps, ALICE, {
      orderId: id(72),
      order: { type: "upgrade", organelle: "nucleus" },
    });
    expect(queued).toMatchObject({ status: "done", outcome: { ok: true } });
    if (queued.status !== "done") return;
    expect(queued.state.buildQueue).toHaveLength(1);
    const removed = await handleOrder(deps, ALICE, { orderId: id(73), order: { type: "unqueue" } });
    expect(removed).toMatchObject({ status: "done", outcome: { ok: true } });
    if (removed.status !== "done") return;
    expect(removed.state.buildQueue).toHaveLength(0);
    expect(removed.state.resources.bricks).toBe(
      first.status === "done" ? first.state.resources.bricks : 0,
    );
    const empty = await handleOrder(deps, ALICE, { orderId: id(74), order: { type: "unqueue" } });
    expect(empty).toMatchObject({ status: "done", outcome: { ok: false, error: "queueEmpty" } });
    // Un chantier mis en file a fermé la fenêtre d'annulation, même retiré depuis (QV-12).
    const closed = await handleOrder(deps, ALICE, { orderId: id(79), order: undo });
    expect(closed).toMatchObject({
      status: "done",
      outcome: { ok: false, error: "nothingToUndo" },
    });
    // Le journal a suivi le joueur côté serveur.
    expect(Array.isArray(boost.state.reports)).toBe(true);
    const wrong = await handleOrder(deps, ALICE, {
      orderId: id(65),
      order: { type: "joinAlliance", banner: "pirates" },
    });
    expect(wrong.status).toBe("invalid");
  });
});

describe("les 27 chemins : la fourche du souffle reste fermée en ligne (RJ-04, ADR 0077)", () => {
  /** Un joueur du palier 9 au jour 10, Pouponnière construite, riche ; `paths` : ses branches. */
  async function grown(paths: unknown = { breath: null }) {
    const { deps, time, repo } = setup();
    const start = await handleState(deps, ALICE);
    if (start.status !== "done") throw new Error("état attendu");
    const stored = await repo.load(ALICE);
    if (stored === null) throw new Error("partie attendue");
    const ready = {
      ...start.state,
      tier: 9,
      organelles: { ...start.state.organelles, mitochondrion: 3, vacuole: 6, nursery: 3 },
      resources: { sugar: 2_000 * MICRO, bricks: 2_000 * MICRO, proteins: 200 * MICRO },
      nextRaidAt: START + 30 * DAY_MS,
      paths,
    };
    await repo.commit({
      playerId: ALICE,
      expectedVersion: stored.version,
      state: JSON.stringify(ready),
      order: null,
    });
    time.now = START + 9 * DAY_MS + 60_000;
    return { deps, repo };
  }

  it("le choix d'une branche passe le schéma, puis le moteur le refuse : la fourche est fermée", async () => {
    const { deps, repo } = await grown();
    for (const [n, path] of [
      [70, "photosynthesis"],
      [71, "chemosynthesis"],
      [72, "fermentation"],
    ] as const) {
      const reply = await handleOrder(deps, ALICE, {
        orderId: id(n),
        order: { type: "choosePath", path },
      });
      expect(reply).toMatchObject({ status: "done", outcome: { ok: false, error: "locked" } });
      if (reply.status === "done") {
        expect(reply.state.paths).toEqual({ breath: null, sense: null, body: null });
      }
    }
    // Rien d'écrit dans la partie : ni branche, ni troupe de branche.
    const saved = await repo.load(ALICE);
    expect(saved?.state).not.toContain('"paths"');
    expect(saved?.state).not.toContain("diatom");
  });

  it("une forme fausse est refusée avant le moteur", async () => {
    const { deps } = await grown();
    const wrong = [
      { type: "choosePath" },
      { type: "choosePath", path: "flagellum" },
      { type: "choosePath", path: 3 },
      { type: "choosePath", path: "fermentation", at: 0 },
    ];
    for (const [index, order] of wrong.entries()) {
      const reply = await handleOrder(deps, ALICE, { orderId: id(80 + index), order });
      expect(reply.status).toBe("invalid");
    }
  });

  it("sans branche, aucune troupe de branche ne naît", async () => {
    const { deps } = await grown();
    for (const [n, troop] of [
      [90, "diatom"],
      [91, "beggiatoa"],
      [92, "metopus"],
    ] as const) {
      const reply = await handleOrder(deps, ALICE, {
        orderId: id(n),
        order: { type: "trainTroop", troop, count: 1 },
      });
      expect(reply).toMatchObject({ status: "done", outcome: { ok: false, error: "locked" } });
    }
  });

  it("une partie qui a une branche la garde ; un second choix est refusé ; une branche fermée n'a aucun ordre", async () => {
    const chosen = { breath: { path: "fermentation", at: START + 4 * DAY_MS } };
    const { deps, repo } = await grown(chosen);
    const again = await handleOrder(deps, ALICE, {
      orderId: id(100),
      order: { type: "choosePath", path: "photosynthesis" },
    });
    expect(again).toMatchObject({ status: "done", outcome: { ok: false } });
    if (again.status === "done")
      expect(again.state.paths).toEqual({ ...chosen, sense: null, body: null });
    for (const [n, troop] of [
      [101, "diatom"],
      [102, "beggiatoa"],
    ] as const) {
      const closed = await handleOrder(deps, ALICE, {
        orderId: id(n),
        order: { type: "trainTroop", troop, count: 1 },
      });
      expect(closed).toMatchObject({ status: "done", outcome: { ok: false, error: "pathClosed" } });
    }
    const mine = await handleOrder(deps, ALICE, {
      orderId: id(103),
      order: { type: "trainTroop", troop: "metopus", count: 2 },
    });
    expect(mine).toMatchObject({ status: "done", outcome: { ok: true } });
    const saved = await repo.load(ALICE);
    expect(saved?.state).toContain('"paths":{"breath":{"path":"fermentation"');
  });
});

describe("les 27 chemins : la fourche de la perception reste fermée en ligne (RJ-07, ADR 0077)", () => {
  /** Un joueur du palier 9 au jour 10, qui a déjà pris la Fermentation au souffle. */
  async function grown() {
    const { deps, time, repo } = setup();
    const start = await handleState(deps, ALICE);
    if (start.status !== "done") throw new Error("état attendu");
    const stored = await repo.load(ALICE);
    if (stored === null) throw new Error("partie attendue");
    const ready = {
      ...start.state,
      tier: 9,
      organelles: { ...start.state.organelles, mitochondrion: 3, vacuole: 6, nursery: 3 },
      resources: { sugar: 2_000 * MICRO, bricks: 2_000 * MICRO, proteins: 200 * MICRO },
      nextRaidAt: START + 30 * DAY_MS,
      paths: { breath: { path: "fermentation", at: START + 4 * DAY_MS } },
    };
    await repo.commit({
      playerId: ALICE,
      expectedVersion: stored.version,
      state: JSON.stringify(ready),
      order: null,
    });
    time.now = START + 9 * DAY_MS + 60_000;
    return { deps, repo };
  }

  it("le choix d'une branche de la perception passe le schéma, puis le moteur le refuse : fermée", async () => {
    const { deps, repo } = await grown();
    for (const [n, path] of [
      [110, "magnetosomes"],
      [111, "ocellus"],
      [112, "pseudopods"],
    ] as const) {
      const reply = await handleOrder(deps, ALICE, {
        orderId: id(n),
        order: { type: "choosePath", path },
      });
      expect(reply).toMatchObject({ status: "done", outcome: { ok: false, error: "locked" } });
      if (reply.status === "done") {
        expect(reply.state.paths.breath?.path).toBe("fermentation");
        expect(reply.state.paths.sense).toBeNull();
      }
    }
    // Rien d'écrit : ni perception, ni troupe de la perception.
    const saved = await repo.load(ALICE);
    expect(saved?.state).toContain('"paths":{"breath":{"path":"fermentation"');
    expect(saved?.state).not.toContain('"sense"');
    expect(saved?.state).not.toContain("erythropsidinium");
  });

  it("une forme fausse est refusée avant le moteur", async () => {
    const { deps } = await grown();
    const wrong = [
      { type: "choosePath", path: "eye" },
      { type: "choosePath", path: "Ocellus" },
      { type: "choosePath", path: "ocellus", fork: "sense" },
      { type: "choosePath", fork: "sense" },
      { type: "choosePath", path: ["ocellus"] },
      { type: "trainTroop", troop: "erythropsidinium", count: 0 },
    ];
    for (const [index, order] of wrong.entries()) {
      const reply = await handleOrder(deps, ALICE, { orderId: id(120 + index), order });
      expect(reply.status).toBe("invalid");
    }
  });

  it("sans branche de la perception, aucune de ses troupes ne naît", async () => {
    const { deps } = await grown();
    for (const [n, troop] of [
      [130, "nauplius"],
      [131, "erythropsidinium"],
      [132, "foraminifer"],
    ] as const) {
      const reply = await handleOrder(deps, ALICE, {
        orderId: id(n),
        order: { type: "trainTroop", troop, count: 1 },
      });
      expect(reply).toMatchObject({ status: "done", outcome: { ok: false, error: "locked" } });
    }
  });
});

describe("les 27 chemins : la fourche du corps reste fermée en ligne (RJ-08, ADR 0077)", () => {
  /** Un joueur du palier 11 au jour 18, qui a déjà pris la Fermentation et l'Œil. */
  async function grown() {
    const { deps, time, repo } = setup();
    const start = await handleState(deps, ALICE);
    if (start.status !== "done") throw new Error("état attendu");
    const stored = await repo.load(ALICE);
    if (stored === null) throw new Error("partie attendue");
    const ready = {
      ...start.state,
      tier: 11,
      organelles: { ...start.state.organelles, mitochondrion: 3, vacuole: 8, nursery: 4 },
      resources: { sugar: 5_000 * MICRO, bricks: 5_000 * MICRO, proteins: 500 * MICRO },
      nextRaidAt: START + 30 * DAY_MS,
      paths: {
        breath: { path: "fermentation", at: START + 4 * DAY_MS },
        sense: { path: "ocellus", at: START + 9 * DAY_MS },
      },
    };
    await repo.commit({
      playerId: ALICE,
      expectedVersion: stored.version,
      state: JSON.stringify(ready),
      order: null,
    });
    time.now = START + 17 * DAY_MS + 60_000;
    return { deps, repo };
  }

  it("le choix d'un corps passe le schéma, puis le moteur le refuse : fermée", async () => {
    const { deps, repo } = await grown();
    for (const [n, path] of [
      [140, "shell"],
      [141, "colony"],
      [142, "greatPredator"],
    ] as const) {
      const reply = await handleOrder(deps, ALICE, {
        orderId: id(n),
        order: { type: "choosePath", path },
      });
      expect(reply).toMatchObject({ status: "done", outcome: { ok: false, error: "locked" } });
      if (reply.status === "done") {
        expect(reply.state.paths.sense?.path).toBe("ocellus");
        expect(reply.state.paths.body).toBeNull();
      }
    }
    // Rien d'écrit : ni corps, ni troupe du corps.
    const saved = await repo.load(ALICE);
    expect(saved?.state).toContain('"sense":{"path":"ocellus"');
    expect(saved?.state).not.toContain('"body"');
    expect(saved?.state).not.toContain("ctenophore");
  });

  it("une forme fausse est refusée avant le moteur", async () => {
    const { deps } = await grown();
    const wrong = [
      { type: "choosePath", path: "predator" },
      { type: "choosePath", path: "Shell" },
      { type: "choosePath", path: "shell", fork: "body" },
      { type: "choosePath", fork: "body" },
      { type: "choosePath", path: ["colony"] },
      { type: "trainTroop", troop: "volvox", count: 0 },
      { type: "trainTroop", troop: "coccolith", count: 1 },
    ];
    for (const [index, order] of wrong.entries()) {
      const reply = await handleOrder(deps, ALICE, { orderId: id(150 + index), order });
      expect(reply.status).toBe("invalid");
    }
  });

  it("sans corps, aucune de ses troupes ne naît", async () => {
    const { deps } = await grown();
    for (const [n, troop] of [
      [160, "coccolithophore"],
      [161, "volvox"],
      [162, "ctenophore"],
    ] as const) {
      const reply = await handleOrder(deps, ALICE, {
        orderId: id(n),
        order: { type: "trainTroop", troop, count: 1 },
      });
      expect(reply).toMatchObject({ status: "done", outcome: { ok: false, error: "locked" } });
    }
  });
});

describe("état", () => {
  it("première visite : une cellule neuve", async () => {
    const { deps } = setup();
    const reply = await handleState(deps, ALICE);
    if (reply.status !== "done") throw new Error("état attendu");
    expect(reply.created).toBe(true);
    expect(reply.state.tier).toBe(0);
    expect((await handleState(deps, ALICE)).status).toBe("done");
  });

  it("retour après 8 heures : la production est comptée et racontée", async () => {
    const { deps, time } = setup();
    // Dix récoltes ouvrent le palier 1, puis on construit la centrale.
    for (let n = 1; n <= 10; n += 1) {
      time.now += 200;
      await handleOrder(deps, ALICE, paint(n));
    }
    const build = await handleOrder(deps, ALICE, {
      orderId: id(11),
      order: { type: "build", organelle: "mitochondrion" },
    });
    expect(build).toMatchObject({ status: "done", outcome: { ok: true } });

    time.now += 8 * 3_600_000;
    const back = await handleState(deps, ALICE);
    if (back.status !== "done") throw new Error("état attendu");
    expect(back.created).toBe(false);
    expect(back.state.organelles.mitochondrion).toBe(1);
    expect(back.absence.elapsedMs).toBe(8 * 3_600_000);
    expect(back.absence.constructionsDone).toEqual([{ organelle: "mitochondrion", level: 1 }]);
    // La réserve de base plafonne le sucre à 80 ; le premier jour, la réserve de départ garde en
    // plus sept heures de production de la Centrale (ADR 0141). Huit heures en donnent plus.
    const night = productionRate(back.state, "sugar") * BALANCE.startReserve.hours * 3_600_000;
    expect(night).toBeGreaterThan(0);
    expect(back.state.resources.sugar).toBe(BALANCE.baseStorage.sugar * MICRO + night);
  });
});

describe("le même océan : le serveur calcule avec les autres humains", () => {
  it("donne la foule au moteur, sans la sauvegarder dans la partie", async () => {
    const repo = createMemoryRepository();
    const { deps } = setup(repo);
    const bobCard = {
      slot: 11,
      name: "Humanus bobensis",
      hue: 30,
      tier: 3,
      zone: 0,
      scores: { power: 999_999, cell: 999_999, troops: 0, loot: 0, defense: 0, duel: 0 },
      week: 0,
      contest: 0,
      seenAt: START,
      family: null,
      banner: null,
      given: 0,
      shield: 0,
      portrait: PLAIN_PORTRAIT,
    };
    const shared: ServerDeps = { ...deps, crowd: () => Promise.resolve({ cards: [bobCard] }) };
    const reply = await handleState(shared, ALICE);
    expect(reply.status).toBe("done");
    if (reply.status !== "done") return;
    expect(reply.state.crowd?.cards).toEqual([bobCard]);
    const stored = await repo.load(ALICE);
    expect(stored?.state).not.toContain("bobensis");

    const order = await handleOrder(shared, ALICE, paint(1));
    expect(order.status).toBe("done");
    if (order.status !== "done") return;
    expect(order.state.crowd?.cards).toHaveLength(1);
  });

  it("sans foule, rien ne change", async () => {
    const { deps } = setup();
    const reply = await handleState(deps, BOB);
    expect(reply.status === "done" && reply.state.crowd === undefined).toBe(true);
  });
});
