import type { ReactNode } from "react";
import type { Browser, Server } from "./addressBoot";
import { CALL_MS } from "./game/callTime";
import type { DeviceAgent } from "./game/deviceAgent";
import { hasLeft, openPassage, passageDoor } from "./game/passageDoor";
import type { PassageDoor } from "./game/passageDoor";
import { PASSAGE_KEY, passageStart } from "./game/passageRecord";
import type { Lang } from "./game/text";
import { BootWait } from "./ui/BootWait";
import { CrashScreen } from "./ui/CrashScreen";

const WAIT_MS = 400;

export interface PassagePlace extends DeviceAgent {
  readonly server: Server | null;
  readonly browser: Browser;
  readonly iphoneApp: boolean;
  readonly byLink: boolean;
  readonly lang: () => Lang;
  readonly render: (page: ReactNode) => void;
}

async function enter(place: PassagePlace, server: Server, start: "ask" | "resume"): Promise<void> {
  const { browser, iphoneApp, render } = place;
  const lang = place.lang();
  let isWaiting = true;
  const show = (page: ReactNode, ms: number): void => {
    browser.later(() => {
      if (isWaiting) render(page);
    }, ms);
  };
  show(<BootWait lang={lang} />, WAIT_MS);
  show(<CrashScreen lang={lang} reason="late" />, CALL_MS);
  const room = await import("./passageRoom").catch(() => null);
  isWaiting = false;
  if (room === null) {
    render(<CrashScreen lang={lang} reason="late" />);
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
