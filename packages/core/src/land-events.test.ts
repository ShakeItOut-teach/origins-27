/**
 * Sur la terre ferme, les ressources sont très abondantes (ADR 0115, décision 5) : un APEX reste
 * sur la même carte, et les événements qui le touchent lui rapportent deux fois plus. Les gênes
 * (frappes du grand prédateur, zone anoxique) restent ce qu'elles sont.
 */
import { BALANCE } from "@o27/data";
import type { Order, ZoneEventKind } from "@o27/data";
import { describe, expect, it } from "vitest";
import {
  DAY_MS,
  MICRO,
  advance,
  applyOrder,
  cellIn,
  createPlayer,
  depositLeft,
  eventCovers,
  eventDeposits,
  drawnFromLoot,
  gatherDrawn,
  gatherOffer,
  landEventGather,
  leviathanOffer,
  modifierPercent,
  oceanEvents,
  onLand,
  partyOf,
  playerAnoxia,
  playerDeposits,
  productionRate,
} from "./index";
import type { PlayerState, ZoneEvent } from "./index";
import { cellTroubles } from "./events";
import { firstSortie } from "./sorties";

const HOUR = 3_600_000;
const SEASON = 1_800_000_000_000;
const DATA = BALANCE.events;
const LAND = DATA.land.gainPercent;
const OPEN = SEASON + 8 * DAY_MS;
/** Une lignée sortie des eaux à la 3e place. */
const LANDED = { endsAt: SEASON, place: 3 };

/** Un joueur du palier de l'APEX, sous la mer ou sur la terre ferme, que personne n'attaque. */
function player(now: number, land: boolean, patch: Partial<PlayerState> = {}): PlayerState {
  const base = createPlayer(7, SEASON, now, { worldSeed: 27, slot: patch.slot ?? 4 });
  return advance(
    {
      ...base,
      tier: BALANCE.apex.tier,
      mutations: ["thrift"],
      organelles: { ...base.organelles, mitochondrion: 5, ribosome: 3, vacuole: 5, nursery: 1 },
      resources: { sugar: 500 * MICRO, bricks: 500 * MICRO, proteins: 100 * MICRO },
      troops: partyOf({ hunter: 20 }),
      shieldUntil: 0,
      nextRaidAt: now + 30 * DAY_MS,
      ...patch,
      apex: land ? LANDED : null,
    },
    now,
  ).state;
}

function ok(state: PlayerState, order: Order, now: number): PlayerState {
  const result = applyOrder(state, order, now);
  if (!result.ok) throw new Error(`ordre refusé : ${result.error}`);
  return result.state;
}

/** Tous les événements d'une sorte vus pendant la saison, toutes les six heures. */
function seen(kind: ZoneEventKind): ZoneEvent[] {
  const found = new Map<string, ZoneEvent>();
  for (let at = OPEN; at < SEASON + 27 * DAY_MS; at += 6 * HOUR) {
    for (const event of oceanEvents(27, at)) if (event.kind === kind) found.set(event.id, event);
  }
  return [...found.values()];
}

describe("la terre ferme : qui y est", () => {
  it("un APEX est une lignée qui a pris pied : pas avant, ni pendant la sortie des eaux", () => {
    const state = player(OPEN + HOUR, false);
    expect(onLand(state)).toBe(false);
    expect(onLand({ ...state, apex: { endsAt: state.now + HOUR, place: 0 } })).toBe(false);
    expect(onLand({ ...state, apex: LANDED })).toBe(true);
    expect(LAND).toBe(200);
  });
});

