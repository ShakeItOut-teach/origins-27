import {
  BOOST_GESTURES,
  DONATION_GESTURES,
  SPLICING_GESTURES,
  FIGURE_IDS,
  AUTO_BACK_GESTURES,
  FIRST_HOUR_GESTURES,
  FIRST_RAID_GESTURES,
  OTHER_QUEST_GESTURE,
  QUEST_GESTURES,
  FRIEND_ARRIVAL_GESTURES,
  FRIEND_CHEST_GESTURES,
  FRIEND_ASK_GESTURES,
  FRIEND_LINK_GESTURES,
  FRIEND_RAIDED_GESTURE,
  GESTURES,
  MARCH_GESTURES,
  OUTLINE_IDS,
  PLAIN_PORTRAIT,
  PLAYER_NAME_GESTURES,
  SORTIE_GESTURES,
  WATER_IDS,
  en,
  fr,
  portraitGestures,
} from "@o27/data";
import { enGuard, frGuard } from "@o27/data/guard";
import type { GuardTextKey } from "@o27/data/guard";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it } from "vitest";
import { GestureStatsList } from "../ui/GestureStats";
import { readGestures } from "./gesture-stats";
import { guardScreenText } from "./guardText";
import { setScience, translate } from "./text";
import type { Lang } from "./text";

const GUARD_KEYS = Object.keys(frGuard) as readonly GuardTextKey[];
const RAW_KEY =
  /\b(?:gesture|stats|cheat|tab|rub|tuto|faq|portrait|pigment|hero|lineage)\.[A-Za-z]/;

const portraitChoices = [
  ...FIGURE_IDS.map((figure) => ({ ...PLAIN_PORTRAIT, figure })),
  ...WATER_IDS.map((water) => ({ ...PLAIN_PORTRAIT, water })),
  ...OUTLINE_IDS.map((outline) => ({ ...PLAIN_PORTRAIT, outline })),
];

const COUNTED: readonly string[] = [
  ...new Set([
    ...GESTURES,
    ...SORTIE_GESTURES,
    ...Object.values(MARCH_GESTURES),
    ...DONATION_GESTURES,
    ...SPLICING_GESTURES,
    ...BOOST_GESTURES,
    ...FIRST_RAID_GESTURES,
    ...Object.values(QUEST_GESTURES),
    OTHER_QUEST_GESTURE,
    ...FIRST_HOUR_GESTURES,
    ...AUTO_BACK_GESTURES,
    ...Object.values(FRIEND_ARRIVAL_GESTURES),
    ...FRIEND_CHEST_GESTURES,
    ...FRIEND_LINK_GESTURES,
    ...FRIEND_ASK_GESTURES,
    ...Object.values(PLAYER_NAME_GESTURES),
    FRIEND_RAIDED_GESTURE,
    ...portraitChoices.flatMap(portraitGestures),
  ]),
];

const GUARD_ONLY_NAMES = [
  "tab.heroes",
  "tab.more",
  "rub.quests",
  "rub.team",
  "rub.companion",
  "tuto.Companion.title",
  "tuto.Harvest.title",
];

function drawn(gesture: string, lang: Lang): string {
  const gestures = readGestures([{ geste: gesture, nombre: 1 }]);
  if (gestures === null) throw new Error("gestes attendus");
  return renderToStaticMarkup(
    createElement(GestureStatsList, { t: (key) => guardScreenText(lang, key), gestures }),
  );
}

afterEach(() => {
  setScience(true);
});

describe("les textes des écrans du gardien (ADR 0202)", () => {
  it("chaque texte se lit dans la langue demandée", () => {
    for (const key of GUARD_KEYS) {
      expect(guardScreenText("fr", key), key).toBe(frGuard[key]);
      expect(guardScreenText("en", key), key).toBe(enGuard[key]);
    }
  });

  it("un texte commun garde sa langue et le mode de mots du joueur", () => {
    expect(guardScreenText("fr", "cheat.entry")).toBe(fr["cheat.entry"]);
    expect(guardScreenText("en", "cheat.entry")).toBe(en["cheat.entry"]);
    for (const real of [true, false]) {
      setScience(real);
      expect(guardScreenText("fr", "resource.sugar")).toBe(translate("fr", "resource.sugar"));
      expect(guardScreenText("en", "resource.sugar")).toBe(translate("en", "resource.sugar"));
    }
    expect(guardScreenText("fr", "resource.sugar", true)).not.toBe(fr["resource.sugar"]);
  });

  it("les noms des onglets et du tuto que seul le gardien lit restent hors des tables communes", () => {
    for (const [common, guard] of [
      [fr, frGuard],
      [en, enGuard],
    ] as const) {
      expect(GUARD_ONLY_NAMES.filter((key) => key in common)).toEqual([]);
      expect(GUARD_ONLY_NAMES.filter((key) => !(key in guard))).toEqual([]);
    }
  });

  it.each(["fr", "en"] as const)("%s : chaque geste compté a sa ligne et son nom", (lang) => {
    for (const gesture of COUNTED) {
      const html = drawn(gesture, lang);
      expect(html.match(/<li>/g)?.length ?? 0, gesture).toBe(1);
      expect(html.replaceAll(/<[^>]*>/g, "\n"), gesture).not.toMatch(RAW_KEY);
      expect(html, gesture).not.toContain("<span></span>");
    }
  });
});
