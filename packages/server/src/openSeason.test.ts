import { DAY_MS } from "@o27/core";
import {
  GESTURE_KEEP_DAYS,
  GESTURE_MAX,
  SEASON_CLOSING,
  SEASON_DAYS,
  SEASON_OPENING,
} from "@o27/data";
import { describe, expect, it } from "vitest";
import { isRecord } from "./db";
import { COUNT_RULES } from "./friendCount";
import SETTINGS from "../../../supabase/operations/ouvrir-saison-reglages.json";
import { INFO, NOW, ORDER_ID, START, setup } from "./router-setup";

const HARVEST = { orderId: ORDER_ID, order: { type: "harvest", taps: 1 } };
const PLAYER = "10000000-0000-4000-8000-000000000001";

function stateOf(body: unknown): Readonly<Record<string, unknown>> {
  if (!isRecord(body) || !isRecord(body.state)) throw new Error("réponse sans partie");
  return body.state;
}

async function afterOpening() {
  const t = setup();
  await t.post("etat", { info: INFO });
  await t.post("ordre", HARVEST);
  const opened = START + SEASON_DAYS * DAY_MS + 3_600_000;
  t.states.clear();
  t.seasons.push({ id: 2, debut: new Date(opened).toISOString(), graine: 22 });
  t.time.now = opened + 60_000;
  return { ...t, opened };
}

describe("une saison neuve ouverte en gardant les comptes", () => {
  it("les chiffres donnés à la base sont ceux des données du jeu", () => {
    expect(SETTINGS).toEqual({
      jours: SEASON_DAYS,
      palier: COUNT_RULES.p_palier,
      payes: COUNT_RULES.p_payes,
      coffres: COUNT_RULES.p_coffres,
      dixieme: COUNT_RULES.p_dixieme,
      bonus: COUNT_RULES.p_bonus,
      plafond_gestes: GESTURE_MAX,
      garder_gestes: GESTURE_KEEP_DAYS,
      graines: SEASON_OPENING.worldSeeds,
    });
  });

  it("l'ancien joueur qui revient reçoit une partie neuve, de la saison neuve", async () => {
    const t = await afterOpening();
    const visit = await t.post("etat", { info: INFO });
    expect(visit.status).toBe(200);
    expect(stateOf(visit.body)).toMatchObject({
      seasonStart: t.opened,
      worldSeed: 22,
      counters: { harvests: 0 },
    });
    expect(t.db.argsOf("enregistrer").at(-1)).toMatchObject({
      p_joueur: PLAYER,
      p_saison: 2,
      p_version_attendue: 0,
    });
  });

  it("un ordre d'avant l'ouverture, renvoyé après, est reconnu et ne change rien", async () => {
    const t = await afterOpening();
    await t.post("etat", { info: INFO });
    const born = t.states.get(PLAYER);
    const again = await t.post("ordre", HARVEST);
    expect(again.status).toBe(200);
    expect(again.body).toMatchObject({ replayed: true });
    expect(stateOf(again.body)).toMatchObject({ counters: { harvests: 0 } });
    expect(t.states.get(PLAYER)).toEqual(born);
  });

  it("une partie que la base refuse d'écrire dans une saison remplacée se redemande", async () => {
    const t = setup();
    t.db.answer("enregistrer", () => false);
    expect((await t.post("etat", { info: INFO })).status).toBe(409);
    expect(t.states.size).toBe(0);
  });
});

describe("la purge des copies de trente jours", () => {
  it("après une visite, par lots, une fois par période", async () => {
    const t = setup();
    t.db.fail("purger_visiteurs", { message: "visiteurs" });
    await t.post("etat", { info: INFO });
    await t.settle();
    t.time.now += SEASON_CLOSING.purgeEveryMinutes * 60_000 - 1;
    await t.post("etat", { info: INFO });
    await t.settle();
    expect(t.db.argsOf("purger_archives")).toEqual([
      {
        p_avant: new Date(NOW - 30 * DAY_MS).toISOString(),
        p_limite: SEASON_OPENING.purgeBatch,
      },
    ]);
  });

  it("en panne : la visite répond, le journal le dit, le reste suit", async () => {
    const t = setup();
    t.db.fail("purger_archives", { message: "archives" });
    expect((await t.post("etat", { info: INFO })).status).toBe(200);
    await t.settle();
    expect(t.logs).toEqual([{ message: "archives" }]);
    expect(t.names()).toContain("compter_rythmes");
  });
});
