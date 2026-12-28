import { useEffect, useSyncExternalStore } from "react";
import type { KeptDesk } from "../game/keptDesk";
import type { PassageDesk, PassageView } from "../game/passageDesk";
import type { PassageSide, PassageWords } from "../game/passageText";
import { KeptGameList } from "./KeptGameEntries";
import { PassageChoice, PassageErase } from "./PassageChoice";
import { PassageCode } from "./PassageCode";
import { PassageConfirm } from "./PassageConfirm";
import { PassageNote } from "./PassageNote";
import type { PassageAct, PassageNoteKind } from "./PassageNote";
import { PassageType } from "./PassageType";

export const POLL_MS = 4000;
const MINUTE_MS = 60_000;

interface Props {
  readonly desk: PassageDesk;
  readonly words: PassageWords;
  readonly now: () => number;
  readonly kept: KeptDesk;
}

function usePolling(desk: PassageDesk): void {
  useEffect(() => {
    const poll = (): void => {
      if (document.visibilityState === "visible") void desk.poll();
    };
    const timer = window.setInterval(poll, POLL_MS);
    document.addEventListener("visibilitychange", poll);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", poll);
    };
  }, [desk]);
}

const actsOf = (desk: PassageDesk): Readonly<Record<PassageAct, () => void>> => ({
  find: desk.find,
  again: desk.find,
  back: desk.bringBack,
  play: desk.play,
  cancel: desk.cancel,
  retry: desk.retry,
});

type Told = Extract<
  PassageView,
  { kind: "ask" | "loading" | "expired" | "done" | "refused" | "failed" | "gone" }
>;

function noteOf(view: Told, side: PassageSide, { games }: KeptDesk): PassageNoteKind {
  if (view.kind === "failed" && view.full) return "full";
  if (view.kind === "done" && view.stayed) return "stayed";
  if (view.kind === "done" && view.notify && side === "app") return "notify";
  if (view.kind !== "refused" || view.keep === "coming") return view.kind;
  return games.canReopen() ? "kept" : "shut";
}

function PassageMessage(
  props: Omit<Props, "now"> & { readonly view: Told; readonly busy: boolean },
) {
  const { desk, words, kept, view, busy } = props;
  const { kind } = view;
  const closes = kind === "expired" || (kind === "failed" && view.closes);
  return (
    <PassageNote
      {...{ words, busy, kind: noteOf(view, words.side, kept) }}
      onClose={closes ? desk.close : null}
      onAct={(act) => {
        actsOf(desk)[act]();
      }}
    >
      {kind === "gone" && <KeptGameList desk={kept} lang={words.lang} isAlone />}
    </PassageNote>
  );
}

export function PassageScreen({ desk, words, now, kept }: Props) {
  const view = useSyncExternalStore(desk.subscribe, desk.view, desk.view);
  const busy = useSyncExternalStore(desk.subscribe, desk.busy, desk.busy);
  usePolling(desk);
  const left = (until: number): number => Math.max(1, Math.ceil((until - now()) / MINUTE_MS));
  switch (view.kind) {
    case "code":
      return (
        <PassageCode
          {...{ words, code: view.code }}
          minutes={left(view.until)}
          onClose={desk.close}
        />
      );
    case "ready":
      return (
        <PassageNote
          {...{ words, busy, kind: "ready", minutes: left(view.until), onClose: null }}
          onAct={desk.cancel}
        />
      );
    case "type":
      return (
        <PassageType
          {...{ words, busy, code: view.code, refusal: view.refusal }}
          onClose={desk.close}
          onSend={desk.look}
        />
      );
    case "confirm":
      return (
        <PassageConfirm
          {...{ words, busy, code: view.code, minutes: view.minutes }}
          onNo={desk.close}
          onYes={() => {
            desk.give(view.code);
          }}
        />
      );
    case "choice":
      return (
        <PassageChoice {...{ words, busy, games: view }} onKeep={desk.pick} onLater={desk.close} />
      );
    case "erase":
      return <PassageErase {...{ words, busy, view }} onBack={desk.unpick} onErase={desk.erase} />;
    case "ask":
    case "loading":
    case "expired":
    case "done":
    case "refused":
    case "failed":
    case "gone":
      return <PassageMessage key={view.kind} {...{ desk, words, kept, view, busy }} />;
  }
}
