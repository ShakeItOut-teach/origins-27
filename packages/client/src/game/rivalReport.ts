import {
  humanSeen,
  isAlly,
  marginSpan,
  MICRO,
  rivalStats,
  seasonDay,
  spiedLevel,
  spyReveal,
} from "@o27/core";
import type { PlayerState, RaidOffer, Rival } from "@o27/core";
import { line } from "./facts";
import { seenFacts } from "./spyText";
import type { SeenFact } from "./spyText";
import { fillText, formatCount, translate } from "./text";
import type { Lang } from "./text";

export function rivalFacts(
  state: PlayerState,
  lang: Lang,
  rival: Rival,
  offer: RaidOffer,
): SeenFact[] {
  const level = spiedLevel(state, rival.id);
  if (level <= 0 || isAlly(state, rival)) return [];
  if (rival.human) {
    const intel = state.intel[rival.id];
    return intel === undefined ? [] : seenFacts(lang, humanSeen(intel.level, intel), state.now);
  }
  const reveal = spyReveal(level);
  const full = rivalStats(rival, seasonDay(state, state.now));
  const loot = {
    sugar: offer.sugar * MICRO,
    bricks: offer.bricks * MICRO,
    proteins: offer.proteins * MICRO,
  };
  const seen = {
    level,
    ...(reveal.total && { total: (full.sugar + full.bricks + full.proteins) * MICRO }),
    ...(reveal.available && { loot }),
  };
  const facts = seenFacts(lang, seen, state.now);
  return reveal.troopsMargin === null
    ? facts
    : [...facts, attackFact(lang, full.attack, reveal.troopsMargin)];
}

function attackFact(lang: Lang, attack: number, margin: number): SeenFact {
  const { low, high } = marginSpan(attack, margin);
  const range = { a: formatCount(low, lang), b: formatCount(high, lang) };
  const sure = low === high;
  const label = sure
    ? fillText(translate(lang, "spy.troopsExact"), { n: range.a })
    : fillText(translate(lang, "spy.troops"), range);
  const text = sure ? range.a : fillText(translate(lang, "story.range"), range);
  return { kind: "troops", label, parts: [{ icon: line("attack"), text }] };
}
