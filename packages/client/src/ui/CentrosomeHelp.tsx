import type { PlayerState } from "@o27/core";
import type { ReactNode } from "react";
import type { TextKey } from "@o27/data";
import { helpItems } from "../game/centrosomeView";
import type { HelpItem } from "../game/centrosomeView";
import { fillText } from "../game/researchTree";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { ResourceIcon, TroopIcon } from "./icons";
import { StatGlyph } from "./TroopFigure";

const KEYS: Readonly<Record<HelpItem, TextKey>> = {
  head: "centro.help.head",
  upkeep: "label.upkeepText",
  owned: "centro.help.owned",
  attack: "centro.help.attack",
  defense: "centro.help.defense",
  birth: "centro.help.birth",
  cost: "centro.help.cost",
  pick: "centro.help.pick",
  closed: "centro.help.closed",
};

/** Le signe que chaque ligne de l'aide explique ; la tête et le choix n'en ont pas. */
function sign(item: HelpItem): ReactNode {
  switch (item) {
    case "owned":
    case "attack":
    case "defense":
    case "birth":
      return <StatGlyph name={item} />;
    case "cost":
    case "upkeep":
      return <ResourceIcon id="sugar" />;
    case "closed":
      return (
        <span className="troop-closed-sign">
          <TroopIcon id="toxic" size={24} locked />
          <StatGlyph name="lock" />
        </span>
      );
    case "head":
    case "pick":
      return null;
  }
}

/**
 * L'aide du Centrosome, ouverte par son « ? » (ADR 0131) : l'écran ne montre que des signes et
 * des chiffres ; chaque signe est expliqué ici, à côté de sa phrase. Elle ne parle que de ce que
 * l'écran montre (F-03) : la défense avec les rivaux, le cadenas tant qu'un niveau reste fermé.
 */
export function CentrosomeHelp(props: {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly id: string;
}) {
  const t = (key: TextKey): string => translate(props.lang, key);
  return (
    <dl className="centro-help" id={props.id} data-testid="centro-help">
      {helpItems(props.state).map((item) => (
        <div key={item} data-testid={`centro-help-${item}`}>
          <dt>{sign(item)}</dt>
          <dd>
            {item === "closed"
              ? fillText(t(KEYS.closed), { o: t("organelle.reticulum.name") })
              : t(KEYS[item])}
          </dd>
        </div>
      ))}
    </dl>
  );
}
