/**
 * Le filtre du Muséum (QV-17, ADR 0082) : une rangée pour la saison, une pour le stade atteint.
 * Il n'apparaît qu'à partir de deux planches : une seule planche n'a rien à trier.
 */
import type { MuseumPlate } from "@o27/core";
import type { TextKey } from "@o27/data";
import { MUSEUM_STAGES, plateSeasons, seasonLabel } from "../game/museumFilter";
import type { MuseumFilter, MuseumStage } from "../game/museumFilter";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import "./Filters.css";

const STAGE_KEYS: Readonly<Record<MuseumStage, TextKey>> = {
  all: "museum.stage.all",
  land: "museum.stage.land",
  water: "museum.stage.water",
};

interface Props {
  readonly plates: readonly MuseumPlate[];
  readonly filter: MuseumFilter;
  readonly lang: Lang;
  readonly onChange: (filter: MuseumFilter) => void;
}

export function MuseumFilterBar({ plates, filter, lang, onChange }: Props) {
  const t = (key: TextKey): string => translate(lang, key);
  if (plates.length < 2) return null;
  const seasons: readonly (number | null)[] = [null, ...plateSeasons(plates)];
  return (
    <div
      className="filters"
      role="group"
      aria-label={t("museum.filter")}
      data-testid="museum-filter"
    >
      <div className="filter-row">
        {seasons.map((season) => (
          <button
            key={season ?? "all"}
            type="button"
            className="filter-chip"
            aria-pressed={filter.season === season}
            data-testid="museum-filter-season"
            onClick={() => {
              onChange({ ...filter, season });
            }}
          >
            {season === null ? t("museum.allSeasons") : seasonLabel(season, lang)}
          </button>
        ))}
      </div>
      <div className="filter-row">
        {MUSEUM_STAGES.map((stage) => (
          <button
            key={stage}
            type="button"
            className="filter-chip"
            aria-pressed={filter.stage === stage}
            data-testid={`museum-filter-${stage}`}
            onClick={() => {
              onChange({ ...filter, stage });
            }}
          >
            {t(STAGE_KEYS[stage])}
          </button>
        ))}
      </div>
    </div>
  );
}
