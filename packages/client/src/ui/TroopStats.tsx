import type { PlayerState } from "@o27/core";
import type { TextKey, TroopId } from "@o27/data";
import { troopSheet } from "../game/centrosome";
import { fillText } from "../game/researchTree";
import { formatAmount, formatCount, formatDuration, formatPerHour, translate } from "../game/text";
import type { Lang } from "../game/text";
import { ResourceIcon } from "./icons";

interface Props {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly troop: TroopId;
}

/**
 * La fiche d'une cellule fille, sous sa ligne quand on la touche : son attaque, sa défense, ce
 * qu'elle porte, le sucre qu'elle mange à elle seule par heure, le temps qu'elle met à naître.
 * Le moteur n'a pas de vitesse propre à chaque cellule : la fiche le dit en mots.
 */
export function TroopStats({ state, lang, troop }: Props) {
  const t = (key: TextKey): string => translate(lang, key);
  const sheet = troopSheet(state, troop);
  const eats = fillText(t("centro.stat.eatsValue"), { n: formatPerHour(sheet.eatsPerHour, lang) });
  const items: readonly (readonly [TextKey, string])[] = [
    ["centro.stat.attack", formatCount(sheet.attack, lang)],
    ["centro.stat.defense", formatCount(sheet.defense, lang)],
    ["centro.stat.carry", formatAmount(sheet.carry, lang)],
    ["centro.stat.birth", formatDuration(sheet.birthMs, lang)],
  ];
  return (
    <div
      className="troop-stats"
      role="group"
      aria-label={fillText(t("centro.stat.title"), { name: t(`troop.${troop}.name`) })}
      data-testid={`troop-stats-${troop}`}
    >
      <dl className="troop-stats-grid">
        {items.map(([key, value]) => (
          <div key={key}>
            <dt>{t(key)}</dt>
            <dd>{value}</dd>
          </div>
        ))}
        <div data-testid="troop-eats">
          <dt>{t("centro.stat.eats")}</dt>
          <dd>
            <ResourceIcon id="sugar" />
            {eats}
          </dd>
        </div>
      </dl>
      <p className="troop-stats-note">{t("centro.stat.speed")}</p>
    </div>
  );
}
