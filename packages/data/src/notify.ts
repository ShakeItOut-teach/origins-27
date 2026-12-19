/**
 * Les notifications sur le téléphone (QV-20, ADR 0083) : les sortes que le joueur choisit, et
 * les chiffres que le moteur, le serveur et la base partagent.
 */
import { z } from "zod";
import type { UiElementId } from "./ids";

/** Les sortes de notification, dans l'ordre où le joueur les voit. */
export const NOTIFY_KINDS = ["attack", "shield", "build", "crisis"] as const;
export type NotifyKind = (typeof NOTIFY_KINDS)[number];

/**
 * L'élément d'interface qui ouvre chaque sorte : tant que la table de déblocage ne l'a pas
 * ouvert, la sorte n'existe ni à l'écran ni dans ce que le serveur prévoit.
 */
export const NOTIFY_UNLOCK: Readonly<Record<NotifyKind, UiElementId>> = {
  attack: "rivals",
  shield: "protections",
  build: "constructionTimer",
  // La crise de saison, prévenue quand elle commence (RD-02) : avec la crise à l'écran.
  crisis: "crisis",
};

export const NOTIFY = z
  .strictObject({
    /** Le bouclier qui tombe est annoncé ce nombre de minutes avant. */
    shieldLeadMinutes: z
      .number()
      .int()
      .min(1)
      .max(24 * 60),
    /**
     * Les attaques de rivaux simulés annoncées d'avance, au plus : la prochaine et celles qui
     * suivront si le joueur ne revient pas. La base n'en accepte pas plus de 3
     * (`prevoir_notifications`).
     */
    attacksAhead: z.number().int().min(1).max(3),
    /** Au plus ce nombre de notifications par lot de la fonction `pousser`. */
    batch: z.number().int().min(1).max(500),
    /**
     * Un lot plein en appelle un autre, jusqu'à ce nombre de lots par passage : le débit suit
     * la file (au plus `batch × rounds` notifications par minute).
     */
    rounds: z.number().int().min(1).max(50),
    /** Après ce temps, un passage ne commence plus de lot (la tâche attend 60 s au plus). */
    roundsBudgetMs: z.number().int().min(1000).max(40_000),
    /** Au plus ce nombre d'appels de `pousser` par minute pour tout le jeu (règle B-08). */
    pushCallsMax: z.number().int().min(1).max(60),
    /** Une notification en retard de plus de ces minutes (panne) ne part plus : elle s'efface. */
    lateMinutes: z
      .number()
      .int()
      .min(1)
      .max(24 * 60),
    /** Le service d'envoi garde le message ce temps au plus si le téléphone est éteint. */
    ttlSeconds: z
      .number()
      .int()
      .min(60)
      .max(24 * 3600),
    /** Une visite compte « après une notification » dans ce nombre de minutes. */
    visitWindowMinutes: z
      .number()
      .int()
      .min(1)
      .max(24 * 60),
    /** Au plus ce nombre d'appareils abonnés par joueur ; au-delà, le plus ancien part. */
    devicesMax: z.number().int().min(1).max(50),
    /** Un abonnement d'un joueur qui n'est pas venu depuis ces jours s'efface. */
    idleDays: z.number().int().min(1).max(365),
    /** Les totaux par jour s'effacent après ces jours. */
    statsKeepDays: z.number().int().min(1).max(365),
    /** Le temps maximal d'un envoi au service d'un navigateur (règle B-15). */
    sendTimeoutMs: z.number().int().min(1000).max(30_000),
  })
  .parse({
    shieldLeadMinutes: 60,
    attacksAhead: 3,
    batch: 100,
    rounds: 10,
    roundsBudgetMs: 30_000,
    pushCallsMax: 6,
    lateMinutes: 30,
    ttlSeconds: 3600,
    visitWindowMinutes: 60,
    devicesMax: 5,
    idleDays: 60,
    statsKeepDays: 90,
    sendTimeoutMs: 10_000,
  });

/**
 * Les services d'envoi des navigateurs. Le serveur n'envoie qu'à une adresse en `https` dont le
 * nom finit par l'un de ceux-là : jamais vers une adresse choisie par un joueur.
 */
export const PUSH_HOSTS = [
  "fcm.googleapis.com",
  "push.apple.com",
  "push.services.mozilla.com",
  "notify.windows.com",
] as const;
