import { StrictMode } from "react";
import type { ReactNode } from "react";
import { briefly, postTo } from "./addressBoot";
import type { Browser, Server } from "./addressBoot";
import { countGesturesOn } from "./game/gestures";
import { comeBackTo, offeredOf } from "./game/keptDesk";
import { createKeptGames } from "./game/keptGames";
import type { KeptGame } from "./game/keptGames";
import type { PassageDeps } from "./game/passageCalls";
import { silencePush } from "./game/newAddressMove";
import { createPassageDesk } from "./game/passageDesk";
import { finishErasing } from "./game/passageReceive";
import { PASSAGE_KEY, leaveGone } from "./game/passageRecord";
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

export function passageDeps(room: Pick<PassageRoom, "server" | "browser">): PassageDeps {
  const { server, browser } = room;
  const { locks, now } = browser;
  const post = postTo(server, browser);
  return {
    ...{ storage: browser.storage(), post, now, crypto: window.crypto, locks },
    silence: (access) => briefly(browser, silencePush(browser.push, post, access)),
  };
}

export const finishPassage = (room: Pick<PassageRoom, "server" | "browser">): Promise<void> =>
  finishErasing(passageDeps(room));

export function enterPassage(room: PassageRoom, start: "ask" | "resume"): Promise<void> {
  const deps = passageDeps(room);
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
        leaveGone(deps.storage);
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
