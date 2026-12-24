import { MICRO, capacity } from "@o27/core";
import type { PlayerState } from "@o27/core";
import type { ResourceId, TextKey } from "@o27/data";
import { lackPath, shortfalls } from "../game/missing";
import type { Shortfall } from "../game/missing";
import {
  fillText,
  formatAmount,
  formatCount,
  formatDuration,
  pluralForm,
  translate,
} from "../game/text";
import type { Lang } from "../game/text";
import { ResourceIcon } from "./icons";

interface Props {
  readonly state: PlayerState;
  readonly cost: Readonly<Record<ResourceId, number>>;
  readonly lang: Lang;
  /** Le court rappel, collé au bouton : les quantités seules, sans l'explication ni l'attente. */
  readonly brief?: boolean;
  readonly needs?: number;
}

/**
 * Pourquoi la production ne donnera pas cette ressource, et le chemin pour l'avoir : chasser,
 * ou bâtir l'organite qui la produit. Rien si la réserve est trop petite.
 */
function reason(state: PlayerState, lack: Shortfall, t: (key: TextKey) => string): string | null {
  if (lack.waitMs !== null) return null;
  // Un prix plus grand que la réserve : la ligne de la Vacuole le dit déjà, avec son bouton.
  if (lack.missing + state.resources[lack.resource] > capacity(state, lack.resource)) return null;
  const path = lackPath(state, lack);
  if (path.kind !== "build") return t(`missing.${path.kind}`);
  return t("missing.build").replace("{o}", t(`organelle.${path.organelle}.name`));
}

/**
 * Sous un prix que le joueur ne peut pas encore payer : ce qui manque, et comment l'avoir.
 * Un bouton grisé ne dit jamais seul pourquoi on ne peut pas.
 */
export function MissingHint({ state, cost, lang, brief = false, needs = 0 }: Props) {
  const lacks = shortfalls(state, cost);
  if (lacks.length === 0 && needs === 0) return null;
  const t = (key: TextKey): string => translate(lang, key);
  // On annonce une attente seulement si la production apporte tout ce qui manque.
  const known = lacks.flatMap((lack) => (lack.waitMs === null ? [] : [lack.waitMs]));
  const wait = known.length === lacks.length ? Math.max(...known) : null;
  return (
    <p className="missing-hint" data-testid={brief ? "missing-brief" : "missing-hint"}>
      <span>{t("missing.title")}</span>
      {lacks.map((lack) => {
        const why = brief ? null : reason(state, lack, t);
        return (
          <span
            key={lack.resource}
            className="missing-item"
            data-testid={`missing-${lack.resource}`}
          >
            <span className="cost is-missing">
              <ResourceIcon id={lack.resource} />
              {formatAmount(Math.ceil(lack.missing / MICRO) * MICRO, lang)}
            </span>
            {why !== null && <small>{why}</small>}
          </span>
        );
      })}
      {needs > 0 && (
        <span className="missing-needs" data-testid="missing-needs">
          {fillText(t(`missing.needs.${pluralForm(needs, lang)}`), { n: formatCount(needs, lang) })}
        </span>
      )}
      {!brief && wait !== null && (
        <small data-testid="missing-wait">
          {t("missing.wait").replace("{t}", formatDuration(wait, lang))}
        </small>
      )}
    </p>
  );
}
