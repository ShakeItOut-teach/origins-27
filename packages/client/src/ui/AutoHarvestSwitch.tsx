import type { TextKey } from "@o27/data";
import { MAP_GLYPHS, mapGlyphName } from "../game/glyphsMap";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { Glyph } from "./Glyph";
import "./AutoHarvestSwitch.css";

/**
 * La récolte automatique, sous la goutte (ADR 0097) : un interrupteur qui dit en mots ce qu'il
 * fait et dans quel état il est (« Récolte automatique · Activée »), et dessous, ce que font les
 * cellules dans cet état. Après un toucher (`news`), la phrase se pose de nouveau, et le
 * lecteur d'écran l'annonce : le joueur sait ce qui va se passer.
 */
export function AutoHarvestSwitch(props: {
  readonly lang: Lang;
  readonly on: boolean;
  /** Vrai après un toucher : la phrase est une nouvelle, elle se pose en paraissant. */
  readonly news: boolean;
  readonly onToggle: (on: boolean) => void;
}) {
  const t = (key: TextKey): string => translate(props.lang, key);
  const { on } = props;
  return (
    <div className={`auto-harvest${on ? " is-running" : ""}`}>
      <button
        type="button"
        role="switch"
        aria-checked={on}
        className="auto-harvest-switch"
        data-testid="auto-harvest"
        onClick={() => {
          props.onToggle(!on);
        }}
      >
        <span className="auto-harvest-art" aria-hidden="true">
          <Glyph name={mapGlyphName("autoHarvest")} layers={MAP_GLYPHS.autoHarvest} />
        </span>
        <span className="auto-harvest-name">{t("autoHarvest.name")}</span>
        {/* L'état est déjà dit par aria-checked : on ne le fait pas lire deux fois. */}
        <span className="auto-harvest-state" data-testid="auto-harvest-state" aria-hidden="true">
          {t(on ? "autoHarvest.stateOn" : "autoHarvest.stateOff")}
        </span>
      </button>
      {/* La zone annoncée reste en place : seul son texte change, et le lecteur d'écran le lit.
          La clé, sur le texte, relance l'animation qui le pose. */}
      <p className="auto-harvest-says" aria-live="polite" data-testid="auto-harvest-says">
        <span key={on ? "on" : "off"} className={props.news ? "is-news" : undefined}>
          {t(on ? "autoHarvest.on" : "autoHarvest.off")}
        </span>
      </p>
    </div>
  );
}
