import { organelleGains, plannedLevel, soldLevel } from "@o27/core";
import type { OrganelleGain, PlayerState } from "@o27/core";
import type { OrganelleId, TextKey, UiElementId } from "@o27/data";
import { line, percent } from "./facts";
import type { Fact, FactLine } from "./facts";
import { signedPercent } from "./researchTree";
import { changeFact } from "./statFacts";
import {
  fillText,
  formatAmount,
  formatCount,
  formatPerMinute,
  formatShort,
  translate,
} from "./text";
import type { Lang } from "./text";
import { isResourceShown, isVisible } from "./unlock";

type GainIcon = FactLine | "evolve" | "aid";

export interface GainLine {
  readonly id: string;
  readonly icon: GainIcon | null;
  readonly text: string;
  readonly value: Fact;
  readonly grows: boolean;
}

interface Look {
  readonly icon: GainIcon | null;
  readonly text: TextKey;
  readonly write: "signed" | "percent" | "count" | "level";
  readonly needs?: UiElementId;
}

type Plain = Exclude<OrganelleGain["id"], "production" | "storage" | "stat">;

const LOOKS: Readonly<Record<Plain | "travelTime", Look>> = {
  travelTime: { icon: "route", text: "stat.travelTime", write: "signed", needs: "map" },
  birthSpeed: { icon: "cells", text: "gain.birthSpeed", write: "signed" },
  defense: { icon: "defense", text: "label.yourDefense", write: "count" },
  spyLevel: { icon: "spy", text: "gain.spyLevel", write: "level" },
  probes: { icon: "spy", text: "gain.probes", write: "count" },
  genePrice: { icon: "price", text: "gain.genePrice", write: "signed" },
  evolutionLevel: {
    icon: "evolve",
    text: "gain.evolutionLevel",
    write: "level",
    needs: "evolutions",
  },
  researchSpeed: { icon: "evolve", text: "gain.researchSpeed", write: "signed" },
  heroAttack: { icon: "attack", text: "gain.heroAttack", write: "signed", needs: "troops" },
  donations: { icon: "give", text: "gain.donations", write: "count" },
  help: { icon: "aid", text: "gain.help", write: "percent" },
  nucleusCap: { icon: null, text: "gain.nucleusCap", write: "level" },
  storageCap: { icon: null, text: "gain.storageCap", write: "level" },
  nucleusBonus: { icon: null, text: "gain.nucleusBonus", write: "signed" },
};

const MINUTE_MS = 60_000;

function perMinute(lang: Lang, rate: number): string {
  if (rate === 0) return formatCount(0, lang);
  return fillText(translate(lang, "counter.rateShort.gain"), {
    n: formatPerMinute(rate * MINUTE_MS, lang),
  });
}

function stored(lang: Lang, now: number, next: number): Fact {
  const [a, b] = [formatShort(now, lang), formatShort(next, lang)];
  if (now === next || a !== b) return changeFact(lang, a, b);
  return changeFact(lang, formatAmount(now, lang), formatAmount(next, lang));
}

function levels(lang: Lang, now: number, next: number): Fact {
  const { label } = changeFact(lang, String(now), String(next));
  if (now === next) return { label, parts: [{ level: now }] };
  return {
    label,
    parts: [{ level: now }, { icon: line("then") }, { level: next }],
  };
}

function written(lang: Lang, write: Look["write"], now: number, next: number): Fact {
  if (write === "level") return levels(lang, now, next);
  const say = (value: number): string => {
    if (write === "count") return formatCount(value, lang);
    if (write === "percent") return percent(lang, value);
    return value === 0 ? percent(lang, value) : signedPercent(lang, value);
  };
  return changeFact(lang, say(now), say(next));
}

function lineOf(gain: OrganelleGain, tier: number, lang: Lang): GainLine | null {
  const { now } = gain;
  const next = gain.next ?? now;
  const grows = gain.next !== null;
  if (gain.id === "production" || gain.id === "storage") {
    const { id, resource } = gain;
    if (!isResourceShown(resource, tier)) return null;
    const made = id === "production";
    const text = made
      ? translate(lang, resource === "bricks" ? "stat.bricksProduction" : "stat.sugarProduction")
      : fillText(translate(lang, "gain.storage"), { r: translate(lang, `resource.${resource}`) });
    const value = made
      ? changeFact(lang, perMinute(lang, now), perMinute(lang, next))
      : stored(lang, now, next);
    return { id: `${id}-${resource}`, icon: resource, text, value, grows };
  }
  const id = gain.id === "stat" ? "travelTime" : gain.id;
  const look = LOOKS[id];
  if (look.needs !== undefined && !isVisible(look.needs, tier)) return null;
  const text = fillText(translate(lang, look.text), {
    o: translate(lang, "organelle.vacuole.name"),
  });
  const value = written(lang, look.write, now, next);
  return { id, icon: look.icon, text, value, grows };
}

export function nextWords(state: PlayerState, organelle: OrganelleId, lang: Lang): string {
  const sold = soldLevel(state, organelle);
  if (sold === null || sold === state.organelles[organelle] + 1)
    return translate(lang, "gain.next");
  return fillText(translate(lang, "gain.nextLevel"), { n: sold });
}

export function gainLines(state: PlayerState, organelle: OrganelleId, lang: Lang): GainLine[] {
  const { tier } = state;
  if (plannedLevel(state, organelle) > 0 && !isVisible("upgradeButton", tier)) return [];
  return organelleGains(state, organelle).flatMap((gain) => lineOf(gain, tier, lang) ?? []);
}
