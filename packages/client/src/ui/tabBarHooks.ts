/**
 * Ce que la barre des onglets écoute en plus des touchers : le clavier sur ordinateur (QV-03) et
 * la pastille « rien ne tourne » qui s'allume ou s'éteint (QV-02), comptées comme gestes (C-17).
 * Les décisions sont dans `game/shortcuts.ts` et `game/tabs.ts` ; ici, seulement le branchement.
 */
import { useEffect, useRef } from "react";
import { noteGesture } from "../game/gestures";
import { firstEnabled, shortcutGesture, shortcutOf } from "../game/shortcuts";
import { idleCount, idleGesture } from "../game/tabs";
import type { Tab, Waiting } from "../game/tabs";

/** Le dialogue ouvert le plus haut, s'il y en a un. */
function topDialog(): HTMLElement | null {
  const dialogs = document.querySelectorAll<HTMLElement>('[aria-modal="true"]');
  return dialogs[dialogs.length - 1] ?? null;
}

export function useKeyShortcuts(tabs: readonly Tab[], onPick: (tab: Tab) => void): void {
  const latest = useRef({ tabs, onPick });
  useEffect(() => {
    latest.current = { tabs, onPick };
  });
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.defaultPrevented) return;
      const target = event.target instanceof HTMLElement ? event.target : null;
      const dialog = topDialog();
      const shortcut = shortcutOf({
        key: event.key,
        ctrlKey: event.ctrlKey,
        metaKey: event.metaKey,
        altKey: event.altKey,
        tag: target?.tagName ?? "",
        editable: target?.isContentEditable ?? false,
        dialogOpen: dialog !== null,
        inDialog: target !== null && dialog?.contains(target) === true,
      });
      if (shortcut === null) return;
      if (shortcut.kind === "tab") {
        const tab = latest.current.tabs[shortcut.index];
        if (tab === undefined) return;
        latest.current.onPick(tab);
      } else {
        const buttons = dialog?.querySelectorAll<HTMLButtonElement>("[data-enter]") ?? [];
        const button = firstEnabled([...buttons]);
        if (button === null) return;
        button.click();
      }
      event.preventDefault();
      noteGesture(shortcutGesture(shortcut));
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
    };
  }, []);
}

/** Compte la pastille « rien ne tourne » quand elle s'allume, et quand elle s'éteint. */
export function useIdleMeasure(waiting: Partial<Record<Tab, Waiting>>): void {
  const idle = idleCount(waiting);
  const before = useRef(0);
  useEffect(() => {
    const change = idleGesture(before.current, idle);
    before.current = idle;
    if (change !== null) noteGesture(change.gesture, change.count);
  }, [idle]);
}