describe("sur la terre ferme, les événements rapportent deux fois plus", () => {
  it("éruption : chaque récolte rapporte le double, sans vider le gisement plus vite", () => {
    const eruption = seen("eruption").find((event) => event.zone === 0);
    if (eruption === undefined) throw new Error("éruption attendue dans les abysses");
    const at = eruption.startsAt + HOUR;
    const rich = eventDeposits(eruption).find((deposit) => deposit.zone === 0);
    if (rich === undefined) throw new Error("gisement attendu");
    const sea = player(at, false);
    const land = player(at, true);
    const below = gatherOffer(sea, rich, at);
    const above = gatherOffer(land, rich, at);
    expect(below.loot).toBe(rich.load);
    expect(below.drawn).toBe(below.loot);
    expect(above.drawn).toBe(below.drawn);
    expect(above.loot).toBe(Math.floor((below.loot * LAND) / 100));
    // L'ordre passe : le gisement ne perd que ce qu'il aurait perdu sous la mer.
    const sent = ok(land, { type: "gather", deposit: rich.id }, at);
    expect(firstSortie(sent, "expedition")?.loot).toBe(above.loot);
    expect(sent.taken[rich.id]).toBe(above.drawn);
    const seaSent = ok(sea, { type: "gather", deposit: rich.id }, at);
    expect(depositLeft(rich, sent.taken, at)).toBe(depositLeft(rich, seaSent.taken, at));
    // Ce que le serveur note pour les autres humains : ce que la récolte a retiré, pas le double.
    const landTrip = firstSortie(sent, "expedition");
    const seaTrip = firstSortie(seaSent, "expedition");
    if (landTrip === null || seaTrip === null) throw new Error("récolte attendue");
    expect(gatherDrawn(sent, landTrip)).toBe(above.drawn);
    expect(gatherDrawn(seaSent, seaTrip)).toBe(below.drawn);
    // Ce que la mesure de la terre ferme compte (règle C-17) : la récolte d'un APEX seulement.
    expect(landEventGather(land, rich.id, at)).toEqual({ kind: "eruption", born: true });
    expect(landEventGather(sea, rich.id, at)).toBeNull();
    expect(landEventGather(land, rich.id, eruption.endsAt)).toBeNull();
    // Au retour, tout le double entre dans la réserve (ou déborde, comme toute récolte).
    const back = advance(sent, landTrip.returnsAt);
    const returned = back.events.find((event) => event.type === "expeditionReturned");
    if (returned?.type !== "expeditionReturned") throw new Error("retour attendu");
    expect(returned.gained + returned.lost).toBe(above.loot);
  });

  it("une récolte partie sous la mer et rappelée une fois APEX rend tout ce qu'elle avait pris", () => {
    const eruption = seen("eruption").find((event) => event.zone === 0);
    if (eruption === undefined) throw new Error("éruption attendue dans les abysses");
    const at = eruption.startsAt + HOUR;
    const rich = eventDeposits(eruption).find((deposit) => deposit.zone === 0);
    if (rich === undefined) throw new Error("gisement attendu");
    const leaving = { ...player(at, false), apex: { endsAt: at + 1000, place: 0 } };
    const { drawn } = gatherOffer(leaving, rich, at);
    const sent = ok(leaving, { type: "gather", deposit: rich.id }, at);
    expect(sent.taken[rich.id]).toBe(drawn);
    const recalled = applyOrder(sent, { type: "cancelExpedition" }, at + 2000);
    if (!recalled.ok) throw new Error(recalled.error);
    expect(onLand(recalled.state)).toBe(true);
    expect(recalled.state.taken).toEqual(leaving.taken);
    expect(recalled.events).toContainEqual(
      expect.objectContaining({ type: "expeditionCancelled", drawn }),
    );
  });

  it("efflorescence : son supplément double sur un gisement ordinaire, ses gisements rapportent le double", () => {
    let checked = 0;
    for (const bloom of seen("bloom")) {
      const at = bloom.startsAt + HOUR;
      const sea = player(at, false, { zone: bloom.zone });
      const land = player(at, true, { zone: bloom.zone });
      const ordinary = playerDeposits(sea, at).find(
        (deposit) => !deposit.id.startsWith("v:") && eventCovers(bloom, deposit),
      );
      const own = eventDeposits(bloom)[0];
      if (ordinary === undefined || own === undefined) continue;
      const gather = modifierPercent(land, "gather");
      const above = gatherOffer(land, ordinary, at);
      expect(gatherOffer(sea, ordinary, at).bloomPercent).toBe(DATA.bloom.gatherPercent);
      expect(above.bloomPercent).toBe((DATA.bloom.gatherPercent * LAND) / 100);
      expect(above.loot).toBe(
        Math.min(
          Math.floor((ordinary.load * (100 + gather + above.bloomPercent)) / 100),
          depositLeft(ordinary, {}, at),
        ),
      );
      expect(above.drawn).toBe(above.loot);
      const below = gatherOffer(sea, own, at);
      expect(gatherOffer(land, own, at)).toMatchObject({
        drawn: below.drawn,
        loot: Math.floor((below.loot * LAND) / 100),
        bloomPercent: DATA.bloom.gatherPercent,
      });
      // La mesure distingue les gisements de l'efflorescence et ceux qu'elle couvre.
      expect(landEventGather(land, own.id, at)).toEqual({ kind: "bloom", born: true });
      expect(landEventGather(land, ordinary.id, at)).toEqual({ kind: "bloom", born: false });
      expect(landEventGather(sea, ordinary.id, at)).toBeNull();
      checked += 1;
      break;
    }
    expect(checked).toBe(1);
  });

  it("grand prédateur : le vaincre rapporte deux fois plus de protéines ; énergie et boost restent", () => {
    const beast = seen("leviathan").find((event) => event.zone === 0);
    if (beast === undefined) throw new Error("Léviathan attendu dans les abysses");
    const at = beast.startsAt + 60_000;
    const troops = partyOf({ toxic: 400 });
    const sea = player(at, false, { troops });
    const land = player(at, true, { troops });
    const below = leviathanOffer(sea, beast, at);
    const above = leviathanOffer(land, beast, at);
    expect(above).toEqual({ ...below, proteins: Math.floor((below.proteins * LAND) / 100) });
    const order: Order = { type: "huntLeviathan", event: beast.id, party: troops };
    const sent = ok(land, order, at);
    const fought = ok(sent, { type: "strikeHunt" }, firstSortie(sent, "hunt")?.arrivesAt ?? 0);
    expect(firstSortie(fought, "hunt")?.outcome?.won).toBe(true);
    const home = advance(fought, firstSortie(fought, "hunt")?.returnsAt ?? 0).state;
    expect(home.chests.find((chest) => chest.kind === "leviathan")).toMatchObject({
      proteins: above.proteins,
      energy: DATA.leviathan.energyGain,
      boosts: DATA.leviathan.boosts,
    });
  });
});

