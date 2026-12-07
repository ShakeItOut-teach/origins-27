/**
 * Les rivaux : leur schéma et leurs chiffres, à part de `schema.ts` et de `balance.ts`, qui les
 * reprennent sous `rivals`. Tout changement de chiffre se note dans docs/equilibrage/journal.md.
 */
import { z } from "zod";

const positiveInt = z.number().int().positive();

/** Les voisins du joueur. Leur force et leur butin grandissent avec les jours de la saison. */
export const RivalsSchema = z.strictObject({
  /** Nombre de voisins visibles. */
  count: positiveInt,
  /** Tempérament : chaque rival vaut entre ces deux pourcentages de la valeur de base. */
  temperMinPercent: positiveInt,
  temperMaxPercent: positiveInt,
  /** Valeur au premier jour, puis ajout par jour de saison. */
  guard: z.strictObject({ base: positiveInt, perDay: positiveInt }),
  attack: z.strictObject({ base: positiveInt, perDay: positiveInt }),
  sugar: z.strictObject({ base: positiveInt, perDay: positiveInt }),
  bricks: z.strictObject({ base: positiveInt, perDay: positiveInt }),
  proteins: z.strictObject({ base: positiveInt, perDay: positiveInt }),
  raid: z.strictObject({
    energy: positiveInt,
    /** Durée de l'aller-retour par pas de distance (un voisin direct est à un pas). */
    stepSeconds: positiveInt,
    /** Points de chance ajoutés si le joueur touche pendant le combat. Pas de victoire certaine. */
    strikeAttackPercent: z.number().int().min(0).max(100),
    /** Charge que chaque survivante rapporte, en unités de sucre (une brique en vaut deux). */
    carryPerCell: positiveInt,
    /** Après un pillage, le rival se referme ce nombre d'heures. */
    restHours: positiveInt,
    /** Poids d'une protéine, en unités de sucre. Les protéines se chargent en dernier. */
    proteinWeight: positiveInt,
    /** Part des protéines d'un organisme qu'un pillage peut prendre, au plus. */
    proteinSharePercent: z.number().int().min(0).max(100),
  }),
  /** Les pertes d'un combat contre un organisme (humain ou simulé). */
  combat: z
    .strictObject({
      attackerLossPercent: z.number().int().min(1).max(100),
      defenderLossPercent: z.number().int().min(1).max(100),
      minLossPercent: z.number().int().min(0).max(100),
      maxLossPercent: z.number().int().min(1).max(100),
    })
    .refine((value) => value.minLossPercent <= value.maxLossPercent),
  spy: z.strictObject({
    /** Combien de temps un espionnage réussi reste valable. */
    hours: positiveInt,
    /** Une sonde de plus toutes les tant d'heures, jusqu'à la capacité des Récepteurs. */
    regenHours: positiveInt,
    /** Un organisme simulé gagne un niveau de Récepteurs tous les tant de jours (tempérament 100). */
    rivalDaysPerLevel: positiveInt,
    /** Niveau de Récepteurs à partir duquel le rapport révèle chaque information. */
    reveal: z.strictObject({
      total: positiveInt,
      available: positiveInt,
      power: positiveInt,
      troopsRough: positiveInt,
      troopsClose: positiveInt,
      everything: positiveInt,
    }),
    /** Marge d'erreur, en pourcentage, des deux estimations de troupes. */
    roughPercent: positiveInt,
    closePercent: positiveInt,
  }),
  /** Les attaques que le joueur subit. */
  incoming: z.strictObject({
    /** Un nouveau joueur n'est pas attaqué avant ce palier, sauf s'il attaque lui-même. */
    newcomerUntilTier: positiveInt,
    /** Délai, après la fin d'une protection, avant la prochaine attaque. */
    minHours: positiveInt,
    maxHours: positiveInt,
    /** Protection accordée après une attaque subie. */
    shieldHours: positiveInt,
    /** Le joueur est prévenu ce temps-là avant qu'une attaque n'arrive. */
    warningMinutes: positiveInt,
  }),
  /** Mode absent : une longue protection, puis un délai avant de pouvoir la reprendre. */
  away: z.strictObject({ hours: positiveInt, restHours: positiveInt }),
  versus: z.strictObject({
    tier: positiveInt,
    minPowerPercent: z.number().int().min(0).max(100),
    perTargetPerDay: positiveInt,
    weeklyLootPercent: z.number().int().min(1).max(100),
    holdHours: positiveInt,
  }),
  /** Bouclier de nuit : sa durée chaque jour, et le délai avant de pouvoir changer d'heure. */
  night: z.strictObject({ hours: z.number().int().min(1).max(23), changeHours: positiveInt }),
});

export type Rivals = z.infer<typeof RivalsSchema>;

export const RIVALS: Rivals = RivalsSchema.parse({
  count: 6,
  temperMinPercent: 70,
  temperMaxPercent: 130,
  guard: { base: 12, perDay: 7 },
  attack: { base: 8, perDay: 5 },
  sugar: { base: 150, perDay: 60 },
  bricks: { base: 80, perDay: 30 },
  proteins: { base: 40, perDay: 15 },
  raid: {
    energy: 2,
    stepSeconds: 240,
    /** Attraper la bulle pendant le combat : l'attaque frappe d'autant plus fort. */
    strikeAttackPercent: 25,
    carryPerCell: 50,
    restHours: 2,
    proteinWeight: 4,
    proteinSharePercent: 20,
  },
  /**
   * Pertes d'un combat contre un organisme : à force égale, l'attaquant perd 30 % et le
   * défenseur 15 % ; plus un camp est fort par rapport à l'autre, moins il perd.
   */
  combat: {
    attackerLossPercent: 30,
    defenderLossPercent: 15,
    minLossPercent: 2,
    maxLossPercent: 90,
  },
  spy: {
    hours: 2,
    regenHours: 2,
    rivalDaysPerLevel: 4,
    reveal: { total: 1, available: 3, power: 5, troopsRough: 7, troopsClose: 9, everything: 11 },
    roughPercent: 50,
    closePercent: 15,
  },
  incoming: {
    newcomerUntilTier: 6,
    minHours: 5,
    maxHours: 11,
    shieldHours: 1,
    warningMinutes: 10,
  },
  away: { hours: 72, restHours: 24 },
  /**
   * Les combats entre humains (monde partagé, étape 3). Pas de débutant (palier 6), pas de
   * cible deux fois plus faible, trois attaques par jour au plus contre la même, et un
   * plafond de pillage : par semaine de saison, un humain ne perd pas plus de cette part de
   * sa réserve de chaque ressource au profit d'autres humains. Une attaque ou des renforts
   * dont le serveur n'a rien dit après `holdHours` rentrent sans combat.
   */
  versus: {
    tier: 6,
    minPowerPercent: 50,
    perTargetPerDay: 3,
    weeklyLootPercent: 50,
    holdHours: 12,
  },
  night: { hours: 8, changeHours: 24 },
});
