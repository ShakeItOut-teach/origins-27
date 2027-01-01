import { BALANCE, ORDER_HOMES } from "@o27/data";
import type { Order, OrderType, OrganelleId } from "@o27/data";
import { describe, expect, it } from "vitest";
import {
  DAY_MS,
  MICRO,
  advance,
  applyOrder,
  createPlayer,
  orderNeeds,
  partyOf,
  researchOffer,
} from "./index";
import type { OrganelleNeed, PlayerState } from "./index";

const HOUR = 3_600_000;
const SEASON = 1_800_000_000_000;
/** Le dixième jour : tous les paliers datés jusqu'aux alliances sont ouverts. */
const NOW = SEASON + 9 * DAY_MS + HOUR;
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
  [{ type: "drill", power: "fury" }, "reticulum"],
];

describe("ce que chaque bâtiment abrite (ADR 0104, décision 3A)", () => {
  it("sans son bâtiment, l'ordre est refusé, et le refus nomme le bâtiment et le niveau qui manquent", () => {
    const bare = player();
    for (const [order, organelle] of GATED) {
      expect(refusal(bare, order), order.type).toEqual(missing(organelle));
      expect(orderNeeds(bare, order.type)).toEqual([{ organelle, level: 1 }]);
    }
  });

  it("le bâtiment au niveau 1 lève le refus : l'ordre va jusqu'à ses propres règles", () => {
    const built = player({ plasmid: 1, reticulum: 1 });
    for (const [order] of GATED) {
      expect(orderNeeds(built, order.type)).toEqual([]);
      expect(refusal(built, order)?.error, order.type).not.toBe("needsOrganelle");
    }
  });

  it("le palier passe d'abord : avant lui, l'ordre est fermé, bâtiment ou non", () => {
    const base = createPlayer(7, SEASON, SEASON, { worldSeed: 27, slot: 4 });
    for (const plasmid of [0, 1]) {
      const early = { ...base, organelles: { ...base.organelles, plasmid } };
      expect(refusal(early, { type: "research", evolution: "venom" })).toEqual({ error: "locked" });
    }
  });

  it("un bâtiment en chantier ne suffit pas : il faut qu'il soit bâti", () => {
    const building = player(
      {},
      {
        construction: {
          organelle: "plasmid",
          toLevel: 1,
          endsAt: NOW + HOUR,
          durationMs: HOUR,
          helped: true,
        },
      },
    );
    expect(refusal(building, { type: "buyMutation" })).toEqual(missing("plasmid"));
  });

  it("la première ligne des gènes ne demande rien", () => {
    const first = player({}, { mutations: [] });
    const genes: Order = { type: "chooseGenes", genes: ["swiftCilia", "thickWall"] };
    expect(applyOrder(first, genes, NOW).ok).toBe(true);
    const types: readonly OrderType[] = ["chooseGenes", "donate"];
    for (const type of types) expect(ORDER_HOMES[type]).toBeUndefined();
  });

  it("changer de bannière ne demande aucun bâtiment (ADR 0201)", () => {
    const bare = player();
    expect(orderNeeds(bare, "joinAlliance")).toEqual([]);
    const banner = bare.alliance?.banner === "krk" ? "aby" : "krk";
    expect(applyOrder(bare, { type: "joinAlliance", banner }, NOW).ok).toBe(true);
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
