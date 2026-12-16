import { netRate, troopForce } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { useState } from "react";
import { upkeepLabel } from "../game/centrosome";
import { showsDefense } from "../game/centrosomeView";
import { noteGesture } from "../game/gestures";
import { fillText } from "../game/researchTree";
import { formatCount, translate } from "../game/text";
import type { Lang } from "../game/text";
import { CentrosomeHelp } from "./CentrosomeHelp";
import { ResourceIcon } from "./icons";
import { TroopFigure } from "./TroopFigure";
import "./HelpFold.css";

interface Props {
  readonly state: PlayerState;
  readonly lang: Lang;
}

/**
 * En tête du Centrosome, d'une ligne (ADR 0131) : toutes les cellules filles ensemble, comptées
 * par le moteur (`troopForce` : à la maison et en sortie) ; leur nombre, leur attaque, leur
 * défense (avec les rivaux), et le sucre qu'elles mangent par heure, en garance si la production
 * ne suit plus, avec des mots. À droite, le « ? » qui dit ce que veulent dire les signes.
 */
export function TroopSummary({ state, lang }: Props) {
  const [open, setOpen] = useState(false);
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
        <button
          type="button"
          className={`help-fold${open ? " is-open" : ""}`}
          aria-label={translate(lang, "centro.help.open")}
          aria-expanded={open}
          aria-controls={open ? "centro-help" : undefined}
          data-testid="centro-help-open"
          onClick={() => {
            if (!open) noteGesture("foldHelpCentrosome");
            setOpen(!open);
          }}
        >
          <span className="help-fold-mark" aria-hidden="true">
            {translate(lang, "research.helpFoldMark")}
          </span>
        </button>
      </div>
      {open && <CentrosomeHelp state={state} lang={lang} id="centro-help" />}
      {starving && (
        <p className="troops-starving" data-testid="starving">
          {translate(lang, "state.starving")}
        </p>
      )}
    </>
  );
}
