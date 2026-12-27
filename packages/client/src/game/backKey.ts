import { useEffect, useEffectEvent } from "react";
import { BACK_MARK } from "./backMark";

export interface BackPage {
  readonly history: Pick<History, "pushState" | "back">;
  readonly addEventListener: (type: "popstate", listener: () => void) => void;
  readonly removeEventListener: (type: "popstate", listener: () => void) => void;
}

export type HoldBack = (onBack: () => void) => () => void;

export function createBackKey(page: BackPage, later: (run: () => void) => void): HoldBack {
  let isPushed = false;
  let told: (() => void) | null = null;
  const left = (): void => {
    const tell = told;
    isPushed = false;
    told = null;
    page.removeEventListener("popstate", left);
    tell?.();
  };
  return (onBack) => {
    told = onBack;
    if (!isPushed) {
      isPushed = true;
      page.history.pushState(BACK_MARK, "");
      page.addEventListener("popstate", left);
    }
    return () => {
      if (told === onBack) told = null;
      later(() => {
        if (told !== null || !isPushed) return;
        isPushed = false;
        page.removeEventListener("popstate", left);
        page.history.back();
      });
    };
  };
}

let ofWindow: HoldBack | null = null;

export function useBackKey(onBack: () => void): void {
  const tell = useEffectEvent(onBack);
  useEffect(() => {
    ofWindow ??= createBackKey(window, (run) => {
      setTimeout(run, 0);
    });
    return ofWindow(() => {
      tell();
    });
  }, []);
}
