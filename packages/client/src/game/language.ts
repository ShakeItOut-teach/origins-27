import type { TextKey } from "@o27/data";
import { createContext } from "react";
import { createPart, failedAction } from "./lazyPart";
import type { Part } from "./lazyPart";
import { RETRY_MS } from "./retry";
import type { Shelf } from "./shelf";
import { speak } from "./spoken";
import type { GameTexts, Lang } from "./spoken";
import { initialLang, saveLang } from "./text";

export interface LanguageAsk {
  readonly to: Lang;
  readonly status: "waiting" | "failed";
  readonly tries: number;
}

export interface Language {
  readonly lang: () => Lang;
  readonly ask: () => LanguageAsk | null;
  readonly subscribe: (listener: () => void) => () => void;
  readonly open: (onLost: (lang: Lang) => void) => Promise<void>;
  readonly change: () => void;
  readonly again: () => void;
  readonly forget: () => void;
}

interface Device {
  readonly shelf: Shelf;
  readonly languages: readonly string[];
  readonly network: EventTarget;
  readonly later: (run: () => void, ms: number) => void;
  readonly reload: () => void;
  readonly show: (lang: Lang) => void;
}

export type LanguageParts = Readonly<Record<Lang, Part<GameTexts>>>;

const downloads = (): LanguageParts => ({
  fr: createPart(() => import("@o27/data/texts-fr")),
  en: createPart(() => import("@o27/data/texts-en")),
});

const otherThan = (lang: Lang): Lang => (lang === "fr" ? "en" : "fr");

const SLOWEST_RETRY_MS = 60_000;

const nextTry = ({ network, later }: Pick<Device, "network" | "later">, lost: number) =>
  new Promise<void>((resolve) => {
    const go = (): void => {
      network.removeEventListener("online", go);
      resolve();
    };
    network.addEventListener("online", go);
    later(go, Math.min(RETRY_MS * 2 ** lost, SLOWEST_RETRY_MS));
  });

export function createLanguage(device: Device, parts: LanguageParts = downloads()): Language {
  const { shelf, languages, reload, show } = device;
  const wanted = initialLang(shelf, languages);
  const listeners = new Set<() => void>();
  let current = wanted;
  let asked: LanguageAsk | null = null;
  const hold = (next: LanguageAsk | null): void => {
    asked = next;
    for (const listener of listeners) listener();
  };
  const speaks = (lang: Lang): boolean => {
    const state = parts[lang].read();
    if (state.status !== "ready") return false;
    speak(lang, state.value);
    current = lang;
    show(lang);
    return true;
  };
  const settle = (to: Lang): void => {
    if (speaks(to)) {
      saveLang(shelf, to);
      hold(null);
      return;
    }
    const state = parts[to].read();
    hold({ to, status: "failed", tries: state.status === "failed" ? state.tries : 1 });
  };
  const request = (to: Lang): void => {
    if (parts[to].read().status === "ready") {
      settle(to);
      return;
    }
    const loading = parts[to].start();
    hold({ to, status: "waiting", tries: asked?.tries ?? 0 });
    void loading.then(() => {
      settle(to);
    });
  };
  return {
    lang: () => current,
    ask: () => asked,
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    async open(onLost) {
      for (let lost = 0; ; lost += 1) {
        for (const lang of [wanted, otherThan(wanted)]) {
          await parts[lang].start();
          if (speaks(lang)) return;
        }
        onLost(wanted);
        await nextTry(device, lost);
      }
    },
    change() {
      if (asked?.status === "waiting") return;
      if (asked !== null && failedAction(asked.tries) === "reload") {
        saveLang(shelf, asked.to);
        reload();
        return;
      }
      request(otherThan(current));
    },
    again() {
      if (asked?.status === "failed") request(asked.to);
    },
    forget() {
      if (asked?.status === "failed") hold(null);
    },
  };
}

export const deviceLanguage = (): Language =>
  createLanguage({
    shelf: window.localStorage,
    languages: navigator.languages,
    network: window,
    later: (run, ms) => window.setTimeout(run, ms),
    reload: () => {
      window.location.reload();
    },
    show: (lang) => {
      document.documentElement.lang = lang;
    },
  });

export function askNote(ask: LanguageAsk | null): TextKey | null {
  if (ask === null) return null;
  if (ask.status === "waiting") return "language.wait";
  return failedAction(ask.tries) === "retry" ? "language.failed" : "language.stuck";
}

const SILENT: Pick<Language, "ask" | "subscribe" | "again" | "forget"> = {
  ask: () => null,
  subscribe: () => () => undefined,
  again: () => undefined,
  forget: () => undefined,
};

export const Languages = createContext(SILENT);
