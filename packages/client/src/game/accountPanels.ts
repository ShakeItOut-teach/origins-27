import type { TextKey } from "@o27/data";

export type AccountTab = "profile" | "friends" | "settings";

export type AccountPanel =
  | "home"
  | "updates"
  | "sound"
  | "zoom"
  | "notify"
  | "install"
  | "feedback"
  | "legal"
  | "stats"
  | "cheat"
  | "names"
  | "delete";

export const PANEL_TITLE: Readonly<Record<AccountPanel, TextKey>> = {
  home: "account.title",
  updates: "menu.updates",
  sound: "menu.sound",
  zoom: "menu.zoom",
  notify: "menu.notify",
  install: "menu.install",
  feedback: "feedback.title",
  legal: "menu.legal",
  stats: "menu.stats",
  cheat: "menu.cheat",
  names: "menu.names",
  delete: "menu.delete",
};
