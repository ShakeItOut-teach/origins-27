/**
 * Les événements de zone et la crise de saison : leurs schémas et leurs chiffres, à part de
 * `schema.ts` et de `balance.ts`, qui les reprennent sous `events` et `crisis`. Tout
 * changement de chiffre se note dans docs/equilibrage/journal.md.
 */
import { z } from "zod/mini";
import { CRISIS_KINDS, GENE_FAMILIES } from "./ids";

const positiveInt = z.int().check(z.positive());
const nonNegativeInt = z.int().check(z.nonnegative());

/**
 * Les événements de zone. L'océan est découpé en grands quartiers ; à chaque cycle, chacun
 * a une chance de voir naître un événement, le même pour tous les joueurs.
 */
export const EventsSchema = z.strictObject({
  tier: positiveInt,
  /** Côté d'un quartier, en cases. */
  district: positiveInt,
  epochHours: positiveInt,
  chancePercent: z.int().check(z.gte(1), z.lte(100)),
  /** Éruption hydrothermale : des gisements très riches autour d'une cheminée. */
  eruption: z.strictObject({
    weight: positiveInt,
    hours: positiveInt,
    radius: positiveInt,
    deposits: z.int().check(z.gte(1), z.lte(9)),
    /** Richesse de ses gisements, en pourcentage d'un gisement ordinaire. */
    loadPercent: positiveInt,
  }),
  /** Efflorescence : des gisements qui ne se vident pas, et une récolte plus généreuse. */
  bloom: z.strictObject({
    weight: positiveInt,
    hours: positiveInt,
    radius: positiveInt,
    deposits: z.int().check(z.gte(1), z.lte(9)),
    /** Supplément de récolte dans toute la zone, en pourcentage. */
    gatherPercent: positiveInt,
  }),
  /** Léviathan : il frappe les cellules à sa portée ; le vaincre rapporte beaucoup. */
  leviathan: z.strictObject({
    weight: positiveInt,
    hours: positiveInt,
    radius: positiveInt,
    strikeHours: positiveInt,
    /** Force de ses frappes, en pourcentage de sa force au combat. */
    strikePercent: positiveInt,
    /** Part des cellules filles et des réserves qu'une frappe emporte. */
    lossPercent: z.int().check(z.gte(1), z.lte(50)),
    power: z.strictObject({ base: positiveInt, perDay: nonNegativeInt }),
    proteins: positiveInt,
    /** Énergie dépensée pour l'affronter, et énergie rendue par la victoire. */
    energy: positiveInt,
    energyGain: nonNegativeInt,
    /** Accélérateurs gagnés en le vainquant. */
    boosts: nonNegativeInt,
  }),
  /** Zone anoxique : production réduite, gardes affaiblis. Les deux pourcentages sont négatifs. */
  anoxia: z.strictObject({
    weight: positiveInt,
    hours: positiveInt,
    radius: positiveInt,
    productionPercent: z.int().check(z.gte(-90), z.lte(-1)),
    guardPercent: z.int().check(z.gte(-90), z.lte(-1)),
  }),
  /**
   * La terre ferme (ADR 0115, décision 5) : pour une lignée sortie des eaux, ce que rapporte un
   * événement qui la touche, en pourcentage de ce qu'il rapporte sous la mer. Il double les
   * gisements nés d'un événement, le supplément d'une efflorescence et les protéines du
   * Léviathan ; jamais les gênes (frappes, zone anoxique), ni l'énergie ou le boost rendus.
   */
  land: z.strictObject({ gainPercent: z.int().check(z.gte(101), z.lte(400)) }),
});

/** La crise de saison : annoncée, puis subie par tout l'océan pendant quelques jours. */
export const CrisisSchema = z.strictObject({
  tier: positiveInt,
  /** Jour de saison où elle commence, sa durée, et combien de jours avant elle est annoncée. */
  day: positiveInt,
  days: positiveInt,
  warningDays: positiveInt,
  /** Ce que perd le premier du classement, en pourcentage de production. */
  maxMalusPercent: z.int().check(z.gte(1), z.lte(90)),
  /** À partir de cette place (en millièmes du classement), on ne perd plus : on gagne. */
  spareFromPermille: z.int().check(z.gte(1), z.lte(1000)),
  bonusPercent: nonNegativeInt,
  /** Nombre de gènes de la bonne famille qui divisent le malus par deux. */
  adaptedGenes: positiveInt,
  kinds: z.record(z.enum(CRISIS_KINDS), z.strictObject({ family: z.enum(GENE_FAMILIES) })),
});

export const EVENTS = {
  tier: 9,
  district: 24,
  epochHours: 12,
  chancePercent: 14,
  eruption: { weight: 30, hours: 48, radius: 6, deposits: 5, loadPercent: 300 },
  bloom: { weight: 30, hours: 48, radius: 10, deposits: 6, gatherPercent: 50 },
  leviathan: {
    weight: 20,
    hours: 36,
    radius: 12,
    strikeHours: 6,
    strikePercent: 50,
    lossPercent: 10,
    power: { base: 400, perDay: 30 },
    proteins: 400,
    energy: 6,
    energyGain: 10,
    boosts: 1,
  },
  anoxia: { weight: 20, hours: 16, radius: 9, productionPercent: -30, guardPercent: -30 },
  /** « on peut faire un x2 sur les évènements sur la terre ferme » (le propriétaire, ADR 0115). */
  land: { gainPercent: 200 },
} satisfies z.input<typeof EventsSchema>;

export const CRISIS = {
  tier: 11,
  day: 19,
  days: 1,
  warningDays: 2,
  maxMalusPercent: 25,
  spareFromPermille: 700,
  bonusPercent: 10,
  adaptedGenes: 2,
  kinds: {
    glaciation: { family: "resilience" },
    anoxia: { family: "metabolism" },
    meteor: { family: "mobility" },
  },
} satisfies z.input<typeof CrisisSchema>;