describe("ce qu'une récolte retire, relu depuis son butin", () => {
  it("est exact pour tout pourcentage que le schéma permet, et pour tout butin", () => {
    // Le butin vaut plancher(retiré × pourcentage / 100) : retrouver le retiré ne perd rien.
    for (let percent = 101; percent <= 400; percent++) {
      for (const drawn of [0, 1, 2, 3, 7, 99, 100, 101, 12_345, 60 * MICRO, 987_654_321]) {
        expect(drawnFromLoot(Math.floor((drawn * percent) / 100), percent)).toBe(drawn);
      }
    }
    expect(drawnFromLoot(500, 100)).toBe(500);
  });
});

describe("sur la terre ferme, les gênes restent ce qu'elles sont", () => {
  /** Une place des abysses que ce trouble touchera après le jour 9. */
  function troubled(kind: "anoxia" | "leviathan"): { slot: number; event: ZoneEvent } {
    for (let slot = 0; slot < BALANCE.world.organisms; slot++) {
      const troubles = cellTroubles(27, cellIn(27, slot, 0), SEASON);
      const event = troubles.find((entry) => entry.kind === kind && entry.startsAt > OPEN + DAY_MS);
      if (event !== undefined) return { slot, event };
    }
    throw new Error(`aucune cellule touchée par : ${kind}`);
  }

  it("la zone anoxique ralentit l'APEX comme les autres", () => {
    const { slot, event } = troubled("anoxia");
    const at = event.startsAt + HOUR;
    const sea = player(at, false, { slot });
    const land = player(at, true, { slot });
    expect(playerAnoxia(land)).toEqual(event);
    expect(productionRate(land, "sugar")).toBe(productionRate(sea, "sugar"));
  });

  it("les frappes du grand prédateur emportent autant sur la terre ferme que sous la mer", () => {
    const { slot, event } = troubled("leviathan");
    const first = event.startsAt + DATA.leviathan.strikeHours * HOUR;
    const sea = advance(player(first - 1000, false, { slot }), first);
    const land = advance(player(first - 1000, true, { slot }), first);
    const struck = (events: typeof sea.events) =>
      events.find((entry) => entry.type === "leviathanStruck");
    expect(struck(sea.events)).toBeDefined();
    expect(struck(land.events)).toEqual(struck(sea.events));
    expect(land.state.resources).toEqual(sea.state.resources);
    expect(land.state.troops).toEqual(sea.state.troops);
  });
});
