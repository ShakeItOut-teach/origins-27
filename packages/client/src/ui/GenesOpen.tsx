import type { TextKey } from "@o27/data";
import { useEffect, useState } from "react";
import { closeFirstRow } from "../game/geneWindow";
import { noteGesture } from "../game/gestures";
import { useScreenBusy } from "../game/screenBusy";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { Dialog } from "./Dialog";
import { GlyphClose } from "./GlyphClose";
import "../theme/buttons.css";
import "./GenesOpen.css";

export function GenesOpenSheet(props: {
  readonly lang: Lang;
  readonly onGo: () => void;
  readonly onClose: () => void;
}) {
  const { lang, onGo, onClose } = props;
  const t = (key: TextKey): string => translate(lang, key);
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
          <div className="genes-open-head">
            <h2 id={titleId}>{t("genes.open.title")}</h2>
            <GlyphClose label={t("action.close")} onClose={onClose} />
          </div>
          <p id={textId}>{t("genes.open.text")}</p>
          <button
            type="button"
            className="button"
            data-testid="genes-open-go"
            data-enter=""
            onClick={onGo}
          >
            {t("genes.open.go")}
          </button>
        </>
      )}
    </Dialog>
  );
}

export function GenesOpen(props: {
  readonly lang: Lang;
  readonly season: number;
  readonly onGo: () => void;
}) {
  const { lang, season, onGo } = props;
  const [shown, setShown] = useState(false);
  const busy = useScreenBusy(!shown);
  useEffect(() => {
    if (busy || shown) return;
    noteGesture("genesOpen");
    setShown(true);
  }, [busy, shown]);
  if (!shown) return null;
  const close = (): void => {
    closeFirstRow(season);
  };
  return (
    <GenesOpenSheet
      lang={lang}
      onGo={() => {
        noteGesture("genesOpenGo");
        close();
        onGo();
      }}
      onClose={close}
    />
  );
}
