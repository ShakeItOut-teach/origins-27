import type { TextKey } from "@o27/data";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { Dialog } from "./Dialog";
import { GlyphClose } from "./GlyphClose";
import "./AutoHarvestNotice.css";

/**
 * La fenêtre qui s'ouvre quand on active la récolte automatique (ADR 0101), au centre sur un
 * voile (charte, G-16), avec les mots du propriétaire : elle récolte pour vous, et elle consomme
 * l'énergie. Elle se ferme par la croix gravée, Échap ou un toucher sur le voile (G-17). Cocher
 * « J'ai compris » puis fermer : elle ne s'ouvre plus sur cet appareil.
 */
export function AutoHarvestNotice(props: {
  readonly lang: Lang;
  /** La case « J'ai compris » change : cochée ou non. */
  readonly onUnderstood: (understood: boolean) => void;
  readonly onClose: () => void;
}) {
  const t = (key: TextKey): string => translate(props.lang, key);
  return (
    <Dialog
      veilClassName="veil"
      className="note auto-harvest-notice"
      testId="auto-harvest-notice"
      close={{ label: t("action.close"), onClose: props.onClose }}
      described
    >
      {(titleId, textId) => (
        <>
          <div className="auto-harvest-notice-head">
            <h2 id={titleId}>{t("autoHarvest.name")}</h2>
            <GlyphClose label={t("action.close")} onClose={props.onClose} />
          </div>
          <p id={textId}>{t("autoHarvest.notice")}</p>
          <label className="auto-harvest-understood">
            {/* La case garde elle-même son état : un rendu qui passe entre le toucher et sa
                lecture (le tuto écoute aussi les touchers) ne la décoche pas. */}
            <input
              type="checkbox"
              data-testid="auto-harvest-understood"
              onChange={(event) => {
                props.onUnderstood(event.target.checked);
              }}
            />
            <span>{t("autoHarvest.understood")}</span>
          </label>
        </>
      )}
    </Dialog>
  );
}
