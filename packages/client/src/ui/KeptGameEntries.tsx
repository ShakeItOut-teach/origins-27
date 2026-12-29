import { enLink, frLink } from "@o27/data";
import type { LinkTextKey } from "@o27/data";
import { useContext, useState, useSyncExternalStore } from "react";
import { pillButton } from "../game/buttonKind";
import { Kept } from "../game/keptDesk";
import type { KeptDesk } from "../game/keptDesk";
import type { KeptGame } from "../game/keptGames";
import { fillText, localeOf } from "../game/text";
import type { Lang } from "../game/text";
import { useBackKey } from "../game/useBackKey";
import { useReopening } from "../game/useReopening";
import { KeptGameTrouble } from "./KeptGameTrouble";
import "../theme/buttons.css";
import "./InstallEntry.css";

interface EntryProps {
  readonly desk: KeptDesk;
  readonly game: KeptGame;
  readonly lang: Lang;
  readonly isAlone?: boolean | undefined;
}

type Say = (key: LinkTextKey) => string;

const sayIn =
  (lang: Lang): Say =>
  (key) =>
    (lang === "fr" ? frLink : enLink)[key];

function heldSince(lang: Lang, since: number): string {
  const day = { day: "numeric", month: "long" } as const;
  const hour = { hour: "2-digit", minute: "2-digit", hourCycle: "h23" } as const;
  return new Intl.DateTimeFormat(localeOf(lang), { ...day, ...hour }).format(since);
}

function EntryButton(props: {
  readonly id: string;
  readonly label: string;
  readonly kind?: "quiet" | "danger";
  readonly disabled?: boolean;
  readonly onPress: () => void;
}) {
  const { id, label, kind = "quiet", disabled = false, onPress } = props;
  return (
    <button
      type="button"
      {...pillButton(kind, "small")}
      data-testid={id}
      disabled={disabled}
      onClick={onPress}
    >
      {label}
    </button>
  );
}

function GoneEntry(props: {
  readonly t: Say;
  readonly isAlone: boolean;
  readonly onDrop: () => void;
}) {
  const { t, isAlone, onDrop } = props;
  return (
    <>
      <strong>{t("link.kept.gone")}</strong>
      <span role="alert">
        {isAlone ? t("link.kept.lostAlone") : `${t("link.kept.lost")} ${t("link.kept.stays")}`}
      </span>
      <EntryButton id="kept-drop" label={t("link.kept.remove")} onPress={onDrop} />
    </>
  );
}

export function KeptGameEntry({ desk, game, lang, isAlone = false }: EntryProps) {
  const t = sayIn(lang);
  const { view, open } = useReopening(desk);
  const [isRemoving, setRemoving] = useState(false);
  const opening = view === "opening";
  const drop = (): void => {
    desk.games.drop(game);
  };
  const ask = (asked: boolean) => (): void => {
    setRemoving(asked);
  };
  useBackKey(ask(false), Number(isRemoving));
  return (
    <div className="install-entry" data-testid="kept-entry">
      {view === "gone" ? (
        <GoneEntry {...{ t, isAlone }} onDrop={drop} />
      ) : (
        <>
          <strong>{t("link.kept.menu")}</strong>
          <span>
            {fillText(t(isAlone ? "link.kept.alone" : "link.kept.since"), {
              date: heldSince(lang, game.since),
            })}
          </span>
          <KeptGameTrouble view={view} t={t} />
          {isRemoving ? (
            <>
              <span role="alert">{t("link.kept.forget.text")}</span>
              <EntryButton
                id="kept-forget-no"
                label={t("link.kept.forget.no")}
                onPress={ask(false)}
              />
              <EntryButton
                {...{ id: "kept-forget-yes", kind: "danger", onPress: drop }}
                label={t("link.kept.forget")}
              />
            </>
          ) : (
            <>
              <EntryButton
                {...{ id: "kept-open", disabled: opening }}
                label={t(opening ? "link.kept.open.wait" : "link.kept.open")}
                onPress={() => {
                  open(game);
                }}
              />
              <EntryButton
                {...{ id: "kept-forget", disabled: opening, onPress: ask(true) }}
                label={t("link.kept.forget")}
              />
            </>
          )}
        </>
      )}
    </div>
  );
}

const useKeptList = ({ games }: KeptDesk): readonly KeptGame[] =>
  useSyncExternalStore(games.subscribe, games.list, games.list);

export function KeptGameList({ desk, lang, isAlone }: Omit<EntryProps, "game">) {
  return useKeptList(desk).map((game) => (
    <KeptGameEntry key={String(game.since)} {...{ desk, game, lang, isAlone }} />
  ));
}

export function KeptGameEntries({ lang }: { readonly lang: Lang }) {
  const desk = useContext(Kept);
  return desk === null ? null : <KeptGameList {...{ desk, lang }} />;
}
