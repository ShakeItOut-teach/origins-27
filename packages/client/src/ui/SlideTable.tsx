import type { PlayerState } from "@o27/core";
import type { OrganelleId, TextKey } from "@o27/data";
import { cellSlots } from "../game/cellSlots";
import { formatDuration, translate } from "../game/text";
import type { Lang } from "../game/text";
import { isVisible } from "../game/unlock";
import type { HoldHandlers } from "../game/useHold";
import type { OrganelleGlyph } from "./OrganelleGlyph";
import "./SlideTable.css";

interface Props {
  readonly state: PlayerState;
  readonly lang: Lang;
  /** Une ligne touchée : comme l'organite sur la lame, elle mène à sa page ou ouvre sa fiche. */
  readonly onPick: (id: OrganelleId) => void;
  /** Revient à la lame. */
  readonly onSlide: () => void;
  /** L'appui long du noyau, qui ouvre son menu comme sur la lame ; `null` sans menu. */
  readonly hold: HoldHandlers | null;
  /** Le pictogramme, passé par la Cellule : chargé à la demande, le tableau n'importe rien de ce que le premier écran porte déjà (règle F-15). */
  readonly Glyph: typeof OrganelleGlyph;
}

/**
 * Le tableau de la Cellule (ADR 0134) : les organites en lignes de sommaire, comme une page
 * d'atlas (G-49) : le pictogramme, le nom, les points de conduite, le niveau ; dessous, le
 * minuteur d'un chantier et ce qui attend dans la file. Rien ne s'y fait qu'on ne fasse sur la
 * lame : toucher une ligne mène au même endroit que toucher l'organite.
 */
export function SlideTable({ state, lang, onPick, onSlide, hold, Glyph }: Props) {
  const t = (key: TextKey): string => translate(lang, key);
  if (!isVisible("buildSlots", state.tier)) return null;
  const timers = isVisible("constructionTimer", state.tier);
  return (
    <section className="slide-table" aria-label={t("slide.table")} data-testid="slide-table">
      <button
        type="button"
        className="button button-quiet button-small slide-table-back"
        data-testid="table-to-slide"
        onClick={onSlide}
      >
        {t("slide.toSlide")}
      </button>
      {cellSlots(state).map((slot) => {
        const name = t(`organelle.${slot.id}.name`);
        return (
          <button
            key={slot.id}
            type="button"
            className="slide-table-row"
            data-testid={`table-${slot.id}`}
            {...(slot.id === "nucleus" ? hold : null)}
            onClick={() => {
              onPick(slot.id);
            }}
          >
            <span className="slide-table-glyph" aria-hidden="true">
              <Glyph id={slot.id} />
            </span>
            <span className="slide-table-name">{name}</span>
            <span className="slide-table-dots" aria-hidden="true" />
            <span className="slide-table-level">
              {t("label.levelShort")} {slot.level}
            </span>
            {(slot.endsAt !== null || slot.queued > 0) && (
              <span className="slide-table-state">
                {slot.endsAt !== null && timers && (
                  <span>{formatDuration(slot.endsAt - state.now, lang)}</span>
                )}
                {slot.queued > 0 && (
                  <span>{t("slide.table.queued").replace("{n}", String(slot.queued))}</span>
                )}
              </span>
            )}
          </button>
        );
      })}
    </section>
  );
}
