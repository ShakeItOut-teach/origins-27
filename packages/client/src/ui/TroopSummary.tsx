import { netRate } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { useState } from "react";
import type { ReactNode } from "react";
import type { TextKey } from "@o27/data";
import { troopForce, upkeepLabel } from "../game/centrosome";
import { fillText } from "../game/researchTree";
import { formatAmount, formatCount, translate } from "../game/text";
import type { Lang } from "../game/text";
import { CentrosomeHelp } from "./CentrosomeHelp";
import { ResourceIcon } from "./icons";
import { AttackIcon, CarryIcon, DefenseIcon } from "./StatIcons";

interface Props {
  readonly state: PlayerState;
  readonly lang: Lang;
}

/** Un chiffre de l'en-tête : son pictogramme, le nombre ; le mot n'est que dit à voix haute. */
function Figure(props: {
  readonly icon: ReactNode;
  readonly value: string;
  readonly voice: string;
  readonly testId: string;
  readonly warn?: boolean;
}) {
  return (
    <p
      className={`troops-figure${props.warn === true ? " is-starving" : ""}`}
      aria-label={props.voice}
      data-testid={props.testId}
    >
      {props.icon}
      <strong aria-hidden="true">{props.value}</strong>
    </p>
  );
}

/**
 * En tête du Centrosome, la force de toutes les cellules filles d'un coup d'œil (demande du
 * propriétaire, 15/12/2026) : l'attaque, la défense, ce qu'elles portent, puis le sucre qu'elles
 * mangent par heure. Des pictogrammes et des chiffres, sans mots : le « ? » les explique. Si
 * elles mangent plus que la production, le chiffre passe en garance et une phrase le dit.
 */
export function TroopSummary({ state, lang }: Props) {
  const t = (key: TextKey): string => translate(lang, key);
  const [help, setHelp] = useState(false);
  // Le moteur compte la crise de saison dans le gain net : on lit sa réponse (règle F-01).
  const starving = netRate(state, "sugar") < 0;
  const force = troopForce(state);
  const perHour = upkeepLabel(state, lang);
  const voice = (key: TextKey, n: string): string => fillText(t(key), { n });
  const attack = formatCount(force.attack, lang);
  const defense = formatCount(force.defense, lang);
  const carry = formatAmount(force.carry, lang);
  return (
    <div className="troops-head">
      <div className="troops-force" data-testid="troops-force">
        <Figure
          icon={<AttackIcon />}
          value={attack}
          voice={voice("centro.force.attack", attack)}
          testId="force-attack"
        />
        <Figure
          icon={<DefenseIcon />}
          value={defense}
          voice={voice("centro.force.defense", defense)}
          testId="force-defense"
        />
        <Figure
          icon={<CarryIcon />}
          value={carry}
          voice={voice("centro.force.carry", carry)}
          testId="force-carry"
        />
        <Figure
          icon={<ResourceIcon id="sugar" />}
          value={perHour}
          voice={voice("centro.force.upkeep", perHour)}
          testId="upkeep"
          warn={starving}
        />
        <CentrosomeHelp
          lang={lang}
          open={help}
          onToggle={() => {
            setHelp(!help);
          }}
        />
      </div>
      {starving && (
        <p className="troops-starving" data-testid="starving">
          {t("state.starving")}
        </p>
      )}
    </div>
  );
}
