import { describe, expect, it } from "vitest";
import { declared } from "../game/sheetRules";
import { readSheet } from "../game/tokenSheet.fixture";

const APP = "../theme/app.css";
const NAMES = [
  [APP, ".sheet-head h2"],
  [APP, ".rank-name"],
  [APP, ".note p"],
  [APP, ".gazette-headline"],
  [APP, ".gazette-briefs"],
  [APP, ".gazette-top span"],
  [APP, ".gazette-columns strong"],
  ["../ui/AttackBand.css", ".attack-facts dd"],
  ["../ui/BattleFacing.css", ".battle-camp-name"],
  ["../ui/BattleSheet.css", ".battle-head h2"],
  ["../ui/BattleSheet.css", ".battle-foe"],
  ["../ui/ChatLine.css", ".chat-hidden li span"],
  ["../ui/ClosedSeason.css", ".closing-name"],
  ["../ui/CutTable.css", ".cut-row-name"],
  ["../ui/FeedsPanel.css", ".journal-head strong"],
  ["../ui/FeedsPanel.css", ".journal-detail"],
  ["../ui/FriendsTab.css", ".friends-name"],
  ["../ui/GazetteApexes.css", ".apex-journal-who"],
  ["../ui/HallOfFame.css", ".fame-name"],
  ["../ui/InvitedBy.css", ".invited-by p"],
  ["../ui/Journal.css", ".story-row-title .fact-name"],
  ["../ui/NameHead.css", ".name-own"],
  ["../ui/NoteHead.css", ".note-head h2"],
  ["../ui/PoliticsPanel.css", ".politics-name"],
  ["../ui/PoliticsPanel.css", ".politics p"],
  ["../ui/Tournament.css", ".tournament-name"],
  ["../ui/Tournament.css", ".tournament-side figcaption"],
] as const;

const wrap = (css: string, selector: string): string | null => {
  for (const [, heads = "", body = ""] of css.matchAll(/([^{}]+)\{([^{}]*)\}/g))
    if (heads.split(",").some((head) => head.trim().endsWith(selector)))
      if (body.includes("overflow-wrap: anywhere")) return "anywhere";
  return null;
};

describe("un nom choisi, partout où il s'écrit", () => {
  it.each(NAMES)("%s %s : seize lettres larges passent à la ligne", (sheet, selector) => {
    expect(wrap(readSheet(sheet), selector)).toBe("anywhere");
  });

  it("au podium et au tournoi, un nom de joueur n'est plus en italique", () => {
    const closing = readSheet("../ui/ClosedSeason.css");
    const side = readSheet("../ui/Tournament.css");
    expect(declared(closing, ".species-name.closing-name", "font-style")).toBe("normal");
    expect(declared(side, ".tournament-side figcaption", "font-style")).toBeNull();
  });

  it("à l'annonce d'une attaque, le libellé ne se coupe pas : seul le nom passe à la ligne", () => {
    expect(wrap(readSheet("../ui/AttackBand.css"), ".attack-facts dt")).toBeNull();
  });

  it("au vote, le nom garde sa ligne : la voix et le bouton passent dessous", () => {
    const vote = readSheet("../ui/PoliticsPanel.css");
    expect(declared(vote, ".politics-row", "flex-wrap")).toBe("wrap");
    expect(declared(vote, ".politics-row .politics-name", "flex")).toBe("1 1 auto");
    expect(declared(vote, ".politics-name .badge", "flex")).toBe("none");
    expect(declared(vote, ".politics-name .badge", "overflow-wrap")).toBe("normal");
  });
});
