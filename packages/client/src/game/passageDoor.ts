import { isIphoneOrIpad } from "./deviceAgent";
import type { DeviceAgent } from "./deviceAgent";
import { readPassage, savePassage } from "./passageRecord";
import type { Passage } from "./passageRecord";
import type { SessionStorage } from "./session";

export type PassageStep = "find" | "type";
export type PassageOpened = "open" | "failed" | "full";

export interface PassageDoor {
  readonly side: "app" | "browser";
  readonly browser: "safari" | "chrome" | "other";
  readonly open: (step: PassageStep) => Promise<PassageOpened>;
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
  step: PassageStep,
): Promise<PassageOpened> {
  const { storage, finish, reload } = deps;
  if (readPassage(storage)?.step === "erase") await finish().catch(() => undefined);
  const held = readPassage(storage)?.step;
  if (held === "erase") return "failed";
  try {
    if (held === undefined) savePassage(storage, { step });
  } catch {
    return "full";
  }
  reload();
  return "open";
}
