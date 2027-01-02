import { MICRO, isHeroAway } from "@o27/core";
import type { Party, PlayerState } from "@o27/core";
import { marchViews, plannedLead } from "@o27/core/marches-page";
import type { LeadMove, MarchForce, MarchView } from "@o27/core/marches-page";
import { TROOP_IDS } from "@o27/data";
import type { HeroId, TextKey } from "@o27/data";
import { marchStatus } from "./cutText";
import { MARCH_PHASES } from "./cutTrips";
import { line } from "./facts";
import type { Fact, FactLine } from "./facts";
import { heroMovingImage, heroName } from "./heroView";
import { marchText } from "./marchText";
import { fillText, formatCount, pluralForm, translate } from "./text";
import type { Lang } from "./text";
import { isOrderOpen } from "./unlock";

const DONE = line("done");

function countFact(lang: Lang, icon: FactLine, name: TextKey, value: number): Fact {
  const text = formatCount(value, lang);
  const label = fillText(translate(lang, "centro.voice.cost"), {
    r: translate(lang, name),
    n: text,
  });
  return { label, parts: [{ icon: line(icon), text }] };
}

export function marchFacts(lang: Lang, { size, force, carry }: MarchForce): readonly Fact[] {
  return [
    countFact(lang, "cells", "label.party", size),
    countFact(lang, "attack", "stat.attack", force),
    countFact(lang, "carry", "stat.carry", Math.floor(carry / MICRO)),
  ];
}

export const marchName = (lang: Lang, march: number): string =>
  fillText(marchText(lang, "march.name"), { n: march + 1 });

export function plannedStatus(lang: Lang, state: PlayerState, view: MarchView): string {
  const { status, missing, sortie } = view;
  if (status !== "out" && missing > 0)
    return fillText(marchText(lang, "march.short"), { n: formatCount(missing, lang) });
  if (status !== "out") return marchText(lang, `march.${status}`);
  const left = (sortie?.returnsAt ?? 0) - state.now;
  return sortie !== null && left > 0
    ? marchStatus(lang, MARCH_PHASES[sortie.phase], left)
    : translate(lang, "versus.waiting");
}

function offText(lang: Lang, state: PlayerState, view: MarchView): string {
  const m = marchName(lang, view.march);
  const s = plannedStatus(lang, state, view);
  return (view.sortie?.returnsAt ?? 0) > state.now
    ? fillText(marchText(lang, "march.whyOut"), { m, s })
    : fillText(translate(lang, "cut.statusTime"), { s: m, t: s });
}

export function marchesOff(lang: Lang, state: PlayerState, views: readonly MarchView[]): string {
  const outs = views.filter(({ status }) => status === "out");
  const isEmpty = views.some(({ status }) => status === "empty");
  const home = translate(lang, "organelle.symbiosome.name");
  return [
    ...outs.map((view) => offText(lang, state, view)),
    ...(isEmpty ? [fillText(marchText(lang, "march.whyEmpty"), { "o:symbiosome": home })] : []),
  ].join(" ");
}

export function leadMoveText(lang: Lang, hero: HeroId, { led, bare }: LeadMove): string {
  const own = led === bare ? "march.takes" : "march.takesOther";
  return fillText(marchText(lang, bare === "defense" ? "guard.takes" : own), {
    h: heroName(lang, hero),
    n: (led ?? 0) + 1,
    m: bare === "defense" ? "" : bare + 1,
  });
}

export function marchShort(lang: Lang, view: MarchView | null, party: Party): string | undefined {
  if (view === null || view.status !== "short") return undefined;
  if (TROOP_IDS.some((id) => party[id] !== view.party[id])) return undefined;
  const key = `march.leaves.${pluralForm(view.missing, lang)}` as const;
  return fillText(marchText(lang, key), { n: formatCount(view.missing, lang) });
}

function marchLedBy(lang: Lang, state: PlayerState, hero: HeroId): Fact | null {
  const found = marchViews(state).find(({ march, lead, status }) =>
    state.marches.custom && status !== "out"
      ? plannedLead(state, march) === hero
      : lead === hero && status !== "empty",
  );
  if (found === undefined) return null;
  return {
    label: fillText(marchText(lang, "march.leads"), { n: found.march + 1 }),
    parts: [{ icon: DONE }, { icon: line("attack"), text: marchName(lang, found.march) }],
  };
}

export function servesFact(lang: Lang, state: PlayerState, hero: HeroId): Fact | null {
  if (isOrderOpen("placeGuards", state.tier) && state.heroes.defense === hero)
    return {
      label: translate(lang, "hero.placedDefense"),
      parts: [{ icon: DONE }, { icon: line("defense"), text: translate(lang, "rub.defense") }],
    };
  return isOrderOpen("setMarch", state.tier) ? marchLedBy(lang, state, hero) : null;
}

export const marchSigns = (lang: Lang): readonly Fact[] =>
  marchFacts(lang, { size: 0, force: 0, carry: 0 });

export function servingImage(lang: Lang, state: PlayerState, hero: HeroId): string | null {
  const serves = servesFact(lang, state, hero) !== null || isHeroAway(state, hero);
  return serves ? heroMovingImage(hero) : null;
}
