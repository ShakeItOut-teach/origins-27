import type { ReactNode } from "react";
import type { TextKey } from "@o27/data";
import { noteGesture } from "../game/gestures";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { ResourceIcon, TroopIcon } from "./icons";
import { AttackIcon, BirthTimeIcon, CarryIcon, DefenseIcon, LockIcon } from "./StatIcons";
import "./HelpFold.css";
import "./CentrosomeHelp.css";

/** Chaque pictogramme du Centrosome, et la phrase qui le dit. */
function legend(t: (key: TextKey) => string): readonly (readonly [ReactNode, TextKey])[] {
  return [
    [<AttackIcon key="a" />, "centro.help.attack"],
    [<DefenseIcon key="d" />, "centro.help.defense"],
    [<CarryIcon key="c" />, "centro.help.carry"],
    [<ResourceIcon key="e" id="sugar" />, "centro.help.eats"],
    [<BirthTimeIcon key="t" />, "centro.help.time"],
    [<TroopIcon key="l" id="hunter" size={24} />, "centro.help.level"],
    [
      <span key="g" className="centro-help-closed troop-locked">
        <TroopIcon id="hunter" size={24} />
        <LockIcon />
      </span>,
      "centro.help.closed",
    ],
    [
      <span key="m" className="centro-help-plus">
        {t("action.trainOne")}
      </span>,
      "centro.help.make",
    ],
  ];
}

/**
 * Le « ? » du Centrosome (demande du propriétaire, 15/12/2026) : l'écran ne montre que des
 * pictogrammes et des chiffres ; tout ce qu'ils veulent dire est ici, replié. Ouvert, il dit ce
 * qu'est le Centrosome, puis chaque pictogramme à côté de sa phrase (sans la vitesse, la même pour
 * toutes : retirée à la demande du propriétaire, 15/12/2026). Chaque ouverture est comptée
 * (geste `foldHelpCentrosome`, règle C-17) ; la fermeture ne l'est pas.
 */
export function CentrosomeHelp(props: {
  readonly lang: Lang;
  readonly open: boolean;
  readonly onToggle: () => void;
}) {
  const t = (key: TextKey): string => translate(props.lang, key);
  return (
    <>
      <button
        type="button"
        className={`centro-help-open${props.open ? " is-open" : ""}`}
        aria-label={t("centro.help.open")}
        aria-expanded={props.open}
        aria-controls="centro-help"
        data-testid="centro-help-open"
        onClick={() => {
          if (!props.open) noteGesture("foldHelpCentrosome");
          props.onToggle();
        }}
      >
        <span className="help-fold-mark" aria-hidden="true">
          {t("research.helpFoldMark")}
        </span>
      </button>
      <div className="centro-help" id="centro-help" hidden={!props.open} data-testid="centro-help">
        <p>{t("centro.help.intro")}</p>
        <dl>
          {legend(t).map(([icon, key]) => (
            <div key={key}>
              <dt>{icon}</dt>
              <dd>{t(key)}</dd>
            </div>
          ))}
        </dl>
      </div>
    </>
  );
}
