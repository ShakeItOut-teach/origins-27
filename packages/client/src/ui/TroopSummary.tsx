import { netRate, troopForce } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { upkeepLabel } from "../game/centrosome";
import { showsDefense } from "../game/centrosomeView";
import { fillText } from "../game/researchTree";
import { formatCount, translate } from "../game/text";
import type { Lang } from "../game/text";
import { CentrosomeHelp } from "./CentrosomeHelp";
import { HelpFoldButton } from "./HelpFold";
import { ResourceIcon } from "./icons";
import { TroopFigure } from "./TroopFigure";

interface Props {
  readonly state: PlayerState;
  readonly lang: Lang;
  /** L'aide « ? » ouverte ; la page la garde ouverte d'un rendu à l'autre. */
  readonly helpOpen: boolean;
  readonly onHelp: () => void;
}

/**
 * En tête du Centrosome, d'une ligne (ADR 0131) : toutes les cellules filles ensemble, comptées
 * par le moteur (`troopForce` : à la maison et en sortie) ; leur nombre, leur attaque, leur
 * défense (avec les rivaux), et le sucre qu'elles mangent par heure, en garance si la production
 * ne suit plus, avec des mots. À droite, le « ? » qui dit ce que veulent dire les signes.
 */
export function TroopSummary({ state, lang, helpOpen, onHelp }: Props) {
  const force = troopForce(state);
  // Le moteur compte la crise de saison dans le gain net : on lit sa réponse (règle F-01).
  const starving = netRate(state, "sugar") < 0;
  const perHour = upkeepLabel(state, lang);
  const say = (key: Parameters<typeof translate>[1], n: string): string =>
    fillText(translate(lang, key), { n });
  const count = formatCount(force.count, lang);
  const attack = formatCount(force.attack, lang);
  const defense = formatCount(force.defense, lang);
  return (
    <>
      <div className="troops-summary" data-testid="troops-summary">
        <TroopFigure
          glyph="owned"
          value={count}
          voice={say("centro.voice.count", count)}
          testId="troops-count"
        />
        <TroopFigure
          glyph="attack"
          value={attack}
          voice={say("centro.voice.attackAll", attack)}
          testId="troops-attack"
        />
        {showsDefense(state) && (
          <TroopFigure
            glyph="defense"
            value={defense}
            voice={say("centro.voice.defenseAll", defense)}
            testId="troops-defense"
          />
        )}
        <span
          className={`troop-figure troops-upkeep${starving ? " is-missing" : ""}`}
          role="img"
          aria-label={say("centro.voice.upkeep", perHour)}
          data-testid="upkeep"
        >
          <ResourceIcon id="sugar" />
          {perHour}
        </span>
        <HelpFoldButton
          lang={lang}
          open={helpOpen}
          onToggle={onHelp}
          id="centro-help"
          gesture="foldHelpCentrosome"
          label={translate(lang, "centro.help.open")}
        />
      </div>
      <CentrosomeHelp state={state} lang={lang} id="centro-help" open={helpOpen} />
      {starving && (
        <p className="troops-starving" data-testid="starving">
          {translate(lang, "state.starving")}
        </p>
      )}
    </>
  );
}
