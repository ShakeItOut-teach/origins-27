import { BALANCE, ORDER_HOMES } from "@o27/data";
import type { Order, OrderType, OrganelleId } from "@o27/data";
import { describe, expect, it } from "vitest";
import {
  DAY_MS,
  MICRO,
  advance,
  allianceHelpPercent,
  applyOrder,
  createPlayer,
  donationsPerDay,
  modifierPercent,
  nextMutationPrice,
  orderNeeds,
  partyOf,
  researchOffer,
  symbiosomePercent,
} from "./index";
import type { Companion, OrganelleNeed, PlayerState } from "./index";

const HOUR = 3_600_000;
const SEASON = 1_800_000_000_000;
/** Le dixième jour : tous les paliers datés jusqu'aux alliances sont ouverts. */
const NOW = SEASON + 9 * DAY_MS + HOUR;
const YOUNG: Companion = {
  species: 0,
  genes: { metabolism: 0, predation: 0, mobility: 0, resilience: 0 },
};

/** Un joueur riche du palier demandé, avec les bâtiments demandés, que personne n'attaque. */
function player(
  organelles: Partial<Record<OrganelleId, number>> = {},
  patch: Partial<PlayerState> = {},
  tier = 9,
): PlayerState {
  const base = createPlayer(7, SEASON, NOW, { worldSeed: 27, slot: 4 });
  return advance(
    {
      ...base,
      tier,
      counters: {
        ...base.counters,
        harvests: 10,
        organellesBuilt: 4,
        mutationsChosen: 1,
        mapHarvests: 5,
        huntsWon: 1,
      },
      mutations: ["thrift"],
      organelles: { ...base.organelles, mitochondrion: 5, vacuole: 6, nucleus: 6, ...organelles },
      resources: {
        sugar: 100_000 * MICRO,
        bricks: 100_000 * MICRO,
        proteins: 10_000 * MICRO,
      },
      troops: partyOf({ hunter: 20 }),
      shieldUntil: NOW + 20 * DAY_MS,
      nextRaidAt: NOW + 25 * DAY_MS,
      ...patch,
    },
    NOW,
  ).state;
}

function refusal(state: PlayerState, order: Order): { error: string; missing?: unknown } | null {
  const result = applyOrder(state, order, state.now);
  if (result.ok) return null;
  return result.missing === undefined
    ? { error: result.error }
    : { error: result.error, missing: result.missing };
}

const missing = (
  organelle: OrganelleId,
  level = 1,
): { error: string; missing: OrganelleNeed[] } => ({
  error: "needsOrganelle",
  missing: [{ organelle, level }],
});

/** Un ordre de chaque mécanique abritée par un bâtiment. */
const GATED: readonly (readonly [Order, OrganelleId])[] = [
  [{ type: "buyMutation" }, "plasmid"],
  [{ type: "research", evolution: "venom" }, "plasmid"],
  [{ type: "tamePredator", predator: "p:0:0:0", party: partyOf({ hunter: 1 }) }, "symbiosome"],
  [{ type: "shareGene", family: "predation" }, "symbiosome"],
  [{ type: "joinAlliance", banner: "krk" }, "junctions"],
  [{ type: "drill", power: "fury" }, "reticulum"],
];

