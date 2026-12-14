import type { Order } from "@o27/data";
import { useState } from "react";
import { closeNotice, deviceShelf, toggleAutoHarvest } from "../game/autoHarvestNotice";
import type { NoticeDevice } from "../game/autoHarvestNotice";
import { noteGesture } from "../game/gestures";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { AutoHarvestNotice } from "./AutoHarvestNotice";
import { LensGlyphButton } from "./LensGlyphButton";

const device = (): NoticeDevice => ({ storage: deviceShelf(), note: noteGesture });

/**
 * La récolte automatique sur la goutte (ADR 0090, revenue par l'ADR 0101) : un bouton gravé
 * qui passe à l'encre quand elle est en marche (charte, G-07). L'activer ouvre une fenêtre qui
 * dit ce qu'elle fait et ce qu'elle coûte, jusqu'à ce que le joueur coche « J'ai compris ».
 */
export function AutoHarvestButton(props: {
  readonly lang: Lang;
  readonly on: boolean;
  /** Sous le bouton de l'océan, quand il est là ; sinon à sa place, en haut. */
  readonly below: boolean;
  /** Envoie un ordre ; renvoie vrai s'il a été accepté. */
  readonly onOrder: (order: Order) => boolean;
}) {
  const [notice, setNotice] = useState(false);
  const [understood, setUnderstood] = useState(false);
  return (
    <>
      <LensGlyphButton
        glyph="autoHarvest"
        name={translate(props.lang, "autoHarvest.name")}
        className={`lens-pill-right${props.below ? " drop-buttons-auto" : ""}`}
        pressed={props.on}
        testId="auto-harvest"
        onClick={() => {
          if (!toggleAutoHarvest(props.on, props.onOrder, device())) return;
          setUnderstood(false);
          setNotice(true);
        }}
      />
      {notice && (
        <AutoHarvestNotice
          lang={props.lang}
          onUnderstood={setUnderstood}
          onClose={() => {
            setNotice(false);
            closeNotice(understood, device());
          }}
        />
      )}
    </>
  );
}
