import { MICRO } from "@o27/core";
import type { ChestLoot } from "../game/chestLoot";
import { lootIds } from "../game/takenLoot";
import { fillText, formatSigned, translate } from "../game/text";
import type { Lang } from "../game/text";
import { EnergyIcon, ResourceIcon } from "./icons";
import { LineIcon } from "./LineIcon";

export function TakenLoot({ loot, lang }: { readonly loot: ChestLoot; readonly lang: Lang }) {
  return (
    <>
      <span className="voice-only">{translate(lang, "hero.tookChest")}</span>
      <LineIcon name="done" size={20} />
      {lootIds(loot).map((id) => {
        const energy = id === "energy";
        const amount = formatSigned(energy ? loot.energy * MICRO : loot[id], lang);
        return (
          <span
            key={id}
            className="hero-taken-res"
            role="img"
            aria-label={fillText(translate(lang, "hero.lootLine"), {
              resource: translate(lang, energy ? "label.energy" : `resource.${id}`),
              n: amount,
            })}
          >
            {energy ? <EnergyIcon /> : <ResourceIcon id={id} />}
            {amount}
          </span>
        );
      })}
    </>
  );
}
