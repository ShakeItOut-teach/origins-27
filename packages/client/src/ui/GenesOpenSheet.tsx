import type { TextKey } from "@o27/data";
import { useEffect } from "react";
import { noteGesture } from "../game/gestures";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { Dialog } from "./Dialog";
import { NoteHead } from "./NoteHead";
import "../theme/buttons.css";

export function GenesOpenSheet(props: {
  readonly lang: Lang;
  readonly onGo: () => void;
  readonly onClose: () => void;
}) {
  const { lang, onGo, onClose } = props;
  const t = (key: TextKey): string => translate(lang, key);
  useEffect(() => {
    noteGesture("genesOpen");
  }, []);
  return (
    <Dialog
      veilClassName="veil"
      className="note"
      testId="genes-open"
      close={{ label: t("action.close"), onClose }}
      described
    >
      {(titleId, textId) => (
        <>
          <NoteHead closeLabel={t("action.close")} onClose={onClose}>
            <h2 id={titleId}>{t("genes.open.title")}</h2>
          </NoteHead>
          <p id={textId}>{t("genes.open.text")}</p>
          <button
            type="button"
            className="button"
            data-testid="genes-open-go"
            data-enter=""
            onClick={() => {
              noteGesture("genesOpenGo");
              onGo();
            }}
          >
            {t("genes.open.go")}
          </button>
        </>
      )}
    </Dialog>
  );
}
