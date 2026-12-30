import { enLink, frLink } from "@o27/data";
import type { LinkTextKey } from "@o27/data";
import { useEffect, useRef } from "react";
import { pillButton } from "../game/buttonKind";
import { noteGesture } from "../game/gestures";
import type { KeptDesk } from "../game/keptDesk";
import type { KeptGame } from "../game/keptGames";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { useReopening } from "../game/useReopening";
import { Dialog } from "./Dialog";
import { GlyphClose } from "./GlyphClose";
import { KeptGameTrouble } from "./KeptGameTrouble";
import "./LinkArrivalSheet.css";

export function KeptGameSheet(props: {
  readonly desk: KeptDesk;
  readonly game: KeptGame;
  readonly lang: Lang;
  readonly onClose: () => void;
}) {
  const { desk, game, lang, onClose } = props;
  const t = (key: LinkTextKey): string => (lang === "fr" ? frLink : enLink)[key];
  const { view, open } = useReopening(desk);
  const goOn = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    noteGesture("keptGameSeen");
  }, []);
  const opening = view === "opening";
  const gone = view === "gone";
  const close = translate(lang, "action.close");
  const leave = (): void => {
    if (gone) desk.games.drop(game);
    onClose();
  };
  return (
    <Dialog
      veilClassName="veil veil-bottom link-arrival"
      className="sheet"
      testId="kept-game"
      isFront
      close={{ label: close, onClose: leave }}
      initialFocus={goOn}
    >
      {(titleId) => (
        <>
          <div className="sheet-head sheet-head-plain">
            <div>
              <h2 id={titleId}>{t(gone ? "link.kept.gone" : "link.kept.title")}</h2>
            </div>
            <GlyphClose label={close} onClose={leave} />
          </div>
          {gone ? (
            <p className="sheet-role" role="alert">
              {t("link.kept.lost")} {t("link.kept.stays")}
            </p>
          ) : (
            <>
              <p className="sheet-role">{t("link.kept.text")}</p>
              <p className="sheet-role">{t("link.kept.where")}</p>
            </>
          )}
          <div className="account-form">
            <KeptGameTrouble view={view} t={t} />
            <button
              ref={goOn}
              type="button"
              {...pillButton("main")}
              data-testid="kept-game-continue"
              onClick={leave}
            >
              {translate(lang, "action.continue")}
            </button>
            {!gone && (
              <button
                type="button"
                {...pillButton("quiet")}
                data-testid="kept-game-back"
                disabled={opening}
                onClick={() => {
                  open(game);
                }}
              >
                {t(opening ? "link.kept.back.wait" : "link.kept.back")}
              </button>
            )}
          </div>
        </>
      )}
    </Dialog>
  );
}
