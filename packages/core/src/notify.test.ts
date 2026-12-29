import { BALANCE, NOTIFY } from "@o27/data";
import { describe, expect, it } from "vitest";
import {
  advance,
  createPlayer,
  DAY_MS,
  humanCard,
  incomingRaid,
  notifyKindOpen,
  notifyMoments,
  oceanRivals,
  warningMinutes,
  withCrowd,
} from "./index";
import type { PlayerState } from "./index";

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const WARNING = BALANCE.rivals.incoming.warningMinutes * MINUTE;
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

const building = {
  organelle: "vacuole",
  toLevel: 2,
  endsAt: T0 + 20 * MINUTE,
  durationMs: 20 * MINUTE,
  helped: false,
};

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
    const moments = notifyMoments(state);
    expect(moments[0]).toEqual({
      kind: "attack",
      at: T0 + 6 * HOUR - warningMinutes(state) * MINUTE,
    });
    expect(moments.slice(-2)).toEqual([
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
    // Restent les attaques suivantes, plus tard : jamais celle qui est déjà à l'écran.
    const moments = notifyMoments(state);
    expect(moments.every((moment) => moment.kind === "attack" && moment.at > T0 + MINUTE)).toBe(
      true,
    );
  });

  it("rien pour une attaque qui tombera pendant la nuit protégée", () => {
    const length = BALANCE.rivals.night.hours * HOUR;
    // La nuit commence dans une heure (minute du jour) ; l'attaque tombe en plein milieu.
    const start = ((T0 + HOUR) % DAY_MS) / MINUTE;
    const raid = T0 + HOUR + length / 2;
    const state = at(5, { nightStart: start, nextRaidAt: raid });
    const seen = raid - warningMinutes(state) * MINUTE;
    // La suivante, remise après la nuit, est annoncée ; celle de la nuit, non.
    const moments = notifyMoments(state);
    expect(moments.length).toBeGreaterThan(0);
    expect(moments.every((moment) => moment.at >= T0 + HOUR + length)).toBe(true);
    // Sans nuit réglée, la même attaque est annoncée.
    expect(notifyMoments({ ...state, nightStart: null })[0]).toEqual({ kind: "attack", at: seen });
  });

  it("le joueur absent est prévenu de chaque attaque, pas seulement de la prochaine", () => {
    const state = at(5, { nextRaidAt: T0 + 2 * HOUR });
    const attacks = notifyMoments(state).filter((moment) => moment.kind === "attack");
    expect(attacks).toHaveLength(NOTIFY.attacksAhead);
    // Chacune est l'instant où l'écran l'aurait montrée, la partie avancée sans le joueur.
    let current = state;
    for (const attack of attacks) {
      const raid = current.nextRaidAt ?? 0;
      expect(attack.at).toBe(raid - warningMinutes(current) * MINUTE);
      current = advance(current, raid).state;
    }
    // De la plus proche à la plus lointaine, chacune après la précédente.
    const times = attacks.map((attack) => attack.at);
    expect(times).toEqual([...times].sort((a, b) => a - b));
    expect(new Set(times).size).toBe(times.length);
  });

  it("chaque alerte part au lancement de l'attaque, quand le groupe du rival quitte sa case", () => {
    const state = at(5, { nextRaidAt: T0 + 2 * HOUR });
    const attacks = notifyMoments(state).filter((moment) => moment.kind === "attack");
    expect(attacks).toHaveLength(NOTIFY.attacksAhead);
    let current = state;
    for (const attack of attacks) {
      const raid = current.nextRaidAt ?? 0;
      // Juste avant l'alerte, l'attaque n'est pas encore lancée ; à l'alerte, elle l'est.
      expect(incomingRaid(advance(current, attack.at - MINUTE).state)).toBeNull();
      const launched = incomingRaid(advance(current, attack.at).state);
      expect(launched?.departsAt).toBe(attack.at);
      expect(launched?.arrivesAt).toBe(raid);
      current = advance(current, raid).state;
    }
  });

  it("personne autour pour attaquer : pas d'annonce, aucune fausse alerte", () => {
    const now = SEASON + 9 * DAY_MS;
    const born = createPlayer(7, SEASON, now, { worldSeed: 27, slot: 4 });
    const ocean = advance(
      {
        ...born,
        tier: BALANCE.ocean.tier,
        shieldUntil: 0,
        nightStart: null,
        nextRaidAt: now + HOUR,
      },
      now,
    ).state;
    // Avec des rivaux autour, l'attaque est annoncée.
    expect(notifyMoments(ocean).some((moment) => moment.kind === "attack")).toBe(true);
    // Chaque voisin est un vrai joueur : aucun rival simulé ne peut venir.
    const cards = oceanRivals(ocean).map((rival) => ({
      ...humanCard(
        createPlayer(9, SEASON, now, { worldSeed: 27, slot: Number(rival.id.slice(2)) }),
      ),
      banner: null,
    }));
    const alone = withCrowd(ocean, { cards });
    expect(oceanRivals(alone).every((rival) => rival.human)).toBe(true);
    const attacks = notifyMoments(alone).filter((moment) => moment.kind === "attack");
    // L'attaque prévue dans une heure ne vient pas : elle n'est pas annoncée.
    expect(advance(alone, now + HOUR - WARNING).state.incoming).toBeNull();
    expect(attacks.every((attack) => attack.at > now + HOUR)).toBe(true);
    // Celles qui sont annoncées plus tard s'affichent vraiment à cette heure-là.
    for (const attack of attacks) {
      expect(incomingRaid(advance(alone, attack.at).state)).not.toBeNull();
    }
  });

  it("aucune attaque annoncée après la fin de la saison", () => {
    const last = SEASON + 27 * DAY_MS;
    const state = at(5, { now: last - 3 * HOUR, nextRaidAt: last - 2 * HOUR });
    const attacks = notifyMoments(state).filter((moment) => moment.kind === "attack");
    expect(attacks.every((attack) => attack.at < last)).toBe(true);
    expect(attacks.length).toBeLessThanOrEqual(1);
  });

  it("la crise de saison prévient à l'instant où elle commence, une fois débloquée", () => {
    const crisisAt = SEASON + (BALANCE.crisis.day - 1) * DAY_MS;
    // La sorte s'ouvre avec la crise elle-même, au palier où la table de déblocage la montre.
    expect(notifyKindOpen("crisis", BALANCE.crisis.tier - 1)).toBe(false);
    expect(notifyKindOpen("crisis", BALANCE.crisis.tier)).toBe(true);
    expect(notifyMoments(at(BALANCE.crisis.tier))).toEqual([{ kind: "crisis", at: crisisAt }]);
    // Avant le palier, rien, même la veille de la crise.
    const before = at(BALANCE.crisis.tier - 1, { now: crisisAt - HOUR });
    expect(notifyMoments(before).some((moment) => moment.kind === "crisis")).toBe(false);
    // Annoncée mais pas commencée : prévue. Commencée : le joueur qui est là la voit déjà.
    const warned = at(BALANCE.crisis.tier, { now: crisisAt - HOUR });
    expect(notifyMoments(warned)).toContainEqual({ kind: "crisis", at: crisisAt });
    for (const now of [crisisAt, crisisAt + HOUR]) {
      const late = at(BALANCE.crisis.tier, { now });
      expect(notifyMoments(late).some((moment) => moment.kind === "crisis")).toBe(false);
    }
  });

  it("ne touche pas à l'état reçu et rend toujours la même chose", () => {
    const state = at(5, { shieldUntil: T0 + 5 * HOUR });
    const copy: unknown = JSON.parse(JSON.stringify(state));
    expect(notifyMoments(state)).toEqual(notifyMoments(state));
    expect(state).toEqual(copy);
  });
});
