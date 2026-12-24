import type { PlayerState } from "@o27/core";
import type { HeroId } from "@o27/data";
import { tableOf } from "../game/heroMeals";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { FactView } from "./FactView";
import { GoMark } from "./GoMark";
import { LineIcon } from "./LineIcon";

export function HeroTable(props: {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly hero: HeroId;
  readonly onDevour: () => void;
  readonly onChests: () => void;
}) {
  const table = tableOf(props.lang, props.state, props.hero);
  if (table === "none") return null;
  const name = <strong>{translate(props.lang, "hero.devour")}</strong>;
  if (table !== "open")
    return (
      <div className="hero-row is-off" data-testid="hero-devour-off">
        <LineIcon name="devour" size={24} />
        <span className="hero-row-text">
          {name}
          <FactView fact={table.closed} />
          {table.chests && (
            <button type="button" className="link-button" onClick={props.onChests}>
              {translate(props.lang, "hero.toChests")}
            </button>
          )}
        </span>
      </div>
    );
  return (
    <button
      type="button"
      className="button-quiet hero-row"
      data-testid="hero-devour"
      onClick={props.onDevour}
    >
      <LineIcon name="devour" size={24} />
      {name}
      <GoMark />
    </button>
  );
}
