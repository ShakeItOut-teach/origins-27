import type { TextKey } from "@o27/data";
import { useEffect } from "react";
import { questTrip } from "../game/questTrip";
import type { QuestTrip } from "../game/questTrip";
import { useAnnounce } from "../game/screenBusy";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { useSettled } from "../game/useSettled";
import { Dialog } from "./Dialog";
import { NoteHead } from "./NoteHead";

export function QuestTripNote(props: {
  readonly lang: Lang;
  readonly isHeld: boolean;
  readonly onClose: () => void;
  readonly trip?: QuestTrip;
}) {
  const { lang, onClose, trip = questTrip() } = props;
  const [phase] = useAnnounce("due", props.isHeld);
  const shown = phase === "shown";
  const ready = useSettled(phase);
  useEffect(() => {
    if (shown) trip.told();
  }, [shown, trip]);
  if (!shown) return null;
  const t = (key: TextKey): string => translate(lang, key);
  const close = (): void => {
    if (ready()) onClose();
  };
  const stop = (): void => {
    if (!ready()) return;
    trip.turn(false);
    onClose();
  };
  return (
    <Dialog
      veilClassName="veil"
      className="note"
      testId="quest-trip-note"
      close={{ label: t("action.close"), onClose: close }}
      described
    >
      {(titleId, textId) => (
        <>
          <NoteHead closeLabel={t("action.close")} onClose={close}>
            <h2 id={titleId}>{t("questTrip.title")}</h2>
          </NoteHead>
          <p id={textId}>{t("questTrip.text")}</p>
          <button
            type="button"
            className="button"
            data-testid="quest-trip-keep"
            data-enter=""
            onClick={close}
          >
            {t("action.continue")}
          </button>
          <button
            type="button"
            className="button button-quiet"
            data-testid="quest-trip-stop"
            onClick={stop}
          >
            {t("questTrip.stop")}
          </button>
        </>
      )}
    </Dialog>
  );
}
