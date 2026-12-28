import type { ReactNode } from "react";
import type { Browser, Server } from "./addressBoot";
import { CALL_MS } from "./game/callTime";
import { recordCrash } from "./game/crash";
import type { DeviceAgent } from "./game/deviceAgent";
import { hasLeft, openPassage, passageDoor } from "./game/passageDoor";
import type { PassageDoor } from "./game/passageDoor";
import { PASSAGE_KEY, passageStart } from "./game/passageRecord";
import type { LinkReturn } from "./game/linkAddress";
import type { Lang } from "./game/text";
import { BootWait } from "./ui/BootWait";
import { CrashScreen } from "./ui/CrashScreen";
import { ErrorBoundary } from "./ui/ErrorBoundary";

const WAIT_MS = 400;

export interface PassagePlace extends DeviceAgent {
  readonly server: Server | null;
  readonly browser: Browser;
  readonly iphoneApp: boolean;
  readonly link: LinkReturn["kind"];
  readonly lang: () => Lang;
  readonly render: (page: ReactNode) => void;
}

async function enter(place: PassagePlace, server: Server, start: "ask" | "resume"): Promise<void> {
  const { browser, iphoneApp } = place;
  const lang = place.lang();
  document.documentElement.lang = lang;
  const render = (page: ReactNode): void => {
    place.render(<ErrorBoundary fallback={<CrashScreen lang={lang} />}>{page}</ErrorBoundary>);
  };
  let isWaiting = true;
  const show = (page: ReactNode, ms: number): void => {
    browser.later(() => {
      if (isWaiting) render(page);
    }, ms);
  };
  show(<BootWait lang={lang} />, WAIT_MS);
  show(<CrashScreen lang={lang} reason="late" />, CALL_MS);
  const room = await import("./passageRoom").catch(() => {
    recordCrash("morceau_absent");
    return null;
  });
  isWaiting = false;
  if (room === null) {
    render(<CrashScreen lang={lang} reason="late" />);
    return new Promise(() => undefined);
  }
  const side = iphoneApp ? "app" : "browser";
  return room.enterPassage({ server, browser, side, lang, render }, start);
}

export async function settlePassage(place: PassagePlace): Promise<PassageDoor | null> {
  const { server, browser, iphoneApp, link } = place;
  if (server === null) return null;
  const storage = browser.storage();
  const finish = async (): Promise<void> =>
    (await import("./passageRoom")).finishPassage({ server, browser });
  const hasLocks = browser.locks !== undefined;
  const start = passageStart(storage, { newApp: iphoneApp && hasLocks, link });
  if (start === "resume" && link === "refused") {
    window.history.replaceState(null, "", browser.location.pathname);
    browser.reload();
    return new Promise<never>(() => undefined);
  }
  if (start === "finish") void finish().catch(() => undefined);
  else if (start !== null) await enter(place, server, start);
  window.addEventListener("storage", ({ key }) => {
    if (key === PASSAGE_KEY && hasLeft(storage)) browser.reload();
  });
  if (!hasLocks) return null;
  return passageDoor(place, (step) =>
    openPassage({ storage, finish, reload: browser.reload }, step),
  );
}
