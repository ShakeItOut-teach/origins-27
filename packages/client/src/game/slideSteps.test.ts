import {
  MICRO,
  applyOrder,
  createPlayer,
  levelDuration,
  organelleOpen,
  plannedLevel,
} from "@o27/core";
import type { PlayerState } from "@o27/core";
import { ORGANELLE_IDS } from "@o27/data";
import { describe, expect, it } from "vitest";
import { buildProgress, canStep, nextStep } from "./slideSteps";

const RICH = { sugar: 1e7 * MICRO, bricks: 1e7 * MICRO, proteins: 1e7 * MICRO } as const;

function player(tier: number, rich = true): PlayerState {
  const base = createPlayer(1, 0, 1000);
  const bare = { sugar: 0, bricks: 0, proteins: 0 };
  return { ...base, tier, resources: rich ? { ...bare, ...RICH } : bare };
}

describe("le chantier vivant (ADR 0134) : la gravure s'encre au rythme du minuteur", () => {
  it("rien en chantier : pas de progression", () => {
    expect(buildProgress(player(1), "mitochondrion")).toBeNull();
  });

  it("à mi-chemin du minuteur, la moitié ; au bout, tout ; jamais hors de 0 à 1", () => {
    const base = player(1);
    const total = levelDuration(base, "mitochondrion", 1);
    const at = (left: number) =>
      buildProgress(
        {
          ...base,
          construction: {
            organelle: "mitochondrion",
            toLevel: 1,
            endsAt: base.now + left,
            durationMs: total,
            helped: false,
          },
        },
        "mitochondrion",
      );
    expect(at(total / 2)).toBeCloseTo(0.5);
    expect(at(0)).toBe(1);
    expect(at(-5000)).toBe(1);
    expect(at(total * 3)).toBe(0);
    // Un autre organite n'est pas en chantier.
    expect(buildProgress(base, "vacuole")).toBeNull();
  });

  it("un bonus de durée pris en plein chantier ne fait pas reculer la gravure", () => {
    const base = player(1);
    const started = applyOrder(base, { type: "build", organelle: "mitochondrion" }, base.now);
    if (!started.ok) throw new Error(started.error);
    const total = levelDuration(base, "mitochondrion", 1);
    const halfway = { ...started.state, now: base.now + total / 2 };
    const quicker = { ...halfway, mutations: [...halfway.mutations, "quickDivision" as const] };
    expect(levelDuration(quicker, "mitochondrion", 1)).toBeLessThan(total);
    expect(buildProgress(halfway, "mitochondrion")).toBeCloseTo(0.5);
    expect(buildProgress(quicker, "mitochondrion")).toBe(buildProgress(halfway, "mitochondrion"));
  });
});

describe("le prochain pas : une seule carte, l'amélioration utile", () => {
  it("propose un organite que le moteur accepterait maintenant, le plus bas d'abord", () => {
    const state = player(4);
    const step = nextStep(state);
    expect(step).not.toBeNull();
    if (step === null) return;
    expect(canStep(state, step.id)).toBe(true);
    for (const id of ORGANELLE_IDS) {
      if (canStep(state, id)) {
        expect(state.organelles[id]).toBeGreaterThanOrEqual(step.toLevel - 1);
      }
    }
  });

  it("dit « Construire » pour un organite pas encore bâti, et le niveau qu'il atteindra", () => {
    const state = player(4);
    const step = nextStep(state);
    expect(step?.build).toBe(state.organelles[step?.id ?? "nucleus"] === 0);
    expect(step?.toLevel).toBe(state.organelles[step?.id ?? "nucleus"] + 1);
  });

  it("rien de possible (rien pour payer) : la carte se tait", () => {
    expect(nextStep(player(4, false))).toBeNull();
  });

  it("au palier 0, la Mitochondrie d'abord ; sans de quoi payer, rien à proposer", () => {
    expect(nextStep(player(0))?.id).toBe("mitochondrion");
    expect(nextStep(player(0, false))).toBeNull();
  });
});

describe("canStep : ce que le moteur accepterait maintenant", () => {
  it("dit oui seulement pour un organite ouvert que le moteur bâtirait ou monterait", () => {
    for (const rich of [true, false]) {
      const state = player(4, rich);
      for (const id of ORGANELLE_IDS) {
        const type = plannedLevel(state, id) === 0 ? "build" : "upgrade";
        const engine =
          organelleOpen(state, id) && applyOrder(state, { type, organelle: id }, state.now).ok;
        expect(canStep(state, id)).toBe(engine);
      }
    }
    expect(ORGANELLE_IDS.some((id) => canStep(player(4), id))).toBe(true);
    expect(ORGANELLE_IDS.filter((id) => canStep(player(0), id))).toEqual([
      "mitochondrion",
      "ribosome",
    ]);
  });

  it("un organite pas encore bâti dont le premier chantier est en cours : « Améliorer » reste possible", () => {
    // Le noyau assez haut pour que le niveau 2 ne soit pas plafonné par lui.
    const base = player(4);
    const state = { ...base, organelles: { ...base.organelles, nucleus: 6 } };
    const id = ORGANELLE_IDS.find(
      (key) => organelleOpen(state, key) && state.organelles[key] === 0,
    );
    expect(id).toBeDefined();
    if (id === undefined) return;
    const started = applyOrder(state, { type: "build", organelle: id }, state.now);
    expect(started.ok).toBe(true);
    if (!started.ok) return;
    expect(started.state.organelles[id]).toBe(0);
    expect(plannedLevel(started.state, id)).toBe(1);
    expect(canStep(started.state, id)).toBe(true);
    expect(applyOrder(started.state, { type: "build", organelle: id }, state.now).ok).toBe(false);
  });
});
