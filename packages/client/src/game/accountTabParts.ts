import { createPart } from "./lazyPart";

export const profileTab = createPart(() =>
  import("../ui/ProfileTab").then((module) => module.ProfileTab),
);

export const settingsTab = createPart(() =>
  import("../ui/SettingsTab").then((module) => module.SettingsTab),
);
