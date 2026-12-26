import {
  humanTarget,
  isAlly,
  heldAt,
  occupantSince,
  receptorLevel,
  restingMs,
  slotOf,
  slotRelation,
  spiedLevel,
  spiesAt,
  spyCapacity,
  spyPower,
  spyReveal,
  versusBlock,
} from "@o27/core";
import type { HumanTarget, PlayerState, Relation, Rival } from "@o27/core";
import { BALANCE } from "@o27/data";
import type { TextKey } from "@o27/data";
import type { RaidSituation } from "./blocked";
import { FIGHT_SIGNS } from "./forecastLegend";
import type { SendSign } from "./forecastLegend";
import type { Guard } from "./targetForecast";
import { fillText, formatDuration, translate } from "./text";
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
  const target = targetOf(state, rival);
  const young = target !== null && versusBlock(state, target) === "newcomer";
  return {
    ally,
    level,
    receptors,
    more: !ally && !young && level < spyPower(state),
    probes: spiesAt(state, state.now).spies,
    most: spyCapacity(state),
  };
}

export const spyTellsGuard = (state: PlayerState, rival: Rival, spying: Spying): boolean =>
  rival.human ? spyReveal(spyPower(state)).power : spying.more;

export function unseenKey(rival: Rival, spying: Spying, guard: Guard): TextKey | null {
  if (!rival.human || guard.known !== "none") return null;
  if (spying.receptors === 0) return "spy.needReceptors";
  return spyReveal(spying.level).power ? "cut.fore.unseenSent" : null;
}

export const spyFoiled = (state: PlayerState, rivalId: string): boolean =>
  state.reports.find(
    (one) =>
      one.kind === "spy" && one.who === rivalId && heldAt(occupantSince(state, rivalId), one.at),
  )?.won === false;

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
    closedFor: restingMs(state, rival.id),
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
    return fillText(t("versus.shielded"), { t: formatDuration(target.shield - state.now, lang) });
  return t("state.human");
}

export function rivalSigns(
  rival: Rival,
  spying: Spying,
  guard: Guard,
  {
    choosing,
    going,
    led,
  }: { readonly choosing: boolean; readonly going: number; readonly led: boolean },
): SendSign[] {
  const unsure = choosing && going > 0 && guard.known === "none";
  const spy: SendSign[] = spying.more || unsure ? ["spy"] : [];
  if (!choosing) return rival.human ? spy : ["defense", ...spy];
  if (guard.known === "none") {
    return ["cells", ...(led ? (["attack"] as const) : []), "fit", ...spy];
  }
  if (guard.known === "report") return ["cells", "attack", "defense", "maybe", "fit", ...spy];
  return [
    ...FIGHT_SIGNS,
    ...(guard.known === "range" ? (["maybe"] as const) : []),
    ...spy,
    ...(countsDouble(rival, spying.level) ? (["double"] as const) : []),
  ];
}

export const countsDouble = (rival: Rival, level: number): boolean =>
  !rival.human && spyReveal(level).troopsMargin !== null;
