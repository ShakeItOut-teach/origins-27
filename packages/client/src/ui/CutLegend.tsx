import { useState } from "react";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { LineIcon } from "./LineIcon";

/**
 * La légende de la coupe, repliable (prototype v3) : fermée, elle garde ses trois pastilles ;
 * ouverte, elle dit qui est qui. La couleur est toujours doublée d'un mot (G-57). Avant l'océan,
 * il n'y a que le monde et vous : les autres joueurs et les alliés n'y sont pas encore (F-03).
 */
export function CutLegend({ lang, world }: { readonly lang: Lang; readonly world: boolean }) {
  const [open, setOpen] = useState(false);
  const t = translate.bind(null, lang);
  const sides = world ? (["pve", "pvp", "ally"] as const) : (["pve"] as const);
  return (
    <div className={`cut-legend${open ? " is-open" : ""}`} data-testid="cut-legend">
      <button
        type="button"
        className="cut-legend-button"
        data-testid="cut-legend-open"
        aria-expanded={open}
        onClick={() => {
          setOpen(!open);
        }}
      >
        <LineIcon name="legend" size={20} />
        {t("cut.legend")}
        {!open && (
          <span className="cut-legend-dots" aria-hidden="true">
            {sides.map((side) => (
              <i key={side} className={`cut-dot is-${side}`} />
            ))}
          </span>
        )}
      </button>
      {open && (
        <ul>
          <li>
            <i className="cut-dot is-you" aria-hidden="true" />
            {t("cut.legend.you")}
          </li>
          <li>
            <i className="cut-dot is-pve" aria-hidden="true" />
            <span>
              {t("cut.legend.pve")}
              <small>{t("cut.legend.pveText")}</small>
            </span>
          </li>
          {world && (
            <>
              <li>
                <i className="cut-dot is-pvp" aria-hidden="true" />
                {t("cut.legend.pvp")}
              </li>
              <li>
                <i className="cut-dot is-ally" aria-hidden="true" />
                {t("cut.legend.ally")}
              </li>
            </>
          )}
        </ul>
      )}
    </div>
  );
}
