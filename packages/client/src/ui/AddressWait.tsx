import { enAddress, frAddress } from "@o27/data";
import type { Lang } from "../game/text";
import type { Voice as VoiceNow } from "./Voice";

/**
 * L'attente pendant le déménagement vers la nouvelle adresse (ADR 0132), avant que le jeu ne
 * s'ouvre : le joueur voit que sa partie est en route, jamais une page blanche ou figée. Elle
 * n'a pas de bouton : le déménagement a une durée maximale, après laquelle la fenêtre propose
 * de réessayer. Chargée à la demande, avec ses textes (règle F-15).
 */
export function AddressWait({
  lang,
  Voice,
}: {
  readonly lang: Lang;
  readonly Voice: typeof VoiceNow;
}) {
  const texts = lang === "en" ? enAddress : frAddress;
  return (
    <div className="veil veil-bottom" data-testid="address-wait">
      <div className="sheet">
        <div className="sheet-head sheet-head-plain">
          <div>
            <h2>{texts["address.wait.title"]}</h2>
          </div>
        </div>
        <p className="sheet-role">{texts["address.wait.text"]}</p>
      </div>
      <Voice>
        <p>{texts["address.wait.title"]}</p>
        <p>{texts["address.wait.text"]}</p>
      </Voice>
    </div>
  );
}
