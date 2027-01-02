import { HERO_IDS } from "@o27/data";
import type { HeroId } from "@o27/data";
import { HERO_NEWS } from "@o27/data/hero-news";
import { describe, expect, it } from "vitest";
import { freshHeroNews, heroesToAnnounce, readHeroNews } from "./hero-news";
import type { HeroNews } from "./hero-news";
import { createPlayer, deserializeState, newHeroes, serializeState } from "./index";
import type { PlayerState } from "./index";

const T0 = 1_800_000_000_000;
const OWN = { level: 1, stars: 0, experience: 0 };
const KEEP = HERO_NEWS.keepMinutes * 60_000;

function owning(...heroes: readonly HeroId[]): PlayerState {
  const born = createPlayer(7, T0, T0, { worldSeed: 27, slot: 4 });
  return {
    ...born,
    heroes: { ...newHeroes(), owned: Object.fromEntries(heroes.map((id) => [id, OWN])) },
  };
}

describe("un héros est-il à annoncer ?", () => {
  it.each<[string, readonly HeroId[], readonly HeroId[], readonly HeroId[]]>([
    ["le premier Légendaire", ["heros-limule"], ["heros-mosasaure"], ["heros-mosasaure"]],
    ["le deuxième Légendaire", ["heros-liopleurodon"], ["heros-mosasaure"], []],
    ["un Mythique", [], ["heros-megalodon"], ["heros-megalodon"]],
    [
      "un Mythique après un Légendaire",
      ["heros-mosasaure"],
      ["heros-megalodon"],
      ["heros-megalodon"],
    ],
    [
      "le premier Légendaire après un Mythique",
      ["heros-megalodon"],
      ["heros-mosasaure"],
      ["heros-mosasaure"],
    ],
    [
      "un Mythique et le premier Légendaire ensemble",
      [],
      ["heros-megalodon", "heros-mosasaure"],
      ["heros-mosasaure", "heros-megalodon"],
    ],
    [
      "deux Légendaires ensemble",
      [],
      ["heros-mosasaure", "heros-liopleurodon"],
      ["heros-liopleurodon"],
    ],
    ["un Épique", [], ["heros-basilosaurus"], []],
    ["rien de neuf", ["heros-mosasaure", "heros-megalodon"], [], []],
  ])("%s", (_, before, gained, expected) => {
    expect(heroesToAnnounce(owning(...before), owning(...before, ...gained))).toEqual(expected);
  });

  it("une étoile, un niveau ou un héros dévoré ne s'annoncent pas", () => {
    const before = owning("heros-mosasaure", "heros-megalodon");
    const owned = {
      "heros-mosasaure": { level: 30, stars: 4, experience: 0 },
      "heros-megalodon": { level: 1, stars: 0, experience: 0 },
    };
    const after = { ...before, heroes: { ...before.heroes, owned } };
    expect(heroesToAnnounce(before, after)).toEqual([]);
  });

  it("des héros gagnés un par un : un seul Légendaire, et chaque Mythique une fois", () => {
    const told: HeroId[] = [];
    let held: PlayerState = owning();
    for (let count = 1; count <= HERO_IDS.length; count++) {
      const next = owning(...HERO_IDS.slice(0, count));
      told.push(...heroesToAnnounce(held, next));
      told.push(...heroesToAnnounce(next, deserializeState(serializeState(next))));
      held = next;
    }
    expect(told).toEqual(["heros-liopleurodon", "heros-megalodon"]);
  });
});

describe("les annonces relues", () => {
  const good: HeroNews = { name: "Glycomonas originis", hero: "heros-mosasaure", at: T0 };

  it("garde le nom, le héros et l'heure, et rien d'autre", () => {
    expect(readHeroNews([{ ...good, slot: 4, player: "secret", level: 9 }])).toEqual([good]);
    expect(readHeroNews([{ ...good, at: String(T0) }])).toEqual([good]);
  });

  it.each([
    ["sans nom", { ...good, name: "" }],
    ["un nom trop long", { ...good, name: "a".repeat(61) }],
    ["un héros inconnu", { ...good, hero: "heros-kraken" }],
    ["un héros qui ne s'annonce pas", { ...good, hero: "heros-limule" }],
    ["sans heure", { ...good, at: null }],
    ["une heure abîmée", { ...good, at: -1 }],
    ["autre chose", "x"],
  ])("%s : écarté", (_, raw) => {
    expect(readHeroNews([raw, good])).toEqual([good]);
  });

  it("ce qui n'est pas une liste ne donne rien, et la liste est bornée", () => {
    expect(readHeroNews(null)).toEqual([]);
    expect(readHeroNews({ 0: good })).toEqual([]);
    expect(readHeroNews(Array.from({ length: 500 }, () => good))).toHaveLength(HERO_NEWS.read);
  });

  it("les dix dernières minutes seulement, la plus ancienne en tête", () => {
    const at = (ago: number): HeroNews => ({ ...good, at: T0 - ago });
    const list = [at(0), at(KEEP), at(KEEP - 1), at(-5000)];
    expect(freshHeroNews(list, T0)).toEqual([at(KEEP - 1), at(0), at(-5000)]);
  });
});
