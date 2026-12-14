import type { TextKey } from "@o27/data";
import { useState } from "react";
import {
  deviceShelf,
  readUnderstood,
  saveUnderstood,
  showsNotice,
} from "../game/autoHarvestNotice";
import { noteGesture } from "../game/gestures";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { AutoHarvestNotice } from "./AutoHarvestNotice";
import { LensGlyphButton } from "./LensGlyphButton";

/**
 * La récolte automatique sur la goutte (ADR 0090, revenue par l'ADR 0101) : un bouton gravé,
 * une coche au coin quand elle est en marche. L'activer ouvre une fenêtre qui dit ce qu'elle
 * fait et ce qu'elle coûte, jusqu'à ce que le joueur coche « J'ai compris ».
 */
export function AutoHarvestButton(props: {
  readonly lang: Lang;
  readonly on: boolean;
  /** Sous le bouton de l'océan, quand il est là ; sinon à sa place, en haut. */
  readonly below: boolean;
  /** Envoie l'ordre ; renvoie vrai s'il a été accepté. */
  readonly onToggle: (on: boolean) => boolean;
}) {
  const t = (key: TextKey): string => translate(props.lang, key);
  const [notice, setNotice] = useState(false);
  const { on } = props;
  return (
    <>
      <LensGlyphButton
        glyph="autoHarvest"
        name={t("autoHarvest.name")}
        voice={t(on ? "autoHarvest.voiceOn" : "autoHarvest.voiceOff")}
        className={`lens-pill-right${props.below ? " drop-buttons-auto" : ""}`}
        pressed={on}
        mark={on ? t("autoHarvest.mark") : undefined}
        testId="auto-harvest"
        onClick={() => {
          const accepted = props.onToggle(!on);
          if (showsNotice({ on: !on, accepted, understood: readUnderstood(deviceShelf()) })) {
            noteGesture("autoHarvestNotice");
            setNotice(true);
          }
        }}
      />
      {notice && (
        <AutoHarvestNotice
          lang={props.lang}
          onClose={(understood) => {
            setNotice(false);
            if (understood && saveUnderstood(deviceShelf())) noteGesture("autoHarvestUnderstood");
          }}
        />
      )}
    </>
  );
}
