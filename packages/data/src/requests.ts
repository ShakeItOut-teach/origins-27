import { z } from "zod/mini";
import { BALANCE } from "./balance";
import { FriendCodeSchema } from "./friends";
import { PLAYER_NAME_REQUEST_MAX } from "./player-name";

const RowNumberSchema = z.int().check(z.positive(), z.lte(Number.MAX_SAFE_INTEGER));

/**
 * Une demande à la discussion d'alliance : écrire (`texte`), signaler un message (`signaler`),
 * masquer son auteur (`masquer`, l'identifiant d'un de ses messages), ne plus masquer la place
 * d'un joueur (`demasquer`), retirer son propre message (`retirer`), ou rien pour lire. La longueur exacte est jugée par le serveur, après nettoyage.
 */
export const ChatRequestSchema = z.union([
  z.strictObject({ texte: z.string().check(z.maxLength(4000)) }),
  z.strictObject({ signaler: RowNumberSchema }),
  z.strictObject({ masquer: RowNumberSchema }),
  z.strictObject({ demasquer: z.int().check(z.gte(0), z.lte(100_000)) }),
  z.strictObject({ retirer: RowNumberSchema }),
  z.strictObject({}),
]);
export type ChatRequest = z.infer<typeof ChatRequestSchema>;

const { organisms, guests } = BALANCE.world;
const SlotSchema = z.int().check(z.gte(0), z.lt(organisms + guests));

export const FriendsRequestSchema = z.union([
  z.strictObject({ regarder: FriendCodeSchema }),
  z.strictObject({ finir: RowNumberSchema }),
  z.strictObject({ vues: RowNumberSchema }),
  z.strictObject({ compris: RowNumberSchema }),
  z.strictObject({ demander: SlotSchema }),
  z.strictObject({ repondre: SlotSchema, accepte: z.boolean() }),
  z.strictObject({}),
]);
export type FriendsRequest = z.infer<typeof FriendsRequestSchema>;

const NameTextSchema = z.string().check(z.maxLength(PLAYER_NAME_REQUEST_MAX));

export const NameRequestSchema = z.union([
  z.strictObject({ choisir: NameTextSchema }),
  z.strictObject({
    signaler: z.strictObject({ place: SlotSchema, nom: NameTextSchema.check(z.minLength(1)) }),
  }),
  z.strictObject({}),
]);
export type NameRequest = z.infer<typeof NameRequestSchema>;

/** Les sortes d'appareil que la mesure d'audience distingue. */
export const DEVICE_KINDS = ["phone", "tablet", "desktop"] as const;
export type DeviceKind = (typeof DEVICE_KINDS)[number];

/**
 * Ce que l'appareil dit de lui à chaque visite. Rien de personnel : la langue, la sorte
 * d'appareil, si le jeu est installé, et le mot court du lien par lequel le joueur est arrivé.
 */
export const VisitInfoSchema = z.strictObject({
  lang: z.enum(["fr", "en"]),
  device: z.enum(DEVICE_KINDS),
  installed: z.boolean(),
  source: z.nullable(z.string().check(z.regex(/^[a-z0-9-]{1,24}$/))),
});
export type VisitInfo = z.infer<typeof VisitInfoSchema>;

/** Longueur maximale d'un avis. */
export const FEEDBACK_MAX_LENGTH = 1000;
/** Nombre d'avis qu'un joueur peut envoyer par jour. */
export const FEEDBACK_PER_DAY = 5;

/** Un avis de joueur : une note de 1 à 5, quelques mots, ou les deux. */
export const FeedbackSchema = z
  .strictObject({
    rating: z.nullable(z.int().check(z.gte(1), z.lte(5))),
    text: z.string().check(z.trim(), z.maxLength(FEEDBACK_MAX_LENGTH)),
    lang: z.enum(["fr", "en"]),
  })
  .check(z.refine((value) => value.rating !== null || value.text.length > 0));
export type Feedback = z.infer<typeof FeedbackSchema>;
