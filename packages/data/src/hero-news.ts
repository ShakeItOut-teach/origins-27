import { z } from "zod/mini";

export { frHeroNews } from "./i18n/fr/hero-news";
export type { HeroNewsTextKey } from "./i18n/fr/hero-news";
export { enHeroNews } from "./i18n/en/hero-news";

const HeroNewsRulesSchema = z.strictObject({
  keepMinutes: z.int().check(z.positive(), z.lte(60)),
  lines: z.int().check(z.positive(), z.lte(5)),
  read: z.int().check(z.positive(), z.lte(200)),
  purge: z.int().check(z.positive(), z.lte(1000)),
});

export const HERO_NEWS = HeroNewsRulesSchema.parse({
  keepMinutes: 10,
  lines: 3,
  read: 50,
  purge: 100,
});
