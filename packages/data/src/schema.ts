/** Schémas de validation : une donnée invalide fait échouer le chargement et les tests. */
import { z } from "zod";
import type { ALLIANCE_SHOP_IDS, MUTATION_IDS } from "./ids";
import {
  ALLIANCE_BRANCHES,
  ALLIANCE_TECH_IDS,
  DRILL_IDS,
  EVOLUTION_BRANCHES,
  EVOLUTION_IDS,
  GENE_FAMILIES,
  QUEST_IDS,
  RANKING_IDS,
  SEASON_DAYS,
  STAT_IDS,
  TRAIT_IDS,
} from "./ids";
import { CurveSchema } from "./curve";
import { GeneGridSchema, GeneRowSchema, gridIsFull } from "./gene-grid";
import { CrisisSchema, EventsSchema } from "./events";
import { OceanSchema } from "./ocean";
import { RivalsSchema } from "./rivals";
import { CostSchema, TroopsSchema } from "./troops";
import { PathsSchema } from "./paths";
import { OrganellesSchema } from "./organelle-schema";
import { NucleusRotationSchema, TroopRanksSchema, troopRanksHold } from "./progression";
import type { OrganelleSchema } from "./organelle-schema";

export { OrganelleEffectSchema, OrganelleSchema } from "./organelle-schema";

const positiveInt = z.number().int().positive();
const nonNegativeInt = z.number().int().nonnegative();
const percent = z.number().int().min(1).max(100);

const curve = CurveSchema;

export const MutationSchema = z.strictObject({
  stat: z.enum(STAT_IDS),
  /** Pourcentage ajouté (négatif pour une réduction de coût ou de durée). */
  percent: z.number().int().min(-90).max(500),
  trait: z.enum(TRAIT_IDS),
  /** Sa famille, sa colonne de la grille : trois gènes d'une même famille ouvrent une lignée. */
  family: z.enum(GENE_FAMILIES),
  /** Sa ligne dans la grille des gènes (ADR 0112) : la ligne s'ouvre à son palier. */
  row: GeneRowSchema,
});

/** Ce qu'une famille de gènes fait d'un compagnon : une force, et sa contrepartie. */
const CompanionFamilySchema = z.strictObject({
  stat: z.enum(STAT_IDS),
  /** Force : première forme, forme adulte mêlée, forme adulte pure. */
  bonus: z.tuple([z.number().int(), z.number().int(), z.number().int()]),
  /** Faiblesse : légère (première forme, forme mêlée), puis aggravée (forme pure). */
  weakness: z.strictObject({
    stat: z.enum(STAT_IDS),
    percent: z.tuple([z.number().int(), z.number().int()]),
  }),
});

