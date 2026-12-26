import { z } from "zod";
import { FriendCodeSchema } from "./friends";

export { enFriendsPage } from "./i18n/en/friends-page";
export { frFriendsPage } from "./i18n/fr/friends-page";
export type { FriendsPageTextKey } from "./i18n/fr/friends-page";

const CountSchema = z.number().int().min(0);
const NumberSchema = z.number().int().min(1);
const FaceSchema = z.object({
  name: z.string().min(1).nullable().catch(null),
  portrait: z.unknown(),
  hue: CountSchema.max(359).optional().catch(undefined),
});

const FriendReadSchema = FaceSchema.extend({
  id: NumberSchema,
  slot: CountSchema.optional().catch(undefined),
  zone: CountSchema.optional().catch(undefined),
  counted: z.boolean().optional().catch(undefined),
  thisSeason: z.boolean().optional().catch(undefined),
  host: z.boolean().optional().catch(undefined),
});
export type FriendRead = z.infer<typeof FriendReadSchema>;

const FriendNewsReadSchema = z.object({
  id: NumberSchema,
  kind: z.enum(["arrived", "counted", "ended"]),
  name: z.string().min(1).nullable().catch(null),
  seen: z.boolean().catch(true),
});
export type FriendNewsRead = z.infer<typeof FriendNewsReadSchema>;

function readable<T>(schema: z.ZodType<T>) {
  return z.array(z.unknown()).transform((rows): T[] =>
    rows.flatMap((row) => {
      const read = schema.safeParse(row);
      return read.success ? [read.data] : [];
    }),
  );
}

export const FriendsPageReadSchema = z.object({
  code: FriendCodeSchema,
  counted: CountSchema,
  paid: CountSchema.catch(0),
  chests: CountSchema,
  friends: readable(FriendReadSchema),
  news: readable(FriendNewsReadSchema),
});
export type FriendsPageRead = z.infer<typeof FriendsPageReadSchema>;

export const FriendHostReadSchema = z.object({ host: FaceSchema.nullable() });
export type FriendHostRead = z.infer<typeof FaceSchema>;
