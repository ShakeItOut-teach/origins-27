import { StrictMode } from "react";
import type { ReactNode } from "react";
import { postTo } from "./addressBoot";
import type { Browser, Server } from "./addressBoot";
import { countGesturesOn } from "./game/gestures";
import { comeBackTo, offeredOf } from "./game/keptDesk";
import { createKeptGames } from "./game/keptGames";
import type { KeptGame } from "./game/keptGames";
import type { PassageDeps } from "./game/passageCalls";
import { createPassageDesk } from "./game/passageDesk";
import { finishErasing } from "./game/passageReceive";
import { PASSAGE_KEY, dropPassage } from "./game/passageRecord";
import { isFormerHost } from "./game/newAddress";
import { SESSION_KEY, loadSession } from "./game/session";
import type { PassageSide } from "./game/passageText";
import type { Lang } from "./game/text";
import { PassageScreen } from "./ui/PassageScreen";

export interface PassageRoom {
  readonly server: Server;
  readonly browser: Browser;
  readonly side: PassageSide;
  readonly lang: Lang;
  readonly render: (page: ReactNode) => void;
}

function depsOf({ server, browser }: Pick<PassageRoom, "server" | "browser">): PassageDeps {
  const { locks, now } = browser;
  const storage = browser.storage();
  return { storage, post: postTo(server, browser), now, crypto: window.crypto, locks };
}

export const finishPassage = (room: Pick<PassageRoom, "server" | "browser">): Promise<void> =>
  finishErasing(depsOf(room));

export function enterPassage(room: PassageRoom, start: "ask" | "resume"): Promise<void> {
  const deps = depsOf(room);
  const { side, lang, browser } = room;
  countGesturesOn(deps.storage);
  return new Promise((resolve) => {
    const others = (event: StorageEvent): void => {
      if (event.key === PASSAGE_KEY) browser.reload();
    };
    window.addEventListener("storage", others);
    const desk = createPassageDesk(deps, start, () => {
      window.removeEventListener("storage", others);
      resolve();
    });
    const games = createKeptGames({
      ...deps,
      former: isFormerHost(browser.location.hostname),
      held: () => loadSession(deps.storage, SESSION_KEY),
    });
    const kept = {
      games: offeredOf(games),
      onOpened: (game: KeptGame) => {
        dropPassage(deps.storage);
        comeBackTo(window.localStorage, game);
        browser.reload();
      },
    };
    room.render(
      <StrictMode>
        <PassageScreen {...{ desk, kept, words: { lang, side } }} now={deps.now} />
      </StrictMode>,
    );
  });
}
