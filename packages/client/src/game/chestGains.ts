import { CHEST_REWARDS } from "@o27/data";
import { listText } from "./battleWords";
import type { ChestLoot } from "./chestLoot";
import { line, signed } from "./facts";
import type { Fact } from "./facts";
import type { FlightKind } from "./lootFlight";
import { fillText, formatSigned, translate } from "./text";
import type { Lang } from "./text";
import type { ChestShake } from "./useChestShake";

export interface ChestGain {
  readonly kind: keyof ChestLoot;
  readonly fact: Fact;
  readonly flight?: FlightKind;
}

export function boostsFact(lang: Lang, n: number): Fact {
  return {
    label: fillText(translate(lang, "hero.boostsLine"), { n }),
    parts: [{ icon: line("boost"), text: signed(lang, n) }],
  };
}

export function chestGains(lang: Lang, loot: ChestLoot): ChestGain[] {
  const gains = CHEST_REWARDS.filter((kind) => loot[kind] > 0).map((kind): ChestGain => {
    const energy = kind === "energy";
    const n = energy ? signed(lang, loot.energy) : formatSigned(loot[kind], lang);
    const resource = translate(lang, energy ? "label.energy" : `resource.${kind}`);
    return {
      kind,
      flight: kind,
      fact: {
        label: fillText(translate(lang, "hero.lootLine"), { resource, n }),
        parts: [{ icon: line(kind), text: n }],
      },
    };
  });
  return loot.boosts > 0
    ? [...gains, { kind: "boosts", fact: boostsFact(lang, loot.boosts) }]
    : gains;
}

export function chestSaid(
  lang: Lang,
  { loot, all, refused }: Pick<ChestShake, "loot" | "all" | "refused">,
): string {
  if (refused) return translate(lang, "chest.refused");
  if (loot === null) return "";
  const list = listText(
    lang,
    chestGains(lang, loot).map(({ fact }) => fact.label),
  );
  return all === null ? list : fillText(translate(lang, "chest.allOpened"), { n: all, list });
}
