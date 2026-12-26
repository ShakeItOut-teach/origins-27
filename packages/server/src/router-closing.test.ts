// La clôture de la saison à la porte d'entrée (R-139, tâches A2 et A4) : après la fermeture,
// chaque visite (`/etat`), chaque ordre (`/ordre`) et chaque lecture du podium fige d'abord un
// lot de parties, puis fait un pas de la clôture ; une visite lance l'effacement des saisons
// finies depuis 30 jours. Une panne de l'un ou de l'autre ne fait jamais échouer la requête.
import { CROWD_MAX_TAKEN, DAY_MS, WORLD_PLACES } from "@o27/core";
import { CHEAT, SEASON_CLOSING, SEASON_DAYS } from "@o27/data";
import { describe, expect, it } from "vitest";
import { INFO, JSON_HEADERS, NOW, ORDER_ID, setup, START } from "./router-setup";

describe("la clôture de la saison (R-139, tâche A2)", () => {
  const END = START + SEASON_DAYS * DAY_MS;

  it("une visite lance l'effacement des saisons finies depuis 30 jours, au plus une fois par heure", async () => {
    const t = setup();
    await t.post("etat", { info: INFO });
    t.time.now += SEASON_CLOSING.purgeEveryMinutes * 60_000 - 1;
    await t.post("etat", { info: INFO });
    await t.settle();
    expect(t.db.argsOf("effacer_saisons_finies")).toEqual([
      {
        p_debut_avant: new Date(NOW - (SEASON_DAYS + 30) * DAY_MS).toISOString(),
        p_limite: SEASON_CLOSING.purgeBatch,
      },
    ]);
    t.time.now += 1;
    await t.post("etat", { info: INFO });
    await t.settle();
    expect(t.db.argsOf("effacer_saisons_finies")).toHaveLength(2);
  });

  it("avec l'effacement, les signalements de triche trop vieux partent aussi (R-142c)", async () => {
    const t = setup();
    await t.post("etat", { info: INFO });
    await t.settle();
    expect(t.db.argsOf("purger_signalements")).toEqual([
      {
        p_purger_avant: new Date(NOW - (SEASON_DAYS + CHEAT.reportDays) * DAY_MS).toISOString(),
        p_limite: SEASON_CLOSING.purgeBatch,
      },
    ]);
    const names = t.names();
    expect(names.indexOf("effacer_saisons_finies")).toBeLessThan(
      names.indexOf("purger_signalements"),
    );
    // Au plus une fois par période, comme l'effacement.
    await t.post("etat", { info: INFO });
    await t.settle();
    expect(t.db.argsOf("purger_signalements")).toHaveLength(1);
  });

  it("les sanctions trop vieilles partent après les signalements, à la même date (R-142d)", async () => {
    const t = setup();
    await t.post("etat", { info: INFO });
    await t.settle();
    expect(t.db.argsOf("purger_sanctions")).toEqual(t.db.argsOf("purger_signalements"));
    const names = t.names();
    expect(names.indexOf("purger_signalements")).toBeLessThan(names.indexOf("purger_sanctions"));
    await t.post("etat", { info: INFO });
    await t.settle();
    expect(t.db.argsOf("purger_sanctions")).toHaveLength(1);
  });

  it("une panne de la purge des signalements n'empêche pas celle des sanctions", async () => {
    const t = setup();
    const purge = { message: "purge" };
    const sanctions = { message: "sanctions" };
    t.db.fail("purger_signalements", purge);
    t.db.fail("purger_sanctions", sanctions);
    expect((await t.post("etat", { info: INFO })).status).toBe(200);
    await t.settle();
    expect(t.logs).toEqual([purge, sanctions]);
  });

  it("une panne de l'effacement n'empêche pas la purge des signalements ; les deux vont au journal", async () => {
    const t = setup();
    const failure = { message: "effacement" };
    const purge = { message: "purge" };
    t.db.fail("effacer_saisons_finies", failure);
    t.db.fail("purger_signalements", purge);
    expect((await t.post("etat", { info: INFO })).status).toBe(200);
    await t.settle();
    expect(t.logs).toEqual([failure, purge]);
  });

  it("une panne de l'effacement va au journal ; la visite répond quand même", async () => {
    const t = setup();
    const failure = { message: "effacement" };
    t.db.fail("effacer_saisons_finies", failure);
    expect((await t.post("etat", { info: INFO })).status).toBe(200);
    await t.settle();
    expect(t.logs).toEqual([failure]);
  });

  it("avant la fermeture, aucun lot n'est pris", async () => {
    const t = setup();
    await t.post("etat", { info: INFO });
    await t.post("ordre", { orderId: ORDER_ID, order: { type: "harvest", taps: 1 } });
    expect(t.names()).not.toContain("prendre_lot_a_figer");
  });

  it("après la fermeture, une visite fige d'abord un lot de parties, avec la foule de leur monde", async () => {
    const t = setup();
    await t.post("etat", { info: INFO });
    const stored = t.states.get("10000000-0000-4000-8000-000000000001");
    if (stored === undefined) throw new Error("partie attendue");
    t.time.now = END + 3_600_000;
    // Le lot de la base : la partie de 10000000-0000-4000-8000-000000000001, comme si elle dormait, dans le monde 2.
    t.db.answer("prendre_lot_a_figer", () => ({
      monde: 2,
      lot: [
        {
          joueur: "10000000-0000-4000-8000-000000000001",
          place: 0,
          prisLe: NOW,
          etat: stored.etat,
          version: 1,
        },
      ],
    }));
    const reply = await t.post("etat", { info: INFO });
    expect(reply.status).toBe(200);
    const names = t.names();
    expect(names.indexOf("prendre_lot_a_figer")).toBeLessThan(names.lastIndexOf("attaques_dues"));
    expect(t.db.argsOf("prendre_lot_a_figer")).toEqual([
      {
        p_saison: 1,
        p_joueur: "10000000-0000-4000-8000-000000000001",
        p_taille_monde: WORLD_PLACES,
        p_lot: SEASON_CLOSING.batch,
        p_essais: SEASON_CLOSING.attempts,
        p_reserve_secondes: SEASON_CLOSING.reserveSeconds,
        p_effacer_avant: new Date(END + 3_600_000 - (SEASON_DAYS + 30) * DAY_MS).toISOString(),
      },
    ]);
    expect(t.db.argsOf("lire_foule_du_monde")).toContainEqual({
      p_saison: 1,
      p_monde: 2,
      p_taille: WORLD_PLACES,
      p_prises: CROWD_MAX_TAKEN,
    });
    const [written] = t.db.argsOf("ecrire_lot_fige") as {
      p_saison: number;
      p_debut: number;
      p_lignes: { joueur: string; version: number; etat: { now: number }; cle: string }[];
    }[];
    expect(written?.p_saison).toBe(1);
    expect(written?.p_debut).toBe(START);
    expect(written?.p_lignes).toHaveLength(1);
    expect(written?.p_lignes[0]).toMatchObject({
      joueur: "10000000-0000-4000-8000-000000000001",
      version: 1,
    });
    expect(written?.p_lignes[0]?.etat.now).toBe(END);
    expect(written?.p_lignes[0]?.cle).toMatch(/^[0-9]{61}$/);
    expect(t.logs).toEqual([]);
  });

  it("sans la foule du monde du lot, rien n'est figé ; la panne va au journal", async () => {
    const t = setup();
    await t.post("etat", { info: INFO });
    const stored = t.states.get("10000000-0000-4000-8000-000000000001");
    if (stored === undefined) throw new Error("partie attendue");
    t.time.now = END + 3_600_000;
    t.db.answer("prendre_lot_a_figer", () => ({
      monde: 2,
      lot: [
        {
          joueur: "10000000-0000-4000-8000-000000000001",
          place: 0,
          prisLe: NOW,
          etat: stored.etat,
          version: 1,
        },
      ],
    }));
    const failure = { message: "foule" };
    t.db.fail("lire_foule_du_monde", failure);
    expect((await t.post("etat", { info: INFO })).status).toBe(200);
    expect(t.names()).not.toContain("ecrire_lot_fige");
    expect(t.logs).toContainEqual(failure);
  });

  it("30 jours après la fermeture, plus aucun lot : la saison s'efface (B-13)", async () => {
    const t = setup();
    await t.post("etat", { info: INFO });
    t.time.now = END + SEASON_CLOSING.keepDays * DAY_MS;
    expect((await t.post("etat", { info: INFO })).status).toBe(200);
    await t.settle();
    expect(t.names()).not.toContain("prendre_lot_a_figer");
    expect(t.names()).toContain("effacer_saisons_finies");
  });

  it("une panne du lot va au journal ; la visite et l'ordre répondent quand même", async () => {
    const t = setup();
    await t.post("etat", { info: INFO });
    t.time.now = END + 60_000;
    const failure = { message: "lot" };
    t.db.fail("prendre_lot_a_figer", failure);
    const reply = await t.post("etat", { info: INFO });
    expect(reply.status).toBe(200);
    expect(reply.body).toMatchObject({ status: "done", state: { now: END } });
    const order = await t.post("ordre", { orderId: ORDER_ID, order: { type: "harvest", taps: 1 } });
    expect(order).toEqual({ status: 403, headers: JSON_HEADERS, body: { status: "closed" } });
    expect(t.logs).toEqual([failure, failure]);
  });

  it("après la fermeture, la visite n'écrit plus la planche : seul le lot l'écrit", async () => {
    const t = setup();
    await t.post("etat", { info: INFO });
    t.time.now = END + 60_000;
    await t.post("etat", { info: INFO });
    await t.settle();
    const visits = t.db.argsOf("noter_visite") as { p_planche: unknown }[];
    expect(visits.at(-1)?.p_planche).toBeNull();
  });
});

