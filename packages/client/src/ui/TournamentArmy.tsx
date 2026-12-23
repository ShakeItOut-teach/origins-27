import type { ApexArmy } from "@o27/core";
import type { TextKey } from "@o27/data";
import { heroName } from "../game/heroView";
import { formatCount, translate } from "../game/text";
import type { Lang } from "../game/text";
import { ApexUnitIcon } from "./ApexUnitIcon";
import { HeroMedal } from "./HeroPlate";
// Par `icons` et non `TroopGlyph` : sinon la feuille des troupes devient un morceau à part, chargé
// d’emblée et compressé seul, et les styles du premier chargement dépassent leur plafond (F-15).
import { TroopIcon } from "./icons";
import "./TroopGlyphSmall.css";

/**
 * Ce qui est entré au tournoi avec l'APEX, figé à la fermeture (ADR 0116 ; spécification du
 * tournoi, partie 11) : l'APEX en unité, son héros, puis ses cellules filles par
 * sorte, deux fois plus petites puisqu'un APEX marche parmi elles, chacune avec son nombre.
 * Le serveur ne la rend qu'à l'APEX lui-même ; sans APEX, rien.
 */
export function TournamentArmy({ lang, army }: { readonly lang: Lang; readonly army: ApexArmy }) {
  const t = (key: TextKey): string => translate(lang, key);
  const { hero } = army;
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
        {hero !== null && (
          <li className="tournament-row is-unit" data-testid="tournament-army-hero">
            <span className="tournament-unit">
              {hero.id !== null && <HeroMedal hero={hero.id} />}
            </span>
            <span className="tournament-who">
              <span className="tournament-name">
                {hero.id === null ? t("tournament.armyHero") : heroName(lang, hero.id)}
              </span>
              {hero.id !== null && <small>{t("tournament.armyHero")}</small>}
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
