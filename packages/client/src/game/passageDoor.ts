import { isIphoneOrIpad } from "./deviceAgent";
import type { DeviceAgent } from "./deviceAgent";
import { readPassage, savePassage } from "./passageRecord";
import type { Passage } from "./passageRecord";
import type { SessionStorage } from "./session";

export interface PassageDoor {
  readonly side: "app" | "browser";
  readonly browser: "safari" | "chrome" | "other";
  readonly open: (step: "find" | "type") => void;
}

const LEFT: ReadonlySet<Passage["step"] | undefined> = new Set(["give", "swap", "gone"]);

export const hasLeft = (storage: SessionStorage): boolean => LEFT.has(readPassage(storage)?.step);

const SAFARI = /Version\/[\d.]+ (Mobile\/\w+ )?Safari\/[\d.]+$/;

export function passageDoor(
  place: DeviceAgent & { readonly iphoneApp: boolean },
  open: PassageDoor["open"],
): PassageDoor | null {
  if (place.iphoneApp) return { side: "app", browser: "safari", open };
  if (!isIphoneOrIpad(place)) return null;
  const isChrome = place.userAgent.includes("CriOS/");
  const browser = isChrome ? "chrome" : SAFARI.test(place.userAgent) ? "safari" : "other";
  return { side: "browser", browser, open };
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
