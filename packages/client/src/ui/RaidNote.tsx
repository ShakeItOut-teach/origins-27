import type { TextKey } from "@o27/data";
import { formatAmount, translate } from "../game/text";
import type { RaidResult } from "../game/raidNote";
import type { Lang } from "../game/text";
import { ResourceIcon } from "./icons";

interface Props {
  readonly note: RaidResult;
  readonly lang: Lang;
  /** Ouvre le rapport détaillé du combat ; absent s'il n'y en a pas. */
  readonly onReport: (() => void) | null;
  readonly onClose: () => void;
}

/**
 * Le bandeau qui annonce une attaque rentrée : gagnée ou perdue, le butin, les pertes, et
 * l'accélérateur gagné contre un nouvel ennemi.
 */
export function RaidNote({ note, lang, onReport, onClose }: Props) {
  const t = (key: TextKey): string => translate(lang, key);
  return (
    <div className={`loss${note.won ? " is-good" : ""}`} role="status" data-testid="raid-note">
      <strong>{note.won ? t("raid.won") : t("raid.lost")}</strong>
      <span className="chest-loot">
        {note.gained.map(({ id, amount }) => (
          <span key={id}>
            <ResourceIcon id={id} />
            {t("raid.gain").replace("{n}", formatAmount(amount, lang))}
          </span>
        ))}
        <span>{t("raid.losses").replace("{n}", String(note.losses))}</span>
        {note.boosts > 0 && (
          <span data-testid="raid-note-boost">
            {t("raid.newFoe").replace("{n}", String(note.boosts))}
          </span>
        )}
      </span>
      {onReport !== null && (
        <button
          type="button"
          className="link-button"
          data-testid="raid-note-report"
          onClick={onReport}
        >
          {t("battle.open")} <span aria-hidden="true">→</span>
        </button>
      )}
      <button type="button" className="close" aria-label={t("action.close")} onClick={onClose}>
        ×
      </button>
    </div>
  );
}
