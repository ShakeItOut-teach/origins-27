import { z } from "zod/mini";

export { enProfileName } from "./i18n/en/profile-name";
export { frProfileName } from "./i18n/fr/profile-name";
export type { ProfileNameTextKey } from "./i18n/fr/profile-name";

export const NAME_ANSWERS = [
  "done",
  "characters",
  "short",
  "long",
  "letters",
  "reserved",
  "latin",
  "insult",
  "taken",
  "tooSoon",
  "sanctioned",
  "locked",
] as const;
export type NameAnswer = (typeof NAME_ANSWERS)[number];

export const NameReadSchema = z.object({
  name: z.nullable(z.string().check(z.minLength(1))),
  nextAt: z.nullable(z.int().check(z.gte(0))),
  chosen: z.catch(z.optional(z.enum(NAME_ANSWERS)), undefined),
  withdrawn: z.catch(z.optional(z.boolean()), undefined),
});
export type NameRead = z.infer<typeof NameReadSchema>;
