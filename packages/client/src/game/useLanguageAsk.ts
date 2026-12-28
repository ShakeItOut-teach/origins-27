import { useContext, useEffect, useSyncExternalStore } from "react";
import { Languages } from "./language";
import type { LanguageAsk } from "./language";

export function useLanguageAsk(): LanguageAsk | null {
  const language = useContext(Languages);
  useEffect(() => {
    window.addEventListener("online", language.again);
    return () => {
      window.removeEventListener("online", language.again);
      language.forget();
    };
  }, [language]);
  return useSyncExternalStore(language.subscribe, language.ask, language.ask);
}