const BalanceFields = z.strictObject({
  tap: z.strictObject({
    /** Millièmes d'unité gagnés par toucher (100 = un dixième). Rien ne l'augmente : toucher occupe, sans remplacer la production. */
    yieldMilli: positiveInt,
    /** Délai minimal entre deux touchers comptés, en millisecondes. */
    minIntervalMs: positiveInt,
    /** Nombre de touchers qu'on peut envoyer d'un coup après une pause. */
    burst: positiveInt,
  }),
  baseStorage: z.strictObject({ sugar: positiveInt, bricks: positiveInt, proteins: positiveInt }),
  /**
   * La réserve de départ (ADR 0141) : jusqu'au jour `lastDay` de la saison compris, la réserve
   * d'une ressource qui se produit garde en plus `hours` heures de sa production, de quoi tenir
   * une nuit. Ensuite, seule la réserve ordinaire compte.
   */
  startReserve: z.strictObject({
    lastDay: z.number().int().min(1).max(SEASON_DAYS),
    hours: z.number().int().min(1).max(24),
  }),
  /**
   * Les bonus et malus d'une statistique s'additionnent (ceux de l'entretien se multiplient,
   * ADR 0093), mais jamais en dessous de ce pourcentage : une durée, un coût ou un entretien ne
   * tombe jamais sous le quart de sa valeur.
   */
  modifierFloorPercent: z.number().int().min(-99).max(0),
  upgrade: z.strictObject({
    /** Le coût est multiplié par ce pourcentage à chaque niveau (160 = ×1,6). */
    costGrowthPercent: z.number().int().min(101),
    timeGrowthPercent: z.number().int().min(100),
  }),
  organelles: OrganellesSchema,
  mutations: z.strictObject({
    swiftCilia: MutationSchema,
    thickWall: MutationSchema,
    fastMetabolism: MutationSchema,
    digestivePouch: MutationSchema,
    quickDivision: MutationSchema,
    thrift: MutationSchema,
    armorPlates: MutationSchema,
    dormancy: MutationSchema,
    flagellum: MutationSchema,
    voracity: MutationSchema,
    harpoon: MutationSchema,
    swarming: MutationSchema,
  } satisfies Record<(typeof MUTATION_IDS)[number], unknown>),
  geneGrid: GeneGridSchema,
  /** L'énergie limite les expéditions. Elle se regagne toute seule, un point à la fois. */
  energy: z.strictObject({ max: positiveInt, regenSeconds: positiveInt }),
  expedition: z.strictObject({
    /** Une expédition annulée revient ce nombre de fois plus vite qu'à l'aller. */
    cancelSpeedup: positiveInt,
    /** Nombre de lieux visibles dans chaque bande de distance. */
    placesPerBand: positiveInt,
    /** Du plus proche au plus loin. Butin en unités entières. */
    bands: z
      .array(
        z.strictObject({
          energy: positiveInt,
          seconds: positiveInt,
          sugar: positiveInt,
          bricks: positiveInt,
          /** Temps que met le lieu à se regarnir pour le joueur. */
          restSeconds: positiveInt,
        }),
      )
      .length(3),
  }),
  /** Les cellules filles : ce que chacune coûte et le temps qu'elle met à naître. */
  troops: TroopsSchema,
  paths: PathsSchema,
  /** Les évolutions : ce que le Plasmide peut exprimer (ADR 0104). */
  research: z.strictObject({
    tier: positiveInt,
    maxLevel: positiveInt,
    /** Le coût et la durée sont multipliés par ces pourcentages à chaque niveau. */
    costGrowthPercent: z.number().int().min(100),
    timeGrowthPercent: z.number().int().min(100),
  }),
  evolutions: z.record(
    z.enum(EVOLUTION_IDS),
    z.strictObject({
      branch: z.enum(EVOLUTION_BRANCHES),
      stat: z.enum(STAT_IDS),
      /** Pourcentage ajouté à la statistique par niveau (négatif pour une réduction). */
      percentPerLevel: z.number().int(),
      cost: z.strictObject({ sugar: positiveInt, bricks: positiveInt, proteins: positiveInt }),
      seconds: positiveInt,
    }),
  ),
  /**
   * Le compagnon : un prédateur apprivoisé, qui grandit avec les gènes qu'on lui partage.
   * Sa forme dépend des familles reçues ; chaque forme a une force et une faiblesse.
   */
  companion: z.strictObject({
    tier: positiveInt,
    /** Prix en protéines de chaque gène partagé, dans l'ordre. */
    sharePrices: z.array(positiveInt).min(1),
    /** Nombre de gènes reçus pour la première forme, puis pour la forme adulte. */
    firstFormAt: positiveInt,
    adultAt: positiveInt,
    /** Gènes d'une même famille qui font une forme adulte « pure ». */
    pureAt: positiveInt,
    /** Force d'un compagnon dans la famille de prédilection de son espèce, en pourcentage. */
    affinityPercent: z.number().int().min(100),
    /** Une espèce par niveau de prédateur, avec sa famille de prédilection. */
    species: z.array(z.strictObject({ affinity: z.enum(GENE_FAMILIES) })).min(1),
    families: z.strictObject({
      metabolism: CompanionFamilySchema,
      predation: CompanionFamilySchema,
      mobility: CompanionFamilySchema,
      resilience: CompanionFamilySchema,
    } satisfies Record<(typeof GENE_FAMILIES)[number], unknown>),
  }),
  /** Les familles de gènes : à partir de ce palier, trois gènes d'une famille font une lignée. */
  genes: z.strictObject({ tier: positiveInt, lineageGenes: positiveInt }),
  /** Ce qu'apporte chaque lignée. */
  lineages: z.strictObject({
    metabolism: z.strictObject({ stat: z.enum(STAT_IDS), percent: z.number().int() }),
    predation: z.strictObject({ stat: z.enum(STAT_IDS), percent: z.number().int() }),
    mobility: z.strictObject({ stat: z.enum(STAT_IDS), percent: z.number().int() }),
    resilience: z.strictObject({ stat: z.enum(STAT_IDS), percent: z.number().int() }),
  } satisfies Record<(typeof GENE_FAMILIES)[number], unknown>),
  /**
   * L'entretien : chaque cellule fille vivante consomme du sucre, en millièmes d'unité par
   * seconde. C'est ce qui limite la taille d'une armée, et non plus un plafond.
   */
  /**
   * Le bouton « Max » des naissances dépense au plus ce pourcentage de chaque ressource ; derrière
   * le lot qui naît, au plus `queueSize` lots attendent leur tour (ADR 0096).
   */
  training: z.strictObject({ maxSpendPercent: percent, queueSize: positiveInt }),
  troopUpkeep: z.strictObject({
    milliPerSecond: positiveInt,
    /**
     * La famine : réserve vide, les cellules en trop meurent par vagues, à chaque multiple de
     * cet intervalle. Le joueur a donc toujours un moment pour réagir.
     */
    famineSeconds: positiveInt,
    /** Part des cellules à la maison qui meurent à chaque vague (au moins une). */
    faminePercent: z.number().int().min(1).max(100),
  }),
  hunt: z.strictObject({
    /** Une cellule du bon type contre la bonne proie compte ce nombre de fois. */
    strongMultiplier: positiveInt,
    /** Durée pendant laquelle le joueur peut toucher la proie, à l'arrivée du groupe. */
    strikeWindowSeconds: positiveInt,
    /** Force en plus, en pourcentage, quand le joueur touche la proie pendant le combat. */
    strikeAttackPercent: z.number().int().min(0).max(400),
    /** Part des pertes ordinaires subie à la chasse aux proies (les prédateurs gardent les leurs). */
    preyLossPercent: z.number().int().min(0).max(100),
    /** Du plus proche au plus loin. */
    bands: z
      .array(
        z.strictObject({
          energy: positiveInt,
          /** Durée de l'aller-retour, sans compter le combat. */
          seconds: positiveInt,
          power: positiveInt,
          proteins: positiveInt,
          restSeconds: positiveInt,
        }),
      )
      .length(3),
  }),
  quests: z.strictObject({
    /** Palier à partir duquel le joueur reçoit des quêtes. */
    tier: positiveInt,
    /** Nombre de quêtes ordinaires par jour ; un défi s'y ajoute. */
    perDay: positiveInt,
    pool: z.record(
      z.enum(QUEST_IDS),
      z.strictObject({
        /** Palier à partir duquel cette quête peut être tirée. */
        tier: positiveInt,
        /** Un défi : facultatif, plus dur, avec un plus gros coffre. */
        challenge: z.boolean(),
        /** L'objectif est tiré au hasard entre ces deux bornes, en unités entières. */
        min: positiveInt,
        max: positiveInt,
      }),
    ),
  }),
  /** Contenu possible d'un coffre : une des lignes est tirée au sort (deux pour un défi). */
  chests: z.strictObject({
    normal: z.strictObject({
      sugar: positiveInt,
      bricks: positiveInt,
      proteins: positiveInt,
      energy: positiveInt,
    }),
    challenge: z.strictObject({
      sugar: positiveInt,
      bricks: positiveInt,
      proteins: positiveInt,
      energy: positiveInt,
    }),
    challengeDraws: positiveInt,
    /**
     * Le sucre ou les briques d'un coffre de tâche ou de défi valent au moins ces heures de la
     * production du joueur à l'ouverture (ADR 0139 : « Minimum une heure de production »). Les
     * protéines et l'énergie, qui ne se produisent pas, gardent leur quantité fixe.
     */
    productionHours: positiveInt,
  }),
  rivals: RivalsSchema,
  ocean: OceanSchema,
  /** La puissance : un seul nombre qui dit ce que valent une cellule et ses troupes. */
  power: z.strictObject({
    perOrganelleLevel: positiveInt,
    perMutation: positiveInt,
    perEvolutionLevel: positiveInt,
    /** Par zone remontée. */
    perZone: positiveInt,
    perTroop: positiveInt,
  }),
  /**
   * Les scores des organismes simulés. Comme de vrais joueurs, ils ne jouent pas tous autant :
   * quelques-uns filent devant, beaucoup suivent, les moins ambitieux abandonnent en route.
   */
  ranking: z.strictObject({
    tier: positiveInt,
    /**
     * Le score d'un organisme moyen, jour par jour : des points [jour, score], du premier jour
     * au dernier ; entre deux points, la ligne droite. La cellule ne compte pas ses zones, qui
     * s'ajoutent comme pour le joueur.
     */
    median: z.strictObject({
      cell: curve,
      troops: curve,
      loot: curve,
      defense: curve,
    }),
    /**
     * L'élan d'un organisme d'après son ambition : des points [centile, pourcentage du score
     * moyen], du moins ambitieux (0) au plus ambitieux (100).
     */
    drive: curve,
    /** Ce que l'élan pèse dans chaque classement, en pourcentage : la cellule s'écarte moins. */
    spread: z.strictObject({
      cell: nonNegativeInt,
      troops: nonNegativeInt,
      loot: nonNegativeInt,
      defense: nonNegativeInt,
    }),
    /**
     * Certains partent vite puis ralentissent, d'autres l'inverse : jusqu'à ce pourcentage de
     * plus le premier jour, et de moins le dernier (ou l'inverse).
     */
    pacePercent: z.number().int().min(0).max(90),
    /** Sous ce centile d'ambition, l'organisme abandonne un jour entre ces deux-là : son score se fige. */
    quit: z.strictObject({
      belowPercentile: z.number().int().min(0).max(100),
      fromDay: positiveInt,
      toDay: positiveInt,
    }),
  }),
  /**
   * Les ligues, de la plus haute à la plus basse. Chaque minuit, le joueur reçoit la
   * récompense de base multipliée par le pourcentage de sa ligue.
   */
  leagues: z
    .array(
      z.strictObject({
        /** La ligue accueille les joueurs classés dans ce premier pourcentage. */
        topPercent: z.number().int().min(1).max(100),
        rewardPercent: positiveInt,
      }),
    )
    .min(2),
  leagueReward: z.strictObject({ sugar: positiveInt, bricks: positiveInt, proteins: positiveInt }),
  /** Les prédateurs de l'océan : des animaux à chasser, plus forts près de la surface. */
  predators: z.strictObject({
    sector: positiveInt,
    chancePercent: z.number().int().min(1).max(100),
    /** Un prédateur reste ce temps-là, puis un autre apparaît ailleurs. */
    epochHours: positiveInt,
    energy: positiveInt,
    /** Du plus faible au plus fort, dans les abysses. */
    levels: z.array(z.strictObject({ power: positiveInt, proteins: positiveInt })).min(1),
  }),
  events: EventsSchema,
  /**
   * Les rangs supérieurs : passé leur palier, les organites montent au-delà de leur niveau
   * maximum d'origine. Ces niveaux-là coûtent et durent autrement, pour occuper la saison.
   */
  nucleusRule: z.strictObject({
    statPercentPerLevel: z.number().int().min(0).max(20),
    storageAhead: z.number().int().min(0).max(5),
    /**
     * Le prix du rang 2 du Noyau, en unités, et la durée de son chantier, en secondes : le premier
     * chantier de la cellule (ADR 0140).
     */
    firstRank: z.strictObject({ sugar: positiveInt, bricks: positiveInt, seconds: positiveInt }),
    /**
     * Le rang où le Noyau retrouve son prix ordinaire ; les rangs d'avant le rejoignent depuis
     * `firstRank` en progression régulière (ADR 0140).
     */
    regularFromRank: z.number().int().min(3).max(10),
  }),
  /** Ce que le Noyau demande pour monter d'un rang (lot 3, ADR 0104). */
  nucleusRotation: NucleusRotationSchema,
  /** Les rangs des cellules filles et leur recherche au Réticulum (lot 3, ADR 0104). */
  troopRanks: TroopRanksSchema,
  higherRanks: z.strictObject({
    /**
     * Le niveau le plus haut des organites, ouvert dès le premier jour : on ne bloque jamais un
     * joueur qui a de quoi payer ; les prix et les durées suffisent à le ralentir.
     */
    maxLevel: positiveInt,
    /** Croissance du coût et de la durée d'un niveau au suivant, au-delà du maximum d'origine. */
    costGrowthPercent: z.number().int().min(100),
    timeGrowthPercent: z.number().int().min(100),
    /** Un niveau supérieur dure au moins cela, multiplié par son rang au-dessus du maximum d'origine. */
    minMinutesPerLevel: positiveInt,
    /**
     * Le second temps (lot 3, ADR 0104 et 0106) : dès le rang `fromLevel`, les prix, la réserve
     * et les durées grandissent à ce rythme, et le plancher de durée ajoute ces minutes par rang.
     * Sans lui, une seule pente jusqu'au plus haut rang.
     */
    late: z
      .strictObject({
        fromLevel: positiveInt,
        costGrowthPercent: z.number().int().min(100),
        timeGrowthPercent: z.number().int().min(100),
        minMinutesPerLevel: positiveInt,
      })
      .optional(),
  }),
  /** La course à l'APEX : sortir des eaux depuis la dernière zone, et arriver avant les autres. */
  apex: z.strictObject({
    tier: positiveInt,
    /**
     * Le niveau qu'il faut à chacun des organites pour sortir des eaux : « l'APEX c'est le 20 sur
     * 20 » (ADR 0104). Jamais au-delà du plus haut rang.
     */
    allBuildingsLevel: positiveInt,
    cost: z.strictObject({ sugar: positiveInt, bricks: positiveInt, proteins: positiveInt }),
    hours: positiveInt,
    /**
     * Les organismes simulés seulement : le jour où les premiers sortent des eaux, et combien les
     * suivent chaque jour. Ils fixent la place d'un joueur à l'arrivée ; un joueur, lui, n'attend
     * aucune date pour sortir des eaux (ADR 0104, décision 2A).
     */
    simulated: z.strictObject({ firstDay: positiveInt, perDay: positiveInt }),
    /**
     * Les rangs de la terre ferme (ADR 0115, décision 6) : combien de rangs un APEX gagne au-delà
     * du plus haut, et de combien la réserve grandit à chacun (200 : elle double), au lieu du
     * rythme des prix.
     */
    landRanks: z.strictObject({
      levels: positiveInt,
      storageGrowthPercent: z.number().int().min(100),
    }),
  }),
  /**
   * La recherche militaire : chaque pouvoir se prend niveau après niveau, et chaque niveau coûte
   * bien plus que le précédent.
   */
  drills: z.strictObject({
    tier: positiveInt,
    maxLevel: positiveInt,
    cost: z.strictObject({ sugar: positiveInt, bricks: positiveInt, proteins: positiveInt }),
    costGrowthPercent: z.number().int().min(100),
    powers: z.record(
      z.enum(DRILL_IDS),
      z.strictObject({ stat: z.enum(STAT_IDS), percentPerLevel: z.number().int() }),
    ),
  }),
  crisis: CrisisSchema,
  /**
   * Le concours de la semaine : tous les organismes sont classés sur leur progression, et les
   * premiers reçoivent un coffre. Les récompenses vont du premier rang au dernier rang primé.
   */
  contest: z.strictObject({
    tier: positiveInt,
    /** Durée d'un concours, en jours. */
    days: positiveInt,
    /** Nombre de places récompensées. */
    top: positiveInt,
    /** Ce que l'on mesure, semaine après semaine. */
    themes: z.array(z.enum(RANKING_IDS)).min(1),
    rewards: z
      .array(
        z.strictObject({
          /** Cette ligne vaut jusqu'à ce rang compris. */
          toRank: positiveInt,
          boosts: nonNegativeInt,
          sugar: nonNegativeInt,
          bricks: nonNegativeInt,
          proteins: nonNegativeInt,
        }),
      )
      .min(1),
  }),
  /** Coffres de récompense : au-delà de ce nombre en attente, le plus ancien s'ouvre tout seul. */
  rewardChests: z.strictObject({ kept: positiveInt }),
  /** Un accélérateur retire ce temps-là au chantier ou à l'évolution en cours. */
  boost: z.strictObject({ minutes: positiveInt }),
  /**
   * La file de chantiers : derrière le chantier en cours, d'autres attendent, payés d'avance,
   * et démarrent tout seuls l'un après l'autre.
   */
  buildQueue: z.strictObject({ tier: positiveInt, size: positiveInt }),
  /** Les alliances : six bannières, des technologies communes, de l'entraide. */
  alliance: z.strictObject({
    tier: positiveInt,
    leader: z.strictObject({ voteAfterDays: nonNegativeInt }),
    chat: z.strictObject({
      maxLength: z.number().int().min(20).max(1000),
      perMinute: positiveInt,
      keepDays: positiveInt,
      hideAfterReports: positiveInt,
    }),
    /** Production en plus pour tout membre d'une alliance, en pourcentage. */
    memberBonusPercent: nonNegativeInt,
    /** La bannière la plus présente à cette distance recrute le joueur d'office. */
    nearCells: positiveInt,
    /** Durée pendant laquelle on change de bannière sans rien perdre. */
    freeHours: positiveInt,
    tech: z.strictObject({
      maxLevel: positiveInt,
      /** Points pour le premier niveau ; chaque niveau suivant en demande davantage. */
      needBase: positiveInt,
      needGrowthPercent: z.number().int().min(100),
      /** Ce que chaque membre simulé verse par jour. */
      memberPointsPerDay: positiveInt,
    }),
    techs: z.record(
      z.enum(ALLIANCE_TECH_IDS),
      z.strictObject({
        branch: z.enum(ALLIANCE_BRANCHES),
        /** Les statistiques touchées ; aucune pour les renforts, qui ont leur propre règle. */
        stats: z.array(z.enum(STAT_IDS)),
        percentPerLevel: z.number().int(),
      }),
    ),
    donation: z.strictObject({
      cost: CostSchema,
      points: positiveInt,
      /** Ce que rapporte un don à la technologie recommandée, en pourcentage. */
      recommendedPercent: z.number().int().min(100),
      perDay: positiveInt,
    }),
    /** Contribution à partir de laquelle on choisit la technologie recommandée. */
    officerPoints: positiveInt,
    benchHumans: positiveInt,
    help: z.strictObject({
      /** Demandes d'aide des autres membres : combien par jour, combien dès minuit, puis une toutes les N minutes. */
      perDay: positiveInt,
      start: nonNegativeInt,
      minutes: positiveInt,
      credits: positiveInt,
      points: positiveInt,
      /** Ce que l'aide des alliés retire au temps qu'il reste à un chantier, en pourcentage. */
      buildPercent: z.number().int().min(1).max(90),
    }),
    reinforcements: z.strictObject({
      /** Les alliés à cette distance viennent défendre. */
      cells: positiveInt,
      /** Part de sa garde que chaque allié envoie. */
      percent: z.number().int().min(1).max(100),
    }),
    gift: z.strictObject({
      sugar: nonNegativeInt,
      bricks: nonNegativeInt,
      proteins: nonNegativeInt,
      energy: nonNegativeInt,
      /** Le cadeau grossit avec le niveau de l'alliance. */
      levels: z.array(z.strictObject({ from: positiveInt, percent: positiveInt })).min(1),
    }),
    shop: z.strictObject({
      energy: z.strictObject({ price: positiveInt, amount: positiveInt }),
      ration: z.strictObject({ price: positiveInt, proteins: positiveInt }),
      shield: z.strictObject({ price: positiveInt, hours: positiveInt }),
      instant: z.strictObject({ price: positiveInt }),
    } satisfies Record<(typeof ALLIANCE_SHOP_IDS)[number], unknown>),
  }),
  /** Géométrie de la goutte, en unités de carte. Entiers uniquement. */
  world: z.strictObject({
    /** Nombre d'organismes dans une goutte. */
    organisms: positiveInt,
    /** Écart entre deux joueurs voisins. */
    playerSpacing: positiveInt,
    /** Côté des cases invisibles qui contiennent chacune au plus un lieu. */
    placeCell: positiveInt,
    placeChancePercent: z.number().int().min(1).max(100),
    sugarChancePercent: z.number().int().min(1).max(99),
    /** Un lieu plus proche que cela de la cellule est ignoré (il serait dessous). */
    minDistance: positiveInt,
    /** Nombre de cases regardées de chaque côté du joueur. */
    searchCells: positiveInt,
  }),
});

