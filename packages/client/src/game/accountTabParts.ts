import { createPart } from "./lazyPart";

export const profileTab = createPart(() =>
  import("../ui/ProfileTab").then((module) => module.ProfileTab),
);

export const friendsTab = createPart(() =>
  import("../ui/FriendsTab").then((module) => module.FriendsTab),
);

export const capsuleOpening = createPart(() =>
  import("../ui/CapsuleOpening").then((module) => module.CapsuleOpening),
);

export const settingsTab = createPart(() =>
  import("../ui/SettingsTab").then((module) => module.SettingsTab),
);
