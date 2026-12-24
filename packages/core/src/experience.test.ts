import { HEROES } from "@o27/data";
import { describe, expect, it } from "vitest";
import { defeatedForce } from "./experience";
import { amberOf, experienceOf } from "./index";
import type { Battle, BattleLine, BattleSide, GameEvent } from "./index";

const AT = 1_800_000_000_000;
const RULES = HEROES.experience;
const LEADER: NonNullable<BattleSide["hero"]> = {
  hero: "heros-limule",
  level: 1,
  stars: 0,
  percent: 1,
};

function side(total: number, lost = 0, more: Partial<BattleSide> = {}): BattleSide {
  return {
    troops: [{ troop: "hunter", count: total, each: 1, strong: false, lost }],
    lines: [],
    total,
    lossPercent: 0,
    ...more,
  };
}

function battle(mine: Battle["mine"], attacker: BattleSide, defender: BattleSide): Battle {
  return { mine, attacker, defender, attackerWon: true, kind: null };
}

const line = (key: BattleLine["key"], percent: number): BattleLine => ({ key, value: 0, percent });

function raid(fight: Battle, more: object = {}): GameEvent {
  return {
    type: "raidReturned",
    at: AT,
    rival: "o:3",
    won: true,
    gained: { sugar: 0, bricks: 0, proteins: 0 },
    lost: 0,
    losses: 0,
    boosts: 0,
    cancelled: false,
    battle: fight,
    leader: "heros-limule",
    ...more,
  };
}

function hunt(fight: Battle, more: object = {}): GameEvent {
  return {
    type: "huntReturned",
    at: AT,
    prey: "h:1:1",
    won: true,
    gained: 0,
    lost: 0,
    losses: 0,
    cancelled: false,
    battle: fight,
    leader: "heros-limule",
    ...more,
  };
}

const suffered = (fight: Battle, more: object = {}): GameEvent => ({
  type: "attackSuffered",
  at: AT,
  rival: "o:3",
  sugar: 0,
  bricks: 0,
  proteins: 0,
  troopsLost: 0,
  battle: fight,
  ...more,
});

const gained = (event: GameEvent): number => experienceOf(event)?.experience ?? 0;

