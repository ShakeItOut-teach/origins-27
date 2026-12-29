import type { ReactNode } from "react";
import type { Browser, Server } from "./addressBoot";
import { CALL_MS } from "./game/callTime";
import { tidyAddress } from "./game/backKey";
import { recordCrash } from "./game/crash";
import type { DeviceAgent } from "./game/deviceAgent";
import { hasLeft, openPassage, passageDoor } from "./game/passageDoor";
import type { PassageDoor } from "./game/passageDoor";
import { PASSAGE_KEY, passageStart } from "./game/passageRecord";
import type { LinkReturn } from "./game/linkAddress";
import { BootWait } from "./ui/BootWait";
import { CrashScreen } from "./ui/CrashScreen";
import { ErrorBoundary } from "./ui/ErrorBoundary";
import { Spoken } from "./ui/Spoken";
import type { Speech, SpokenPage } from "./ui/Spoken";

const WAIT_MS = 400;

export interface PassagePlace extends DeviceAgent {
  readonly server: Server | null;
  readonly browser: Browser;
  readonly iphoneApp: boolean;
  readonly link: LinkReturn["kind"];
  readonly language: Speech;
  readonly render: (page: ReactNode) => void;
}

async function enter(place: PassagePlace, server: Server, start: "ask" | "resume"): Promise<void> {
  const { browser, iphoneApp, language } = place;
  const crash = <Spoken language={language} page={(lang) => <CrashScreen lang={lang} />} />;
  const render = (page: SpokenPage): void => {
    place.render(
      <ErrorBoundary fallback={crash}>
        <Spoken language={language} page={page} />
      </ErrorBoundary>,
    );
  };
  const late: SpokenPage = (lang) => <CrashScreen lang={lang} reason="late" />;
  let isWaiting = true;
  const show = (page: SpokenPage, ms: number): void => {
    browser.later(() => {
      if (isWaiting) render(page);
    }, ms);
  };
  show((lang) => <BootWait lang={lang} />, WAIT_MS);
  show(late, CALL_MS);
  const room = await import("./passageRoom").catch(() => {
    recordCrash("morceau_absent");
    return null;
  });
  isWaiting = false;
  if (room === null) {
    render(late);
    return new Promise(() => undefined);
  }
  const side = iphoneApp ? "app" : "browser";
  return room.enterPassage({ server, browser, side, render }, start);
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
    tidyAddress(browser.location.pathname);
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
