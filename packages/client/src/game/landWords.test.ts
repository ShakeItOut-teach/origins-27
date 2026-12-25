/**
 * Un APEX reste sur la même carte, mais tout ce qui lui parle d'un événement prend son nom de
 * terre : rapports, coffre, garde affaiblie, Gazette (ADR 0115, décision 5).
 */
import { createPlayer } from "@o27/core";
import type { GazetteNews, PlayerState, Report, RewardChest } from "@o27/core";
import type { TextKey } from "@o27/data";
import { describe, expect, it } from "vitest";
import { foeName } from "./battleReport";
import { newsText } from "./gazetteText";
import { reportHead } from "./reportFacts";
import { reportTitle, rivalOrUnknown } from "./reportText";
import { weakenedKey } from "./rivalGuard";
import { chestName } from "./stock";
import { translate } from "./text";

const fr = (key: TextKey): string => translate("fr", key);
const sea: PlayerState = createPlayer(3, 0, 10_000);
const land: PlayerState = { ...sea, apex: { endsAt: 5_000, place: 2 } };

function report(kind: Report["kind"], won: boolean, who: string): Report {
  return { at: 9_000, kind, won, who, sugar: 0, bricks: 0, proteins: 0, lost: 0, troops: 0 };
}

describe("les mots de la terre ferme, hors de la carte (ADR 0115)", () => {
  it("le rapport d'une frappe et d'une chasse au grand prédateur", () => {
    expect(reportTitle("fr", sea, report("leviathan", false, "e:1"))).toBe(
      fr("reports.leviathan.lost"),
    );
    expect(reportTitle("fr", land, report("leviathan", false, "e:1"))).toBe(
      "Le grand prédateur a frappé votre cellule",
    );
    expect(reportTitle("fr", land, report("leviathan", true, "e:1"))).toBe(
      "Frappe du grand prédateur repoussée",
    );
    expect(reportTitle("fr", land, report("hunt", true, "e:1"))).toBe("Grand prédateur vaincu");
    // Une chasse ordinaire n'a pas de mot de terre.
    expect(reportTitle("fr", land, report("hunt", true, "h:1"))).toBe(fr("reports.hunt.won"));
  });

  it("le nom d'en face d'une frappe et d'une chasse au grand prédateur", () => {
    for (const shown of [report("leviathan", true, "e:1"), report("hunt", true, "e:1")]) {
      expect(foeName("fr", land, shown)).toBe("Grand prédateur");
      expect(reportHead("fr", land, shown).parts.at(-1)).toEqual({ name: "Grand prédateur" });
      expect(foeName("fr", sea, shown)).toBe("Léviathan");
      expect(foeName("en", sea, shown)).toBe("Leviathan");
      expect(reportHead("fr", sea, shown).parts.at(-1)).toEqual({ name: "Léviathan" });
    }
  });

  it("le coffre gagné contre lui", () => {
    const chest: RewardChest = {
      kind: "leviathan",
      at: 0,
      level: 0,
      sugar: 0,
      bricks: 0,
      proteins: 0,
      energy: 0,
      boosts: 0,
    };
    expect(chestName(chest, fr, false)).toBe("Coffre du Léviathan");
    expect(chestName(chest, fr, true)).toBe("Coffre du grand prédateur");
    expect(chestName({ ...chest, kind: "quest" }, fr, true)).toBe(fr("chest.kind.quest"));
  });

  it("la garde d'un rival affaiblie", () => {
    expect(weakenedKey(sea)).toBe("state.weakened");
    expect(fr(weakenedKey(land))).toBe("Affaibli par les cendres");
  });

  it("la Gazette : l'APEX lit ses nouvelles depuis la terre ferme", () => {
    const news: GazetteNews = { kind: "event", event: "eruption", zone: 2 };
    const zone = fr("zone.2.name");
    expect(newsText("fr", news, false)).toBe(fr("news.event.eruption").replace("{zone}", zone));
    expect(newsText("fr", news, true)).toBe(`Un volcan s’éveille\u00A0: ${zone}`);
    expect(newsText("en", { ...news, event: "bloom" }, true)).toBe(
      `The meadow blooms: ${translate("en", "zone.2.name")}`,
    );
  });
});

describe("un adversaire dont la vitrine a disparu", () => {
  it("il ouvre la phrase avec une majuscule, et n'en prend pas au milieu", () => {
    expect(reportTitle("fr", sea, report("defense", false, "o:503"))).toBe("Un rival vous a pillé");
    expect(reportTitle("en", sea, report("defense", false, "o:503"))).toBe("A rival looted you");
    expect(reportTitle("fr", sea, report("raid", true, "o:503"))).toBe(
      "Attaque réussie contre un rival",
    );
    expect(reportTitle("fr", sea, report("escort", false, "o:503"))).toBe(
      "Un rival a été pillé malgré vos renforts",
    );
  });

  it("seul, il garde sa majuscule, sur la ligne comme dans le rapport ouvert", () => {
    for (const [lang, name] of [
      ["fr", "Un rival"],
      ["en", "A rival"],
    ] as const) {
      const shown = report("raid", true, "o:503");
      expect(reportHead(lang, sea, shown).parts.at(-1)).toEqual({ name });
      expect(foeName(lang, sea, shown)).toBe(name);
      expect(rivalOrUnknown(lang, sea, "o:503", "alone")).toBe(name);
    }
  });
});
