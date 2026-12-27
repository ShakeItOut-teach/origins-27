import { readPassage, savePassage } from "./passageRecord";
import type { Passage } from "./passageRecord";
import type { SessionStorage } from "./session";

export interface PassageDoor {
  readonly side: "app" | "browser";
  readonly browser: "safari" | "chrome";
  readonly open: (step: "find" | "type") => void;
}

const LEFT: ReadonlySet<Passage["step"] | undefined> = new Set(["give", "swap", "gone"]);

export const hasLeft = (storage: SessionStorage): boolean => LEFT.has(readPassage(storage)?.step);

export function passageDoor(
  place: { readonly iphoneApp: boolean; readonly userAgent: string },
  open: PassageDoor["open"],
): PassageDoor | null {
  if (!place.iphoneApp && !/iphone|ipad|ipod/i.test(place.userAgent)) return null;
  const browser = /crios/i.test(place.userAgent) ? "chrome" : "safari";
  return { side: place.iphoneApp ? "app" : "browser", browser, open };
}

export async function openPassage(
  deps: {
    readonly storage: SessionStorage;
    readonly finish: () => Promise<void>;
    readonly reload: () => void;
  },
  step: "find" | "type",
): Promise<void> {
  const { storage, finish, reload } = deps;
  if (readPassage(storage)?.step === "erase") await finish().catch(() => undefined);
  if (readPassage(storage) === null) savePassage(storage, { step });
  reload();
}
