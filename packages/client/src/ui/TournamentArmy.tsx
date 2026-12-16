import type { ApexArmy } from "@o27/core";
import type { TextKey } from "@o27/data";
import { rubricGlyph } from "../game/glyphs";
import { companionFormText } from "../game/tournament-text";
import { formatCount, translate } from "../game/text";
import type { Lang } from "../game/text";
import { ApexUnitIcon } from "./ApexUnitIcon";
import { Glyph } from "./Glyph";
// Par `icons` et non `TroopGlyph` : sinon la feuille des troupes devient un morceau à part, chargé
// d’emblée et compressé seul, et les styles du premier chargement dépassent leur plafond (F-15).
import { TroopIcon } from "./icons";
import "./TroopGlyphSmall.css";

const COMPANION = rubricGlyph("companion", false);

/**
 * Ce qui est entré au tournoi avec l'APEX, figé à la fermeture (ADR 0116 ; spécification du
 * tournoi, partie 11) : l'APEX en unité, son compagnon et sa forme, puis ses cellules filles par
 * sorte, deux fois plus petites puisqu'un APEX marche parmi elles, chacune avec son nombre.
 * Le serveur ne la rend qu'à l'APEX lui-même ; sans APEX, rien.
 */
export function TournamentArmy({ lang, army }: { readonly lang: Lang; readonly army: ApexArmy }) {
  const t = (key: TextKey): string => translate(lang, key);
  const companion = army.companion;
  const form = companion === null ? null : companionFormText(lang, companion.form);
  return (
    <section className="tournament-army" data-testid="tournament-army">
      <p className="fame-label">{t("tournament.army")}</p>
      <p className="tournament-note">{t("tournament.armyFrozen")}</p>
      <ul className="tournament-list">
        <li className="tournament-row is-unit">
          <span className="tournament-unit">
            <ApexUnitIcon lineage={army.lineage} size={24} />
          </span>
          <span className="tournament-who">
            <span className="tournament-name">{t(`lineage.${army.lineage}.name`)}</span>
            <small>{t("tournament.armyApex")}</small>
          </span>
        </li>
        {companion !== null && (
          <li className="tournament-row is-unit" data-testid="tournament-army-companion">
            <span className="tournament-unit">
              <span className="tournament-unit-glyph" aria-hidden="true">
                <Glyph name={COMPANION.name} layers={COMPANION.layers} />
              </span>
            </span>
            <span className="tournament-who">
              <span className="tournament-name">{t("tournament.armyCompanion")}</span>
              {form !== null && <small>{form}</small>}
            </span>
          </li>
        )}
        {army.cells.map((cell) => (
          <li key={cell.troop} className="tournament-row is-unit">
            <span className="tournament-unit">
              <TroopIcon id={cell.troop} size={24} small />
            </span>
            <span className="tournament-who">
              <span className="tournament-name">{t(`troop.${cell.troop}.name`)}</span>
            </span>
            <span className="tournament-points">{formatCount(cell.count, lang)}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
