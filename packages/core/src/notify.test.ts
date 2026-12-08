import { BALANCE, NOTIFY } from "@o27/data";
import { describe, expect, it } from "vitest";
import { createPlayer, DAY_MS, notifyKindOpen, notifyMoments, warningMinutes } from "./index";
import type { PlayerState } from "./index";

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const SEASON = 1_800_000_000_000;
const T0 = SEASON + DAY_MS + HOUR;

/** Un joueur à ce palier, sans chantier, sans bouclier, sans attaque prévue ni nuit. */
function at(tier: number, more: Partial<PlayerState> = {}): PlayerState {
  const base = createPlayer(7, SEASON, T0, { worldSeed: 27, slot: 3 });
  return {
    ...base,
    tier,
    now: T0,
    construction: null,
    shieldUntil: 0,
    nextRaidAt: null,
    nightStart: null,
    ...more,
  };
}

const building = { organelle: "vacuole", toLevel: 2, endsAt: T0 + 20 * MINUTE, helped: false };

describe("les instants où prévenir le joueur (QV-20)", () => {
  it("rien avant que la table de déblocage n'ouvre la sorte", () => {
    expect(notifyKindOpen("build", 0)).toBe(false);
    expect(notifyKindOpen("build", 1)).toBe(true);
    expect(notifyKindOpen("attack", 4)).toBe(false);
    expect(notifyKindOpen("shield", 4)).toBe(false);
    expect(notifyKindOpen("attack", 5)).toBe(true);
    expect(notifyKindOpen("shield", 5)).toBe(true);
    // Un palier 4 avec un bouclier et une attaque prévue : seul son chantier compte.
    const early = at(4, {
      construction: { ...building, organelle: "vacuole" },
      shieldUntil: T0 + 5 * HOUR,
      nextRaidAt: T0 + 6 * HOUR,
    });
    expect(notifyMoments(early)).toEqual([{ kind: "build", at: building.endsAt }]);
  });

  it("le chantier fini, le bouclier une heure avant sa fin, l'attaque quand elle s'affiche", () => {
    const state = at(5, {
      construction: { ...building, organelle: "vacuole" },
      shieldUntil: T0 + 5 * HOUR,
      nextRaidAt: T0 + 6 * HOUR,
    });
    expect(notifyMoments(state)).toEqual([
      { kind: "attack", at: T0 + 6 * HOUR - warningMinutes(state) * MINUTE },
      { kind: "shield", at: T0 + 5 * HOUR - NOTIFY.shieldLeadMinutes * MINUTE },
      { kind: "build", at: building.endsAt },
    ]);
  });

  it("seuls les instants à venir comptent : le joueur qui est là voit déjà le reste", () => {
    const state = at(5, {
      // Un bouclier qui tombe dans 30 minutes : l'heure d'avant est déjà passée.
      shieldUntil: T0 + 30 * MINUTE,
      // L'attaque est déjà annoncée à l'écran.
      nextRaidAt: T0 + MINUTE,
      construction: { ...building, organelle: "vacuole", endsAt: T0 },
    });
    expect(notifyMoments(state)).toEqual([]);
  });

  it("rien pour une attaque qui tombera pendant la nuit protégée", () => {
    const length = BALANCE.rivals.night.hours * HOUR;
    // La nuit commence dans une heure (minute du jour) ; l'attaque tombe en plein milieu.
    const start = ((T0 + HOUR) % DAY_MS) / MINUTE;
    const raid = T0 + HOUR + length / 2;
    const state = at(5, { nightStart: start, nextRaidAt: raid });
    expect(notifyMoments(state)).toEqual([]);
    // Sans nuit réglée, la même attaque est annoncée.
    expect(notifyMoments({ ...state, nightStart: null })).toEqual([
      { kind: "attack", at: raid - warningMinutes(state) * MINUTE },
    ]);
  });

  it("ne touche pas à l'état reçu et rend toujours la même chose", () => {
    const state = at(5, { shieldUntil: T0 + 5 * HOUR });
    const copy: unknown = JSON.parse(JSON.stringify(state));
    expect(notifyMoments(state)).toEqual(notifyMoments(state));
    expect(state).toEqual(copy);
  });
});
