/**
 * Les rivaux : leur schéma et leurs chiffres, à part de `schema.ts` et de `balance.ts`, qui les
 * reprennent sous `rivals`. Tout changement de chiffre se note dans docs/equilibrage/journal.md.
 */
import { z } from "zod/mini";
import { CurveSchema } from "./curve";

const positiveInt = z.int().check(z.positive());

/** Les caractères des organismes simulés (ADR 0073), dans l'ordre du tirage. */
export const RIVAL_CHARACTERS = ["raider", "defender", "peaceful", "opportunist"] as const;
export type RivalCharacter = (typeof RIVAL_CHARACTERS)[number];

/** Un caractère : ce qu'il change chez un organisme moyen, et son envie d'attaquer le joueur. */
const CharacterSchema = z.strictObject({
  /** Sa part parmi les organismes, en poids relatif. */
  weight: positiveInt,
  /** Son attaque, sa garde et sa réserve, en pourcentage de celles d'un organisme moyen. */
  attackPercent: positiveInt,
  guardPercent: positiveInt,
  richPercent: positiveInt,
  /** Son envie d'attaquer : son poids quand on tire qui vient attaquer le joueur. */
  envy: positiveInt,
  /** Son envie, en pourcentage, quand le joueur a un groupe dehors (attaque ou chasse). */
  troopsOutPercent: positiveInt,
  /** Son envie, en pourcentage, quand le joueur vient de le piller : il riposte. */
  grudgePercent: positiveInt,
});

/** Les voisins du joueur. Leur force et leur butin grandissent avec les jours de la saison. */
export const RivalsSchema = z.strictObject({
  /** Nombre de voisins visibles. */
  count: positiveInt,
  /** Tempérament : chaque rival vaut entre ces deux pourcentages de la valeur de base. */
  temperMinPercent: positiveInt,
  temperMaxPercent: positiveInt,
  /**
   * La garde et l'attaque d'un organisme moyen, jour par jour : des points [jour, valeur] ; entre
   * deux points, la ligne droite. Elles suivent la défense et l'attaque des joueurs (ADR 0073).
   */
  guard: CurveSchema,
  attack: CurveSchema,
  /** Butin : valeur au premier jour, puis ajout par jour de saison. */
  sugar: z.strictObject({ base: positiveInt, perDay: positiveInt }),
  bricks: z.strictObject({ base: positiveInt, perDay: positiveInt }),
  proteins: z.strictObject({ base: positiveInt, perDay: positiveInt }),
  characters: z.strictObject({
    raider: CharacterSchema,
    defender: CharacterSchema,
    peaceful: CharacterSchema,
    opportunist: CharacterSchema,
  }),
  /**
   * Le temps pendant lequel un organisme que le joueur est venu piller (réussi ou non) s'en
   * souvient, et riposte s'il en a le caractère. Il compte à partir de la réouverture de la place.
   */
  grudgeHours: positiveInt,
  raid: z.strictObject({
    energy: positiveInt,
    firstEnergy: z.int().check(z.nonnegative()),
    /** Durée de l'aller-retour par pas de distance (un voisin direct est à un pas). */
    stepSeconds: positiveInt,
    /** Pourcentage de force ajoutée au groupe si le joueur touche pendant le combat. */
    strikeAttackPercent: z.int().check(z.gte(0), z.lte(100)),
    /** Charge que chaque survivante rapporte, en unités de sucre (une brique en vaut deux). */
    carryPerCell: positiveInt,
    /** Après un pillage, le rival se referme ce nombre d'heures. */
    restHours: positiveInt,
    /** Poids d'une protéine, en unités de sucre. Les protéines se chargent en dernier. */
    proteinWeight: positiveInt,
    /** Part des protéines d'un organisme qu'un pillage peut prendre, au plus. */
    proteinSharePercent: z.int().check(z.gte(0), z.lte(100)),
    /** Accélérations d'une heure gagnées au premier pillage réussi contre un nouvel ennemi. */
    newFoeBoosts: z.int().check(z.gte(0), z.lte(5)),
  }),
  /** Les pertes d'un combat contre un organisme (humain ou simulé). */
  combat: z
    .strictObject({
      attackerLossPercent: z.int().check(z.gte(1), z.lte(100)),
      /** Au demi-point près : la décision 4 de l'ADR 0080 la baisse « très faiblement ». */
      defenderLossPercent: z.number().check(z.gte(1), z.lte(100), z.multipleOf(0.5)),
      minLossPercent: z.int().check(z.gte(0), z.lte(100)),
      maxLossPercent: z.int().check(z.gte(1), z.lte(100)),
    })
    .check(z.refine((value) => value.minLossPercent <= value.maxLossPercent)),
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
    /** Marge, en pourcentage, de la garde estimée d'un organisme qu'on n'a pas espionné. */
    guardMarginPercent: positiveInt,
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
    minPowerPercent: z.int().check(z.gte(0), z.lte(100)),
    perTargetPerDay: positiveInt,
    weeklyLootPercent: z.int().check(z.gte(1), z.lte(100)),
    holdHours: positiveInt,
  }),
  /**
   * Bouclier de nuit : sa durée chaque jour (au quart d'heure près), et le délai avant de pouvoir
   * changer d'heure.
   */
  night: z.strictObject({
    hours: z.number().check(z.gte(1), z.lte(23), z.multipleOf(0.25)),
    changeHours: positiveInt,
  }),
});

