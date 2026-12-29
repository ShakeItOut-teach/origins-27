import { CALL_MS } from "./callTime";
import type { Part } from "./lazyPart";
import { RETRY_MS } from "./retry";
import { readText, writeText } from "./shelf";
import type { Shelf } from "./shelf";
import type { GameTexts, Lang } from "./spoken";

export interface Device {
  readonly shelf: Shelf | null;
  readonly tab: Shelf | null;
  readonly languages: readonly string[];
  readonly network: EventTarget;
  readonly later: (run: () => void, ms: number) => void;
  readonly answers: () => Promise<boolean>;
  readonly reload: () => void;
  readonly show: (lang: Lang) => void;
}

export type LanguageParts = Readonly<Record<Lang, Part<GameTexts>>>;

export const otherThan = (lang: Lang): Lang => (lang === "fr" ? "en" : "fr");

const SLOWEST_RETRY_MS = 60_000;
const RELOADED_KEY = "o27.langue-rechargee.v1";

export const isReady = (part: Part<GameTexts>): boolean => part.read().status === "ready";
const neither = ({ fr, en }: LanguageParts): boolean => !isReady(fr) && !isReady(en);

const within = ({ later }: Pick<Device, "later">, arriving: Promise<void>): Promise<void> =>
  Promise.race([
    arriving,
    new Promise<void>((resolve) => {
      later(resolve, CALL_MS);
    }),
  ]);

const nextTry = (
  { network, later }: Pick<Device, "network" | "later">,
  { fr, en }: LanguageParts,
  lost: number,
): Promise<void> =>
  new Promise((resolve) => {
    const go = (): void => {
      network.removeEventListener("online", go);
      for (const stop of stops) stop();
      resolve();
    };
    const stops = [fr, en].map((part) =>
      part.subscribe(() => {
        if (isReady(part)) go();
      }),
    );
    network.addEventListener("online", go);
    later(go, Math.min(RETRY_MS * 2 ** lost, SLOWEST_RETRY_MS));
  });

const mayReload = async ({ tab, answers }: Device, parts: LanguageParts): Promise<boolean> =>
  neither(parts) &&
  readText(tab, RELOADED_KEY) !== "1" &&
  (await answers()) &&
  neither(parts) &&
  writeText(tab, RELOADED_KEY, "1") &&
  readText(tab, RELOADED_KEY) === "1";

export async function firstLanguage(
  device: Device,
  parts: LanguageParts,
  wanted: Lang,
  onLost: (lang: Lang) => void,
): Promise<Lang> {
  const other = otherThan(wanted);
  for (let lost = 0; ; lost += 1) {
    const first = parts[wanted].start();
    await within(device, first);
    if (!isReady(parts[wanted])) {
      const still = parts[wanted].read().status === "waiting" ? [first] : [];
      await within(device, Promise.race([parts[other].start(), ...still]));
    }
    if (!neither(parts)) {
      writeText(device.tab, RELOADED_KEY, "");
      return isReady(parts[wanted]) ? wanted : other;
    }
    device.show(wanted);
    onLost(wanted);
    await nextTry(device, parts, lost);
    if (lost > 0 && (await mayReload(device, parts))) {
      device.reload();
      return new Promise<never>(() => undefined);
    }
  }
}

export async function regained(device: Device, parts: LanguageParts, wanted: Lang): Promise<void> {
  for (let lost = 0; !isReady(parts[wanted]); lost += 1) {
    await nextTry(device, parts, lost);
    await within(device, parts[wanted].start());
  }
}
