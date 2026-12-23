import type { CSSProperties, ReactNode, RefObject } from "react";
import type { ChestLoot } from "../game/chestLoot";
import { FLYING } from "../game/lootFlight";
import { formatAmount, translate } from "../game/text";
import type { Lang } from "../game/text";
import { EnergyIcon, ResourceIcon } from "./icons";

interface LootItem {
  readonly key: string;
  readonly node: ReactNode;
  readonly flies: boolean;
}

function lootItems(loot: ChestLoot, lang: Lang): LootItem[] {
  const items: LootItem[] = (["sugar", "bricks", "proteins"] as const)
    .filter((id) => loot[id] > 0)
    .map((id) => ({
      key: id,
      flies: FLYING.includes(id),
      node: (
        <>
          <ResourceIcon id={id} />+{formatAmount(loot[id], lang)}
        </>
      ),
    }));
  if (loot.energy > 0)
    items.push({
      key: "energy",
      flies: FLYING.includes("energy"),
      node: (
        <>
          <EnergyIcon />+{loot.energy} {translate(lang, "chest.energy")}
        </>
      ),
    });
  if (loot.boosts > 0)
    items.push({
      key: "boosts",
      flies: false,
      node: (
        <>
          +{loot.boosts} {translate(lang, "label.boost")}
        </>
      ),
    });
  return items;
}

export function ChestItems(props: {
  readonly loot: ChestLoot;
  readonly lang: Lang;
  readonly list: RefObject<HTMLUListElement | null>;
}) {
  const items = lootItems(props.loot, props.lang);
  return (
    <ul className="chest-items" data-testid="chest-items" ref={props.list}>
      {items.map((item, index) => (
        <li
          key={item.key}
          data-flight={item.flies ? item.key : undefined}
          style={
            {
              "--chest-order": index,
              "--chest-from": (items.length - 1) / 2 - index,
            } as CSSProperties
          }
        >
          {item.node}
        </li>
      ))}
    </ul>
  );
}
