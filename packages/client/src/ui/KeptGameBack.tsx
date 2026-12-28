import { enLink, frLink } from "@o27/data";
import type { LinkTextKey } from "@o27/data";
import { pillButton } from "../game/buttonKind";
import type { KeptDesk } from "../game/keptDesk";
import type { KeptGame } from "../game/keptGames";
import type { Lang } from "../game/text";
import { useReopening } from "../game/useReopening";
import { KeptGameTrouble } from "./KeptGameTrouble";

export function KeptGameBack(props: {
  readonly desk: KeptDesk;
  readonly game: KeptGame;
  readonly lang: Lang;
}) {
  const { desk, game, lang } = props;
  const t = (key: LinkTextKey): string => (lang === "fr" ? frLink : enLink)[key];
  const { view, open } = useReopening(desk);
  const gone = view === "gone";
  const opening = view === "opening";
  const label = opening ? "link.kept.back.wait" : "link.kept.back";
  return (
    <div className="account-form">
      {gone ? (
        <p key="gone" className="sheet-role" role="alert">
          {t("link.kept.lostAlone")}
        </p>
      ) : (
        <p key="menu" className="sheet-role">
          {t("link.kept.menu")}
        </p>
      )}
      <KeptGameTrouble view={view} t={t} />
      <button
        type="button"
        {...pillButton("quiet")}
        data-testid={gone ? "kept-drop" : "kept-back"}
        disabled={opening}
        onClick={() => {
          if (gone) desk.games.drop(game);
          else open(game);
        }}
      >
        {t(gone ? "link.kept.remove" : label)}
      </button>
    </div>
  );
}
