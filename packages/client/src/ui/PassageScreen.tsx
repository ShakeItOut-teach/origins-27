import { useSyncExternalStore } from "react";
import type { KeptDesk } from "../game/keptDesk";
import type { PassageDesk, PassageMove, PassageView } from "../game/passageDesk";
import { usePassagePoll } from "../game/usePassagePoll";
import type { PassageSide, PassageWords } from "../game/passageText";
import { BootWait } from "./BootWait";
import { KeptGameList } from "./KeptGameEntries";
import { PassageChoice, PassageErase } from "./PassageChoice";
import { PassageCode } from "./PassageCode";
import { PassageConfirm } from "./PassageConfirm";
import { PassageNote } from "./PassageNote";
import type { PassageAct, PassageNoteKind } from "./PassageNote";
import { PassageType } from "./PassageType";

const MINUTE_MS = 60_000;

interface Props {
  readonly desk: PassageDesk;
  readonly words: PassageWords;
  readonly now: () => number;
  readonly kept: KeptDesk;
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
  { kind: "ask" | "expired" | "done" | "refused" | "failed" | "gone" }
>;

function noteOf(view: Told, side: PassageSide, { games }: KeptDesk): PassageNoteKind {
  if (view.kind === "failed" && view.full) return "full";
  if (view.kind === "done" && view.stayed) return "stayed";
  if (view.kind === "done" && view.notify && side === "app") return "notify";
  if (view.kind !== "refused" || view.keep === "coming") return view.kind;
  return games.canReopen() ? "kept" : "shut";
}

function PassageMessage(
  props: Omit<Props, "now"> & { readonly view: Told; readonly waits: PassageMove | null },
) {
  const { desk, words, kept, view, waits } = props;
  const { kind } = view;
  const closes = kind === "expired" || (kind === "failed" && view.closes);
  return (
    <PassageNote
      {...{ words, waits, kind: noteOf(view, words.side, kept) }}
      onClose={closes ? desk.close : null}
      onAct={(act) => {
        actsOf(desk)[act]();
      }}
    >
      {kind === "gone" && <KeptGameList desk={kept} lang={words.lang} isAlone />}
    </PassageNote>
  );
}

const isPolled = ({ kind }: PassageView, waits: PassageMove | null): boolean =>
  waits === null && (kind === "code" || kind === "ready");

export function PassageScreen({ desk, words, now, kept }: Props) {
  const view = useSyncExternalStore(desk.subscribe, desk.view, desk.view);
  const waits = useSyncExternalStore(desk.subscribe, desk.waits, desk.waits);
  const isLost = usePassagePoll(desk, isPolled(view, waits));
  const left = (until: number): number => Math.max(1, Math.ceil((until - now()) / MINUTE_MS));
  switch (view.kind) {
    case "code":
      return (
        <PassageCode
          {...{ words, waits, isLost, code: view.code }}
          minutes={left(view.until)}
          onClose={desk.close}
        />
      );
    case "ready":
      return (
        <PassageNote
          {...{
            words,
            waits,
            kind: isLost ? "lost" : "ready",
            minutes: left(view.until),
            onClose: null,
          }}
          onAct={desk.cancel}
        />
      );
    case "type":
      return (
        <PassageType
          {...{ words, waits, code: view.code, refusal: view.refusal }}
          onClose={desk.close}
          onSend={desk.look}
        />
      );
    case "confirm":
      return (
        <PassageConfirm
          {...{ words, waits, code: view.code, minutes: view.minutes }}
          onNo={desk.close}
          onYes={() => {
            desk.give(view.code);
          }}
        />
      );
    case "choice":
      return (
        <PassageChoice {...{ words, waits, games: view }} onKeep={desk.pick} onLater={desk.close} />
      );
    case "erase":
      return <PassageErase {...{ words, waits, view }} onBack={desk.unpick} onErase={desk.erase} />;
    case "loading":
      return <BootWait lang={words.lang} />;
    case "ask":
    case "expired":
    case "done":
    case "refused":
    case "failed":
    case "gone":
      return <PassageMessage key={view.kind} {...{ desk, words, kept, view, waits }} />;
  }
}
