import type { CSSProperties, RefObject } from "react";
import { chestGains } from "../game/chestGains";
import type { ChestLoot } from "../game/chestLoot";
import type { Lang } from "../game/text";
import { FactView } from "./FactView";
import "./ChestGain.css";

export function ChestItems(props: {
  readonly loot: ChestLoot;
  readonly lang: Lang;
  readonly list: RefObject<HTMLUListElement | null>;
}) {
  const gains = chestGains(props.lang, props.loot);
  return (
    <ul className="chest-items" data-testid="chest-items" ref={props.list}>
      {gains.map(({ kind, fact }, index) => (
        <li
          key={kind}
          className="chest-gain"
          data-flight={kind === "boosts" ? undefined : kind}
          style={
            {
              "--chest-order": index / gains.length,
              "--chest-from": (gains.length - 1) / 2 - index,
            } as CSSProperties
          }
        >
          <FactView fact={fact} />
        </li>
      ))}
    </ul>
  );
}
