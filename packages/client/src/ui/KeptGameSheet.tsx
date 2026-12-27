import { enLink, frLink } from "@o27/data";
import type { LinkTextKey } from "@o27/data";
import { pillButton, plainButton } from "../game/buttonKind";
import type { KeptDesk } from "../game/keptDesk";
import type { KeptGame } from "../game/keptGames";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { useReopening } from "../game/useReopening";
import { Dialog } from "./Dialog";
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
  const opening = view === "opening";
  const gone = view === "gone";
  const leave = (): void => {
    if (gone) desk.games.drop(game);
    onClose();
  };
  return (
    <Dialog
      veilClassName="veil veil-bottom link-arrival"
      className="sheet"
      testId="kept-game"
      close={{ label: translate(lang, "action.close"), onClose: leave }}
    >
      {(titleId) => (
        <>
          <div className="sheet-head sheet-head-plain">
            <div>
              <h2 id={titleId}>{t(gone ? "link.kept.gone" : "link.kept.title")}</h2>
            </div>
          </div>
          {gone ? (
            <p className="sheet-role" role="alert">
              {t("link.kept.stays")}
            </p>
          ) : (
            <>
              <p className="sheet-role">{t("link.kept.text")}</p>
              <p className="sheet-role">{t("link.kept.where")}</p>
            </>
          )}
          <div className="account-form">
            {view === "failed" && (
              <p className="account-error" role="alert">
                {t("link.failed.text")}
              </p>
            )}
            <button
              type="button"
              {...pillButton("main")}
              data-testid="kept-game-continue"
              disabled={opening}
              onClick={leave}
            >
              {translate(lang, "action.continue")}
            </button>
            {!gone && (
              <button
                type="button"
                {...plainButton("link")}
                data-testid="kept-game-back"
                disabled={opening}
                onClick={() => {
                  open(game);
                }}
              >
                {t(opening ? "link.kept.opening" : "link.kept.back")}
              </button>
            )}
          </div>
        </>
      )}
    </Dialog>
  );
}
