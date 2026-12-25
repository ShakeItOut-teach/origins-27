import { chestGains } from "../game/chestGains";
import type { ChestLoot } from "../game/chestLoot";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { FactView } from "./FactView";
import { LineIcon } from "./LineIcon";

export function TakenLoot({ loot, lang }: { readonly loot: ChestLoot; readonly lang: Lang }) {
  return (
    <>
      <span className="voice-only">{translate(lang, "hero.tookChest")}</span>
      <LineIcon name="done" size={20} />
      {chestGains(lang, loot).map(({ kind, fact, flight }) => (
        <span key={kind} data-flight={flight}>
          <FactView fact={fact} className="hero-taken-res" />
        </span>
      ))}
    </>
  );
}
