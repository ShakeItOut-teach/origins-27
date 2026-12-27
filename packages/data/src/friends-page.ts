import { z } from "zod/mini";
import { FriendCodeSchema } from "./friends";

export { enFriendsPage } from "./i18n/en/friends-page";
export { frFriendsPage } from "./i18n/fr/friends-page";
export type { FriendsPageTextKey } from "./i18n/fr/friends-page";

const CountSchema = z.int().check(z.gte(0));
const NumberSchema = z.int().check(z.gte(1));
const FaceSchema = z.object({
  name: z.catch(z.nullable(z.string().check(z.minLength(1))), null),
  portrait: z.unknown(),
  hue: z.catch(z.optional(CountSchema.check(z.lte(359))), undefined),
});

const FriendReadSchema = z.extend(FaceSchema, {
  id: NumberSchema,
  slot: z.catch(z.optional(CountSchema), undefined),
  zone: z.catch(z.optional(CountSchema), undefined),
  counted: z.catch(z.optional(z.boolean()), undefined),
  thisSeason: z.catch(z.optional(z.boolean()), undefined),
  host: z.catch(z.optional(z.boolean()), undefined),
});
export type FriendRead = z.infer<typeof FriendReadSchema>;

const FriendNewsReadSchema = z.object({
  id: NumberSchema,
  kind: z.enum(["arrived", "counted", "ended", "befriended"]),
  name: z.catch(z.nullable(z.string().check(z.minLength(1))), null),
  seen: z.catch(z.boolean(), true),
});
export type FriendNewsRead = z.infer<typeof FriendNewsReadSchema>;

const FriendRequestReadSchema = z.extend(FaceSchema, {
  slot: CountSchema,
  zone: z.catch(z.optional(CountSchema), undefined),
});
export type FriendRequestRead = z.infer<typeof FriendRequestReadSchema>;

function readable<T>(schema: z.ZodMiniType<T>) {
  return z.pipe(
    z.array(z.unknown()),
    z.transform((rows): T[] =>
      rows.flatMap((row) => {
        const read = schema.safeParse(row);
        return read.success ? [read.data] : [];
      }),
    ),
  );
}

export const FriendsPageReadSchema = z.object({
  code: FriendCodeSchema,
  counted: CountSchema,
  paid: z.catch(CountSchema, 0),
  chests: CountSchema,
  friends: readable(FriendReadSchema),
  news: readable(FriendNewsReadSchema),
  requests: z.catch(z.nullable(readable(FriendRequestReadSchema)), null),
  sent: z.catch(z.nullable(z.array(CountSchema)), null),
});
export type FriendsPageRead = z.infer<typeof FriendsPageReadSchema>;

export const FriendAskedReadSchema = z.object({
  asked: z.enum(["sent", "friend", "full", "theyAreFull", "tooYoung", "limit", "nobody", "locked"]),
});
export type FriendAsked = z.infer<typeof FriendAskedReadSchema>["asked"];

export const FriendAnsweredReadSchema = z.object({
  answered: z.enum(["friend", "refused", "full", "theyAreFull", "none", "locked"]),
});
export type FriendAnswered = z.infer<typeof FriendAnsweredReadSchema>["answered"];

const HostSchema = z.extend(FaceSchema, {
  slot: z.catch(z.optional(z.nullable(CountSchema)), undefined),
  otherOcean: z.catch(z.optional(z.literal(true)), undefined),
});
export const FriendHostReadSchema = z.object({ host: z.nullable(HostSchema) });
export type FriendHostRead = z.infer<typeof HostSchema>;