describe("le classement et le podium (R-139, tâche A4)", () => {
  const END = START + SEASON_DAYS * DAY_MS;

  it("après la fermeture, chaque requête fait un pas de la clôture, après son lot", async () => {
    const t = setup();
    await t.post("etat", { info: INFO });
    t.time.now = END + 60_000;
    await t.post("etat", { info: INFO });
    await t.post("ordre", { orderId: ORDER_ID, order: { type: "harvest", taps: 1 } });
    const reply = await t.post("podium", {});
    expect(reply.status).toBe(200);
    expect(reply.body).toEqual({ status: "done", podium: null, player: null });
    const names = t.names();
    expect(names.filter((name) => name === "monde_a_compter")).toHaveLength(3);
    expect(names.indexOf("prendre_lot_a_figer")).toBeLessThan(names.indexOf("monde_a_compter"));
    expect(names.lastIndexOf("monde_a_compter")).toBeLessThan(names.indexOf("lire_podium"));
    expect(t.logs).toEqual([]);
  });

  it("avant la fermeture, le podium se lit sans pas de la clôture", async () => {
    const t = setup();
    await t.post("etat", { info: INFO });
    expect((await t.post("podium", {})).status).toBe(200);
    expect(t.names()).not.toContain("monde_a_compter");
  });

  it("une panne du pas de la clôture va au journal ; la visite répond quand même", async () => {
    const t = setup();
    await t.post("etat", { info: INFO });
    t.time.now = END + 60_000;
    const failure = { message: "compte" };
    t.db.fail("monde_a_compter", failure);
    expect((await t.post("etat", { info: INFO })).status).toBe(200);
    expect(t.logs).toEqual([failure]);
  });
});

