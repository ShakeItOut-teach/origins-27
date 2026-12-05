import type { TextKey } from "@o27/data";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import "./SpeciesFigures.css";

/**
 * Deux figures gravées de l'atlas (ADR 0064) : l'ancêtre, une bactérie, puis la cellule à
 * noyau qu'est devenue la lignée. Chacune est posée sur une petite planche noire, avec sa
 * légende. Ce sont des images fixes, chargées seulement quand la page s'ouvre ; la cellule du
 * joueur, elle, reste dessinée en direct sur sa planche.
 */
const FIGURES = [
  { src: "/figures/bacterie.webp", caption: "species.figAncestor" },
  { src: "/figures/cellule.webp", caption: "species.figNow" },
] as const satisfies readonly { src: string; caption: TextKey }[];

export function SpeciesFigures({ lang }: { readonly lang: Lang }) {
  return (
    <div className="species-figures" data-testid="species-figures">
      {FIGURES.map((figure) => (
        <figure key={figure.src} className="species-figure">
          <span className="species-figure-plate">
            <img src={figure.src} alt="" loading="lazy" decoding="async" />
          </span>
          <figcaption>{translate(lang, figure.caption)}</figcaption>
        </figure>
      ))}
    </div>
  );
}
