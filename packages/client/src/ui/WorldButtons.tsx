import type { TextKey } from "@o27/data";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { LensGlyphButton } from "./LensGlyphButton";

/**
 * Les boutons gravés de l'océan, sans texte (ADR 0090) : à gauche la goutte (« Vue proche ») et
 * la source chaude des événements, leur nombre au coin ; à droite la flèche qui monte
 * (« Remonter »).
 */
export function WorldButtons(props: {
  readonly lang: Lang;
  readonly onBack: () => void;
  readonly onRise: () => void;
  readonly onEvents: () => void;
  /** Les événements qu'on peut rejoindre ; `null` tant qu'ils n'existent pas (leur palier). */
  readonly events: number | null;
}) {
  const t = (key: TextKey): string => translate(props.lang, key);
  return (
    <>
      <LensGlyphButton
        glyph="back"
        name={t("action.worldBack")}
        testId="world-back"
        onClick={props.onBack}
      />
      <LensGlyphButton
        glyph="migrate"
        name={t("action.migrate")}
        className="lens-pill-right"
        testId="migrate-open"
        onClick={props.onRise}
      />
      {props.events !== null && (
        <LensGlyphButton
          glyph="events"
          name={t("label.events")}
          voice={t("map.eventsCount").replace("{n}", String(props.events))}
          className="lens-pill-events"
          mark={String(props.events)}
          testId="events-open"
          onClick={props.onEvents}
        />
      )}
    </>
  );
}