/**
 * L’aide que les Jonctions allongent : au plus haut rang, celui de la terre ferme compris, elle
 * reste sous le chantier entier.
 */
function helpStaysShort(balance: z.infer<typeof BalanceFields>): boolean {
  const top = balance.higherRanks.maxLevel + balance.apex.landRanks.levels - 1;
  return Object.values(balance.organelles).every(
    ({ effect }) =>
      effect.kind !== "embassy" ||
      balance.alliance.help.buildPercent + effect.helpPercentPerLevel * top < 100,
  );
}

/**
 * Une évolution à son plus haut niveau ne retire jamais tout : les réductions d'entretien se
 * multiplient (ADR 0093), et une seule qui retirerait tout rendrait les autres sans effet.
 */
function evolutionsKeepSome(balance: z.infer<typeof BalanceFields>): boolean {
  return Object.values(balance.evolutions).every(
    (evolution) => evolution.percentPerLevel * balance.research.maxLevel > -100,
  );
}

/**
 * Le second temps des rangs supérieurs commence au-delà du niveau maximum d'origine de chaque
 * organite, et au plus tard au plus haut rang.
 */
function lateRanksFit(balance: z.infer<typeof BalanceFields>): boolean {
  const late = balance.higherRanks.late;
  if (late === undefined) return true;
  const origin = Math.max(...Object.values(balance.organelles).map(({ maxLevel }) => maxLevel));
  return late.fromLevel > origin && late.fromLevel <= balance.higherRanks.maxLevel;
}

/** L'APEX demande un niveau que tous les organites peuvent atteindre. */
function apexReachable(balance: z.infer<typeof BalanceFields>): boolean {
  return balance.apex.allBuildingsLevel <= balance.higherRanks.maxLevel;
}

export const BalanceSchema = BalanceFields.refine(evolutionsKeepSome)
  .refine(helpStaysShort)
  .refine(lateRanksFit)
  .refine(troopRanksHold)
  .refine(apexReachable)
  .refine((balance) => gridIsFull(balance.mutations));
export type Balance = z.infer<typeof BalanceSchema>;
export type OrganelleData = z.infer<typeof OrganelleSchema>;
export type MutationData = z.infer<typeof MutationSchema>;
export type Cost = z.infer<typeof CostSchema>;