describe("ce que chaque bâtiment abrite (ADR 0104, décision 3A)", () => {
  it("sans son bâtiment, l'ordre est refusé, et le refus nomme le bâtiment et le niveau qui manquent", () => {
    const bare = player({}, { companion: YOUNG });
    for (const [order, organelle] of GATED) {
      expect(refusal(bare, order), order.type).toEqual(missing(organelle));
      expect(orderNeeds(bare, order.type)).toEqual([{ organelle, level: 1 }]);
    }
  });

  it("le bâtiment au niveau 1 lève le refus : l'ordre va jusqu'à ses propres règles", () => {
    const built = player(
      { plasmid: 1, symbiosome: 1, junctions: 1, reticulum: 1 },
      { companion: YOUNG },
    );
    for (const [order] of GATED) {
      expect(orderNeeds(built, order.type)).toEqual([]);
      expect(refusal(built, order)?.error, order.type).not.toBe("needsOrganelle");
    }
  });

  it("le palier passe d'abord : avant lui, l'ordre est fermé, bâtiment ou non", () => {
    const counters = { ...player().counters, mapHarvests: 0 };
    const early = player({ plasmid: 1 }, { counters }, 3);
    expect(early.tier).toBe(3);
    expect(refusal(early, { type: "buyMutation" })).toEqual({ error: "locked" });
  });

  it("un bâtiment en chantier ne suffit pas : il faut qu'il soit bâti", () => {
    const building = player(
      {},
      { construction: { organelle: "plasmid", toLevel: 1, endsAt: NOW + HOUR, helped: true } },
    );
    expect(refusal(building, { type: "buyMutation" })).toEqual(missing("plasmid"));
  });

  it("la mutation offerte ne demande rien ; relâcher son compagnon non plus", () => {
    const offered = player({}, { mutationOffer: ["swiftCilia", "voracity"] });
    expect(applyOrder(offered, { type: "chooseMutation", mutation: "voracity" }, NOW).ok).toBe(
      true,
    );
    const withPet = player({}, { companion: YOUNG });
    expect(applyOrder(withPet, { type: "releaseCompanion" }, NOW).ok).toBe(true);
    const types: readonly OrderType[] = ["chooseMutation", "releaseCompanion", "donate"];
    for (const type of types) expect(ORDER_HOMES[type]).toBeUndefined();
  });
});

describe("le Plasmide : le carnet des gènes", () => {
  it("une évolution ne va pas plus haut que le Plasmide, et le refus dit le niveau qu'il faut", () => {
    const one = player({ plasmid: 1 }, { evolutions: { ...player().evolutions, shell: 1 } });
    expect(researchOffer(one, "shell").blocked).toBe("needsOrganelle");
    expect(researchOffer(one, "shell").missing).toEqual([{ organelle: "plasmid", level: 2 }]);
    expect(refusal(one, { type: "research", evolution: "shell" })).toEqual(missing("plasmid", 2));
    const two = player({ plasmid: 2 }, { evolutions: { ...player().evolutions, shell: 1 } });
    expect(researchOffer(two, "shell").blocked).toBeNull();
    expect(researchOffer(two, "shell").missing).toEqual([]);
    expect(applyOrder(two, { type: "research", evolution: "shell" }, NOW).ok).toBe(true);
  });

  it("le Noyau n'exprime plus les évolutions : le monter ne change ni l'accès ni la durée", () => {
    const low = player({ plasmid: 1, nucleus: 2 });
    const high = player({ plasmid: 1, nucleus: 9 });
    expect(researchOffer(low, "venom").durationMs).toBe(researchOffer(high, "venom").durationMs);
    expect(researchOffer(player({ nucleus: 9 }), "venom").missing).toEqual([
      { organelle: "plasmid", level: 1 },
    ]);
  });

  it("chaque niveau au-delà du premier fait baisser le prix d'une mutation", () => {
    const effect = BALANCE.organelles.plasmid.effect;
    if (effect.kind !== "genome") throw new Error("Plasmide : effet attendu « genome »");
    const base = (BALANCE.mutationPrices[0] ?? 0) * MICRO;
    expect(nextMutationPrice(player({ plasmid: 1 }))).toBe(base);
    const five = Math.floor((base * (100 + 4 * effect.mutationCostPercentPerLevel)) / 100);
    expect(nextMutationPrice(player({ plasmid: 5 }))).toBe(five);
    expect(five).toBeLessThan(base);
    // Le plancher commun des réductions tient : jamais moins du quart du prix.
    const floor = Math.floor((base * (100 + BALANCE.modifierFloorPercent)) / 100);
    expect(nextMutationPrice(player({ plasmid: 500 }))).toBe(floor);
    // Acheter coûte bien ce prix-là.
    const rich = player({ plasmid: 5 });
    const bought = applyOrder(rich, { type: "buyMutation" }, NOW);
    if (!bought.ok) throw new Error(bought.error);
    expect(rich.resources.proteins - bought.state.resources.proteins).toBe(five);
  });
});