describe("le tournoi des APEX (ADR 0111)", () => {
  const END = START + SEASON_DAYS * DAY_MS;

  it("après la fermeture, le chemin tournoi fait un pas de la clôture, puis lit le monde du joueur", async () => {
    const t = setup();
    await t.post("etat", { info: INFO });
    t.time.now = END + 60_000;
    const reply = await t.post("tournoi", {});
    expect(reply.status).toBe(200);
    expect(reply.body).toEqual({ status: "done", tournament: null });
    const names = t.names();
    expect(names.indexOf("prendre_lot_a_figer")).toBeLessThan(names.indexOf("monde_a_compter"));
    expect(names.indexOf("monde_a_compter")).toBeLessThan(names.indexOf("lire_tournoi"));
    expect(t.db.argsOf("lire_tournoi")).toEqual([
      {
        p_saison: 1,
        p_joueur: "10000000-0000-4000-8000-000000000001",
        p_taille_monde: WORLD_PLACES,
      },
    ]);
    expect(t.logs).toEqual([]);
  });

  it("avant la fermeture, rien n'est demandé à la base pour le tournoi", async () => {
    const t = setup();
    await t.post("etat", { info: INFO });
    const reply = await t.post("tournoi", {});
    expect(reply.body).toEqual({ status: "done", tournament: null });
    expect(t.names()).not.toContain("lire_tournoi");
    expect(t.names()).not.toContain("monde_a_compter");
  });
});
