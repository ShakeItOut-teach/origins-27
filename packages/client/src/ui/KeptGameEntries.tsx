import { enLink, frLink } from "@o27/data";
import type { LinkTextKey } from "@o27/data";
import { useContext, useSyncExternalStore } from "react";
import { pillButton } from "../game/buttonKind";
import { Kept } from "../game/keptDesk";
import type { KeptDesk } from "../game/keptDesk";
import type { KeptGame } from "../game/keptGames";
import { fillText, localeOf, translate } from "../game/text";
import type { Lang } from "../game/text";
import { useReopening } from "../game/useReopening";
import "./InstallEntry.css";

export function KeptGameEntry(props: {
  readonly desk: KeptDesk;
  readonly game: KeptGame;
  readonly lang: Lang;
}) {
  const { desk, game, lang } = props;
  const t = (key: LinkTextKey): string => (lang === "fr" ? frLink : enLink)[key];
  const { view, open } = useReopening(desk);
  const gone = view === "gone";
  const label = view === "opening" ? "link.kept.opening" : "link.kept.open";
  const date = new Intl.DateTimeFormat(localeOf(lang), { day: "numeric", month: "long" }).format(
    game.since,
  );
  return (
    <div className="install-entry" data-testid="kept-entry">
      <strong>{t(gone ? "link.kept.gone" : "link.kept.menu")}</strong>
      <span role={gone ? "alert" : undefined}>
        {gone ? t("link.kept.stays") : fillText(t("link.kept.since"), { date })}
      </span>
      {view === "failed" && (
        <span className="account-error" role="alert">
          {t("link.failed.text")}
        </span>
      )}
      <button
        type="button"
        {...pillButton("quiet", "small")}
        data-testid="kept-open"
        disabled={view === "opening"}
        onClick={() => {
          if (gone) desk.games.drop(game);
          else open(game);
        }}
      >
        {gone ? translate(lang, "action.continue") : t(label)}
      </button>
    </div>
  );
}

export function KeptGameList({ desk, lang }: { readonly desk: KeptDesk; readonly lang: Lang }) {
  const games = useSyncExternalStore(desk.games.subscribe, desk.games.list, desk.games.list);
  return games.map((game) => (
    <KeptGameEntry key={game.session.refresh} {...{ desk, game, lang }} />
  ));
}

export function KeptGameEntries({ lang }: { readonly lang: Lang }) {
  const desk = useContext(Kept);
  return desk === null ? null : <KeptGameList {...{ desk, lang }} />;
}