describe("le Réticulum : le laboratoire", () => {
  it("chaque niveau au-delà du premier accélère les recherches (le pourcentage du Noyau d'avant)", () => {
    const effect = BALANCE.organelles.reticulum.effect;
    if (effect.kind !== "research") throw new Error("Réticulum : effet attendu « research »");
    const slow = researchOffer(player({ plasmid: 1 }), "venom").durationMs;
    expect(researchOffer(player({ plasmid: 1, reticulum: 1 }), "venom").durationMs).toBe(slow);
    const three = researchOffer(player({ plasmid: 1, reticulum: 3 }), "venom").durationMs;
    expect(three).toBe(Math.floor((slow * 100) / (100 + 2 * effect.percentPerLevel)));
  });
});

describe("le Symbiosome : l'hôtel du héros", () => {
  it("chaque niveau au-delà du premier donne de l'attaque, tant qu'un compagnon mène les cellules", () => {
    const effect = BALANCE.organelles.symbiosome.effect;
    if (effect.kind !== "companion") throw new Error("Symbiosome : effet attendu « companion »");
    const led = player({ symbiosome: 4 }, { companion: YOUNG });
    expect(symbiosomePercent(led, "attack")).toBe(3 * effect.attackPercentPerLevel);
    expect(symbiosomePercent(led, "defense")).toBe(0);
    const first = player({ symbiosome: 1 }, { companion: YOUNG });
    expect(modifierPercent(led, "attack") - modifierPercent(first, "attack")).toBe(
      3 * effect.attackPercentPerLevel,
    );
    // Sans compagnon, personne ne mène les cellules : rien.
    expect(symbiosomePercent(player({ symbiosome: 4 }), "attack")).toBe(0);
  });
});

describe("les Jonctions : l'ambassade", () => {
  it("chaque niveau au-delà du premier ajoute un don par jour", () => {
    const effect = BALANCE.organelles.junctions.effect;
    if (effect.kind !== "embassy") throw new Error("Jonctions : effet attendu « embassy »");
    const perDay = BALANCE.alliance.donation.perDay;
    expect(donationsPerDay(player({ junctions: 1 }))).toBe(perDay);
    expect(donationsPerDay(player({ junctions: 4 }))).toBe(perDay + 3 * effect.donationsPerLevel);
    // Le dernier don permis passe, le suivant non.
    const four = player({ junctions: 4 });
    const alliance = four.alliance;
    if (alliance === null) throw new Error("le joueur du palier 9 a une bannière");
    const almost = { ...four, alliance: { ...alliance, donations: perDay + 2 } };
    const last = applyOrder(almost, { type: "donate", tech: "network" }, NOW);
    if (!last.ok) throw new Error(last.error);
    expect(refusal(last.state, { type: "donate", tech: "network" })).toEqual({
      error: "donationsDone",
    });
  });

  it("chaque niveau au-delà du premier renforce l'aide des alliés sur un chantier", () => {
    const effect = BALANCE.organelles.junctions.effect;
    if (effect.kind !== "embassy") throw new Error("Jonctions : effet attendu « embassy »");
    const base = BALANCE.alliance.help.buildPercent;
    expect(allianceHelpPercent(player({ junctions: 0 }))).toBe(base);
    expect(allianceHelpPercent(player({ junctions: 6 }))).toBe(
      base + 5 * effect.helpPercentPerLevel,
    );
    const started = applyOrder(
      player({ junctions: 6 }),
      { type: "upgrade", organelle: "mitochondrion" },
      NOW,
    );
    if (!started.ok) throw new Error(started.error);
    const helped = started.events.find((event) => event.type === "buildHelped");
    const left = (started.state.construction?.endsAt ?? 0) - NOW;
    if (helped?.type !== "buildHelped") throw new Error("l'aide part toute seule");
    // Ce qui a été retiré, rapporté à la durée d'avant l'aide.
    expect(Math.round((helped.savedMs * 100) / (left + helped.savedMs))).toBe(
      base + 5 * effect.helpPercentPerLevel,
    );
  });
});
