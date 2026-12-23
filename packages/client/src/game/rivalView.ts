import {
  humanTarget,
  isAlly,
  receptorLevel,
  slotOf,
  slotRelation,
  spiedLevel,
  spiesAt,
  spyCapacity,
  spyReveal,
  versusBlock,
} from "@o27/core";
import type { HumanTarget, PlayerState, Relation, Rival } from "@o27/core";
import { BALANCE } from "@o27/data";
import type { TextKey } from "@o27/data";
import type { RaidSituation } from "./blocked";
import { fillText, formatAway, translate } from "./text";
import type { Lang } from "./text";

export function relationOf(state: PlayerState, rivalId: string): Relation | null {
  const slot = slotOf(rivalId);
  return slot === null ? null : slotRelation(state, slot);
}

export interface Spying {
  readonly ally: boolean;
  readonly level: number;
  readonly receptors: number;
  readonly more: boolean;
  readonly probes: number;
  readonly most: number;
}

export function spyingOn(state: PlayerState, rival: Rival): Spying {
  const level = spiedLevel(state, rival.id);
  const receptors = receptorLevel(state);
  const ally = isAlly(state, rival);
  return {
    ally,
    level,
    receptors,
    more: !ally && level < receptors,
    probes: spiesAt(state, state.now).spies,
    most: spyCapacity(state),
  };
}

export const targetOf = (state: PlayerState, rival: Rival): HumanTarget | null =>
  rival.human ? humanTarget(state, rival) : null;

export function raidSituation(
  state: PlayerState,
  rival: Rival,
  energy: number,
  lang: Lang,
): RaidSituation {
  return {
    rival: rival.id,
    ally: isAlly(state, rival),
    humanBlock: versusText(state, targetOf(state, rival), lang),
    closedFor: (state.placeReadyAt[rival.id] ?? 0) - state.now,
    energy,
  };
}

function versusText(state: PlayerState, target: HumanTarget | null, lang: Lang): string | null {
  const code = target === null ? null : versusBlock(state, target);
  if (code === null || target === null) return null;
  const t = (key: TextKey): string => translate(lang, key);
  if (code === "newcomer") return t("versus.newcomer");
  if (code === "tooWeak") return t("versus.tooWeak");
  if (code === "tooOften")
    return fillText(t("versus.tooOften"), { n: String(BALANCE.rivals.versus.perTargetPerDay) });
  if (code === "shielded")
    return fillText(t("versus.shielded"), { t: formatAway(target.shield - state.now, lang) });
  return t("state.human");
}

export const countsDouble = (rival: Rival, level: number): boolean =>
  !rival.human && spyReveal(level).troopsMargin !== null;