describe("l'expérience d'un combat (ADR 0173)", () => {
  const pve = battle("attacker", side(1000), side(1000));
  const routed = defeatedForce(pve, false);
  const pvp = battle("attacker", side(1000), side(1000, routed));

  it("à combat égal, un vrai joueur donne dix fois une chasse ou un rival simulé", () => {
    expect(routed).toBeGreaterThan(0);
    expect(defeatedForce(pvp, true)).toBe(routed);
    expect(gained(hunt(pve))).toBeGreaterThan(0);
    expect(gained(raid(pve))).toBe(gained(hunt(pve)));
    expect(gained(raid(pvp, { versus: true }))).toBe(10 * gained(raid(pve)));
  });

  it("le Léviathan vaincu ou repoussé donne deux fois une chasse", () => {
    expect(gained(hunt(pve, { prey: "e:2" }))).toBe(2 * gained(hunt(pve)));
    const held = battle("defender", side(1000), side(1000, 0, { hero: LEADER }));
    const struck: GameEvent = { type: "leviathanRepelled", at: AT, event: "e:2", battle: held };
    expect(gained(struck)).toBe(2 * gained(suffered(held)));
  });

  it("une défaite contre un Léviathan n'apprend rien, chasse perdue ou frappe subie (T1-H60)", () => {
    const lost = { ...pve, attackerWon: false };
    expect(experienceOf(hunt(lost, { prey: "e:2", won: false }))).toBeNull();
    expect(gained(hunt(lost, { won: false }))).toBeGreaterThan(0);
    const guarded = battle("defender", side(1000), side(1000, 0, { hero: LEADER }));
    const loot = { sugar: 0, bricks: 0, proteins: 0, troopsLost: 0 };
    const at = { type: "leviathanStruck", at: AT, event: "e:2", battle: guarded } as const;
    expect(experienceOf({ ...at, ...loot })).toBeNull();
    expect(amberOf({ ...at, ...loot })).toBe(amberOf(suffered(guarded)));
    expect(amberOf(hunt(lost, { prey: "e:2", won: false }))).toBe(amberOf(hunt(lost)));
  });

  it("une défaite sans espoir contre le jeu n'apprend pas plus qu'une victoire à force égale", () => {
    const against = (total: number): Battle => battle("attacker", side(1000), side(total));
    for (const total of [1000, 8000, 15_000, 100_000]) {
      expect(gained(hunt(against(total)))).toBe(gained(hunt(against(1000))));
      expect(gained(raid(against(total)))).toBe(gained(raid(against(1000))));
      expect(gained(hunt(against(total), { prey: "e:2" }))).toBe(
        gained(hunt(against(1000), { prey: "e:2" })),
      );
    }
    expect(gained(hunt(against(100)))).toBeLessThan(gained(hunt(against(1000))));
  });

  it("le héros qui a combattu apprend, même si la partie d'avant nomme un autre meneur", () => {
    const seen = battle("attacker", side(1000, 0, { hero: LEADER }), side(1000));
    expect(experienceOf(raid(seen, { leader: "heros-mosasaure" }))?.hero).toBe("heros-limule");
  });

  it("sans héros dans le combat, le meneur de la sortie apprend ; sans aucun des deux, personne", () => {
    expect(experienceOf(raid(pve))?.hero).toBe("heros-limule");
    const seen = battle("attacker", side(1000, 0, { hero: LEADER }), side(1000));
    expect(experienceOf(raid(seen, { leader: undefined }))?.hero).toBe("heros-limule");
    expect(experienceOf(raid(pve, { leader: undefined }))).toBeNull();
    const guard = battle("defender", side(1000), side(1000, 0, { hero: LEADER }));
    expect(experienceOf(suffered(guard))?.hero).toBe("heros-limule");
    expect(experienceOf(suffered(battle("defender", side(1000), side(1000))))).toBeNull();
  });

  it("un groupe rappelé, un groupe sans combat ou un autre événement n'apprennent rien", () => {
    expect(experienceOf(raid(pve, { cancelled: true }))).toBeNull();
    expect(experienceOf(hunt(pve, { battle: undefined }))).toBeNull();
    expect(experienceOf({ type: "tierReached", at: AT, tier: 4 })).toBeNull();
  });

  it("attaquer encore une cellule vidée de ses troupes ne donne rien", () => {
    const empty = battle("attacker", side(1000), side(900, 0));
    expect(gained(raid(empty, { versus: true }))).toBe(0);
    expect(amberOf(raid(empty, { versus: true }))).toBe(0);
  });

  it("seules les unités vraiment tuées comptent face à un joueur, avec ce que ses bonus leur ajoutaient", () => {
    const more = battle("attacker", side(1000), side(1000, 2 * routed));
    expect(gained(raid(more, { versus: true }))).toBeGreaterThan(
      gained(raid(pvp, { versus: true })),
    );
    const boosted = side(1000, 100, { lines: [line("defenseBonus", 100)] });
    expect(defeatedForce(battle("attacker", side(1000), boosted), true)).toBe(200);
    const mine = side(2000, 0, { lines: [line("attackBonus", 100)] });
    expect(defeatedForce(battle("attacker", mine, boosted), true)).toBe(100);
  });

  it("une petite armée sacrifiée n'apprend pas plus que sa propre taille ne le permet", () => {
    const most = (1000 * RULES.maxOwnForcePercent) / 100;
    const huge = battle("attacker", side(1000), side(100_000, 50_000));
    expect(defeatedForce(huge, true)).toBe(most);
  });

  it("les renforts reçus ne relèvent pas le plafond du héros qui garde la cellule", () => {
    const help: BattleLine = { key: "reinforcements", value: 900, percent: 0 };
    const guarded = side(1000, 0, { hero: LEADER, lines: [help] });
    expect(defeatedForce(battle("defender", side(900, 297), guarded), true)).toBe(30);
    expect(defeatedForce(battle("defender", side(900), guarded), false)).toBe(30);
  });

  it("une attaque sous la moitié de la défense retombe vers le gain d'une chasse, pour les deux camps", () => {
    const against = (total: number): number =>
      gained(raid(battle("attacker", side(1000), side(total, 100)), { versus: true }));
    const even = (1000 * 100) / RULES.evenForcePercent;
    expect(against(even)).toBe(against(1000));
    expect(against(even * 2)).toBeLessThan(against(even));
    expect(against(10_000)).toBeLessThan(against(1000) / 2);
    const held = (attack: number): number =>
      gained(
        suffered(battle("defender", side(attack, 50), side(1000, 0, { hero: LEADER })), {
          versus: true,
        }),
      );
    expect(held(500)).toBe(held(1000));
    expect(held(250)).toBeLessThan(held(500));
  });

  it("une armée qui frappe bien plus fort qu'elle ne tient vaut ×10 contre son égale, en attaque comme en défense", () => {
    const won = battle("attacker", side(10_000), side(1000, 900));
    expect(gained(raid(won, { versus: true }))).toBe(3000);
    const lost = battle("defender", side(10_000, 9000), side(1000, 0, { hero: LEADER }));
    expect(gained(suffered(lost, { versus: true }))).toBe(1730);
  });

  it("le même combat donne toujours le même gain (ADR 0018)", () => {
    expect(experienceOf(raid(pvp, { versus: true }))).toEqual(
      experienceOf(raid(pvp, { versus: true })),
    );
  });
});

describe("l'ambre des unités tuées (ADR 0173)", () => {
  const fight = (size: number): Battle => battle("attacker", side(size), side(size));

  it("à très faible dose : rien pour une petite proie, moins qu'un coffre courant pour une grande", () => {
    expect(amberOf(hunt(fight(100)))).toBe(0);
    const big = amberOf(hunt(fight(20_000)));
    expect(big).toBeGreaterThan(0);
    expect(big).toBeLessThanOrEqual(HEROES.chestRanks.standard.amber);
  });

  it("victoire ou défaite, elle ne suit que les unités tuées ; aucune prime de victoire", () => {
    const event = hunt(fight(20_000));
    expect(amberOf({ ...event, won: false } as GameEvent)).toBe(amberOf(event));
    expect(amberOf(raid(fight(100)))).toBe(0);
    expect(amberOf({ type: "tierReached", at: AT, tier: 4 })).toBe(0);
  });

  it("un vrai joueur n'en donne pas plus qu'un rival simulé, à unités tuées égales", () => {
    const routed = defeatedForce(fight(20_000), false);
    const duel = battle("attacker", side(20_000), side(20_000, routed));
    expect(amberOf(raid(duel, { versus: true }))).toBe(amberOf(raid(fight(20_000))));
  });
});
