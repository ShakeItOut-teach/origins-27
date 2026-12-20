import type { PlayerState } from "@o27/core";
import { useMemo } from "react";
import { allianceFacts } from "../game/allianceFacts";
import type { Lang } from "../game/text";
import { LineFact } from "./LineFact";
import "./AllianceFacts.css";

/**
 * L'entraide en icônes et en chiffres (G-60) : le niveau, les membres, ceux qui sont près de
 * vous, votre rang, votre contribution, les crédits, les renforts. Chaque fait garde sa phrase
 * pour les lecteurs d'écran ; le « ? » posé dessous dit ce que veut dire chaque icône.
 */
export function AllianceFacts(props: { readonly state: PlayerState; readonly lang: Lang }) {
  const { state, lang } = props;
  const facts = useMemo(() => allianceFacts(state, lang), [state, lang]);
  return (
    <ul className="alliance-facts" data-testid="alliance-stats">
      {facts.map((fact) => (
        <li key={fact.label}>
          <LineFact fact={fact} />
        </li>
      ))}
    </ul>
  );
}
