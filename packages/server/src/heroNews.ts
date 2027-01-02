import { heroesToAnnounce, readHeroNews } from "@o27/core/hero-news";
import type { HeroNews } from "@o27/core/hero-news";
import { HERO_NEWS } from "@o27/data/hero-news";
import { isRecord } from "./db";
import { later } from "./notes";
import type { NoteDeps } from "./notes";
import type { OnWritten } from "./war";

function withoutDetails(name: string, error: unknown): Error {
  const code = isRecord(error) && typeof error.code === "string" ? ` (${error.code})` : "";
  return new Error(`Annonces des héros, ${name} en panne${code}`);
}

export function announceHeroes(deps: NoteDeps & { readonly seasonId: number }): OnWritten {
  const log = (error: unknown): void => {
    deps.log(withoutDetails("annoncer_heros", error));
  };
  return (playerId, before, after) => {
    try {
      const heroes = heroesToAnnounce(before, after);
      if (heroes.length === 0) return;
      later({ ...deps, log }, "annoncer_heros", {
        p_joueur: playerId,
        p_saison: deps.seasonId,
        p_heros: heroes,
        p_garder_minutes: HERO_NEWS.keepMinutes,
        p_purger: HERO_NEWS.purge,
      });
    } catch (error) {
      log(error);
    }
  };
}

export async function heroNewsOf(
  { db, log }: Pick<NoteDeps, "db" | "log">,
  season: number,
  world: number,
): Promise<readonly HeroNews[]> {
  try {
    const { data, error } = await db.rpc("lire_annonces_heros", {
      p_saison: season,
      p_monde: world,
      p_minutes: HERO_NEWS.keepMinutes,
      p_limite: HERO_NEWS.read,
    });
    if (error === null) return readHeroNews(data);
    log(withoutDetails("lire_annonces_heros", error));
  } catch (error) {
    log(withoutDetails("lire_annonces_heros", error));
  }
  return [];
}
