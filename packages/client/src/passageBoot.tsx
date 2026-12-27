import type { ReactNode } from "react";
import type { Browser, Server } from "./addressBoot";
import { hasLeft, openPassage, passageDoor } from "./game/passageDoor";
import type { PassageDoor } from "./game/passageDoor";
import { PASSAGE_KEY, passageStart } from "./game/passageRecord";
import type { Lang } from "./game/text";
import { CrashScreen } from "./ui/CrashScreen";

export interface PassagePlace {
  readonly server: Server | null;
  readonly browser: Browser;
  readonly iphoneApp: boolean;
  readonly byLink: boolean;
  readonly userAgent: string;
  readonly lang: () => Lang;
  readonly render: (page: ReactNode) => void;
}

async function enter(place: PassagePlace, server: Server, start: "ask" | "resume"): Promise<void> {
  const { browser, iphoneApp, render } = place;
  const lang = place.lang();
  const room = await import("./passageRoom").catch(() => null);
  if (room === null) {
    render(<CrashScreen lang={lang} />);
    return new Promise(() => undefined);
  }
  const side = iphoneApp ? "app" : "browser";
  return room.enterPassage({ server, browser, side, lang, render }, start);
}

export async function settlePassage(place: PassagePlace): Promise<PassageDoor | null> {
  const { server, browser, iphoneApp, byLink } = place;
  if (server === null) return null;
  const storage = browser.storage();
  const finish = async (): Promise<void> =>
    (await import("./passageRoom")).finishPassage({ server, browser });
  const start = passageStart(storage, { newApp: iphoneApp, byLink });
  if (start === "finish") void finish().catch(() => undefined);
  else if (start !== null) await enter(place, server, start);
  window.addEventListener("storage", ({ key }) => {
    if (key === PASSAGE_KEY && hasLeft(storage)) browser.reload();
  });
  return passageDoor(place, (step) => {
    void openPassage({ storage, finish, reload: browser.reload }, step);
  });
}
