import { closedRanks } from "@o27/core";
import type { PlayerState } from "@o27/core";
import type { ReactNode } from "react";
import type { TextKey, TroopId } from "@o27/data";
import { centrosomeSheetLegend, helpItems } from "../game/centrosomeView";
import type { LegendEntry } from "../game/facts";
import type { HelpItem } from "../game/centrosomeView";
import { fillText } from "../game/researchTree";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { FactGlyph, FactLevel } from "./FactView";
import { ResourceIcon, TroopIcon } from "./icons";
import { LineIcon } from "./LineIcon";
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

/**
 * Le signe que chaque ligne de l'aide explique ; la tête et le choix n'en ont pas. Le cadenas
 * montre une cellule fille vraiment fermée pour ce joueur (la première du premier niveau fermé).
 */
function sign(item: HelpItem, closed: TroopId | undefined): ReactNode {
  switch (item) {
    case "owned":
    case "attack":
    case "defense":
    case "birth":
      return <StatGlyph name={item} />;
    case "cost":
      return <ResourceIcon id="sugar" />;
    case "upkeep":
      // L'entretien : la fourchette du bas de l'écran, et l'ATP qu'il coûte.
      return (
        <>
          <LineIcon name="upkeep" size={20} />
          <ResourceIcon id="sugar" />
        </>
      );
    case "closed":
      return (
        <span className="troop-closed-sign">
          {closed !== undefined && <TroopIcon id={closed} size={24} />}
          <StatGlyph name="lock" />
        </span>
      );
    case "head":
    case "pick":
      return null;
  }
}

/**
 * Le signe d'une entrée de la partie organite, dessiné comme dans toutes les légendes (IconLegend) :
 * sa marque, sa pilule de niveau, ou son icône, au trait ou gravée.
 */
function SheetSign({ entry }: { readonly entry: LegendEntry }) {
  if (entry.mark !== undefined) return <span className="legend-mark">{entry.mark}</span>;
  if (entry.icon === null) return <FactLevel level={1} />;
  return <FactGlyph icon={entry.icon} />;
}

/**
 * L'aide du Centrosome, ouverte par son « ? » (ADR 0131) : l'écran ne montre que des signes et
 * des chiffres ; chaque signe est expliqué ici, à côté de sa phrase. Elle ne parle que de ce que
 * l'écran montre (F-03) : la défense avec les rivaux, le cadenas tant qu'un niveau reste fermé ;
 * puis les icônes de la partie organite de la fiche (son seul « ? », G-60).
 */
export function CentrosomeHelp(props: {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly id: string;
  /** Fermée, l'aide reste dans la page, cachée : le « ? » la commande. */
  readonly open: boolean;
}) {
  const t = (key: TextKey): string => translate(props.lang, key);
  const closed = closedRanks(props.state)[0]?.troops[0];
  return (
    <dl className="centro-help" id={props.id} hidden={!props.open} data-testid="centro-help">
      {helpItems(props.state).map((item) => (
        <div key={item} data-testid={`centro-help-${item}`}>
          <dt>{sign(item, closed)}</dt>
          <dd>
            {item === "closed"
              ? fillText(t(KEYS.closed), { o: t("organelle.reticulum.name") })
              : t(KEYS[item])}
          </dd>
        </div>
      ))}
      {props.open &&
        centrosomeSheetLegend(props.state, props.lang).map((entry) => (
          <div key={entry.id} data-testid={`centro-help-sheet-${entry.id}`}>
            <dt>
              <SheetSign entry={entry} />
            </dt>
            <dd>{entry.text}</dd>
          </div>
        ))}
    </dl>
  );
}
