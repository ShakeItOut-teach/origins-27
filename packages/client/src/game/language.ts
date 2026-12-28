import type { TextKey } from "@o27/data";
import { createContext } from "react";
import { CALL_MS, cutLate } from "./callTime";
import { firstLanguage, isReady, otherThan, regained } from "./languageOpening";
import type { Device, LanguageParts } from "./languageOpening";
import { createPart, failedAction } from "./lazyPart";
import { deviceShelf, tabShelf } from "./shelf";
import { speak } from "./spoken";
import type { Lang } from "./spoken";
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

const downloads = (): LanguageParts => ({
  fr: createPart(() => import("@o27/data/texts-fr")),
  en: createPart(() => import("@o27/data/texts-en")),
});

export function createLanguage(device: Device, parts: LanguageParts = downloads()): Language {
  const { shelf, languages, later, reload, show } = device;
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
    const failures = state.status === "failed" ? state.tries : 0;
    hold({ to, status: "failed", tries: Math.max(failures, (asked?.tries ?? 0) + 1) });
  };
  const request = (to: Lang): void => {
    if (isReady(parts[to])) {
      settle(to);
      return;
    }
    const mine: LanguageAsk = { to, status: "waiting", tries: asked?.tries ?? 0 };
    const end = (): void => {
      const isLate = asked?.to === to && isReady(parts[to]);
      if (asked === mine || isLate) settle(to);
    };
    void parts[to].start().then(end);
    hold(mine);
    later(end, CALL_MS);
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
      const lang = await firstLanguage(device, parts, wanted, onLost);
      speaks(lang);
      if (lang === wanted) return;
      hold({ to: wanted, status: "failed", tries: 1 });
      void regained(device, parts, wanted).then(() => {
        if (speaks(wanted)) hold(null);
      });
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
      if (asked !== null) hold(isReady(parts[wanted]) ? null : { ...asked, status: "failed" });
    },
  };
}

const later = (run: () => void, ms: number): void => {
  window.setTimeout(run, ms);
};

export const deviceLanguage = (): Language =>
  createLanguage({
    shelf: deviceShelf(),
    tab: tabShelf(),
    languages: navigator.languages,
    network: window,
    later,
    answers: () =>
      fetch("/", { cache: "no-store", signal: cutLate(later) }).then(
        ({ ok }) => ok,
        () => false,
      ),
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