export type Rivals = z.infer<typeof RivalsSchema>;

export const RIVALS: Rivals = RivalsSchema.parse({
  count: 6,
  temperMinPercent: 70,
  temperMaxPercent: 130,
  // Lot 3 (journal d'équilibrage) : les cellules filles de rang 3 à 5 et la rotation rendent le joueur
  // plus fort plus tôt ; la garde suit le joueur de passage (× 1,25 à 1,5 du jour 6 au jour 18),
  // l'attaque la défense du paisible (× 1,1 à 1,15). Avant : 126, 400, 830, 850, 1100, 1250, 1350.
  guard: [
    [1, 12],
    [3, 26],
    [5, 80],
    [7, 162],
    [10, 560],
    [14, 1204],
    [18, 1207],
    [21, 1375],
    [24, 1500],
    [27, 1620],
  ],
  // Avant le lot 3 : 50, 100, 140, 340, 800, 1150, 1650, 2000 (jours 5 à 27).
  attack: [
    [1, 12],
    [3, 24],
    [5, 55],
    [7, 113],
    [10, 161],
    [14, 391],
    [18, 920],
    [21, 1265],
    [24, 1815],
    [27, 2200],
  ],
  sugar: { base: 4000, perDay: 2300 },
  bricks: { base: 2000, perDay: 1150 },
  proteins: { base: 240, perDay: 100 },
  /**
   * Les caractères (ADR 0073) : le pillard attaque fort et souvent mais garde mal ; le défensif
   * garde fort et riposte ; le paisible est riche et n'attaque presque jamais ; l'opportuniste
   * frappe quand le joueur a sorti ses troupes ou vient de le piller.
   */
  characters: {
    raider: {
      weight: 25,
      attackPercent: 160,
      guardPercent: 60,
      richPercent: 70,
      envy: 60,
      troopsOutPercent: 100,
      grudgePercent: 100,
    },
    defender: {
      weight: 25,
      attackPercent: 60,
      guardPercent: 300,
      richPercent: 100,
      envy: 8,
      troopsOutPercent: 100,
      grudgePercent: 600,
    },
    peaceful: {
      weight: 25,
      attackPercent: 50,
      guardPercent: 60,
      richPercent: 170,
      envy: 1,
      troopsOutPercent: 100,
      grudgePercent: 100,
    },
    opportunist: {
      weight: 25,
      attackPercent: 100,
      guardPercent: 100,
      richPercent: 100,
      envy: 15,
      troopsOutPercent: 600,
      grudgePercent: 400,
    },
  },
  grudgeHours: 24,
  raid: {
    energy: 2,
    firstEnergy: 0,
    stepSeconds: 240,
    /** Attraper la bulle pendant le combat : l'attaque frappe d'autant plus fort. */
    strikeAttackPercent: 25,
    /**
     * 50 avant le 19/12/2026 ; 65 depuis les coffres et les recherches à vingt niveaux, pour que
     * le grand pilleur finisse plus fort que le récolteur (ADR 0145, « faut piller et basta »).
     */
    carryPerCell: 65,
    restHours: 2,
    proteinWeight: 4,
    proteinSharePercent: 30,
    newFoeBoosts: 1,
  },
  /**
   * Pertes d'un combat contre un organisme : à force égale, l'attaquant perd 30 % et le
   * défenseur 15,5 % (arrondi à 16) ; plus un camp est fort par rapport à l'autre, moins il
   * perd. La défense perdait 15 % avant la décision 4 de l'ADR 0080 (journal d'équilibrage).
   */
  combat: {
    attackerLossPercent: 30,
    defenderLossPercent: 15.5,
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
    guardMarginPercent: 30,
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
    weeklyLootPercent: 70,
    holdHours: 12,
  },
  /** 7 h 30 (8 heures avant la décision 4 de l'ADR 0080, journal d'équilibrage). */
  night: { hours: 7.5, changeHours: 24 },
});
