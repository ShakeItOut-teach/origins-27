import { MICRO } from "@o27/core";
import type { ResourceId, TextKey } from "@o27/data";
import { formatAmount, translate } from "../game/text";
import type { Lang } from "../game/text";
import { ResourceIcon } from "./icons";

/** Le résultat de la dernière attaque rentrée. */
export interface RaidResult {
  readonly at: number;
  readonly won: boolean;
  readonly gained: Readonly<Record<ResourceId, number>>;
  readonly losses: number;
}

interface Props {
  readonly note: RaidResult;
  readonly lang: Lang;
  /** Ouvre le rapport détaillé du combat ; absent s'il n'y en a pas. */
  readonly onReport: (() => void) | null;
  readonly onClose: () => void;
}

/** Le bandeau qui annonce une attaque rentrée : gagnée ou perdue, le butin, les pertes. */
export function RaidNote({ note, lang, onReport, onClose }: Props) {
  const t = (key: TextKey): string => translate(lang, key);
  return (
    <div className={`loss${note.won ? " is-good" : ""}`} role="status" data-testid="raid-note">
      <strong>{note.won ? t("raid.won") : t("raid.lost")}</strong>
      <span className="chest-loot">
        {note.won &&
          (["sugar", "bricks", "proteins"] as const)
            .filter((id) => note.gained[id] >= MICRO)
            .map((id) => (
              <span key={id}>
                <ResourceIcon id={id} />+{formatAmount(note.gained[id], lang)}
              </span>
            ))}
        <span>
          {t("hunt.losses")} : {note.losses}
        </span>
      </span>
      {onReport !== null && (
        <button
          type="button"
          className="link-button"
          data-testid="raid-note-report"
          onClick={onReport}
        >
          {t("battle.open")} →
        </button>
      )}
      <button type="button" className="close" aria-label={t("action.close")} onClick={onClose}>
        ×
      </button>
    </div>
  );
}
