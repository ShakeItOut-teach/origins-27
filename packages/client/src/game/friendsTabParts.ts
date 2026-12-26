import { createPart } from "./lazyPart";

export const friendsTab = createPart(() =>
  import("../ui/FriendsTab").then((module) => module.FriendsTab),
);

export const capsuleOpening = createPart(() =>
  import("../ui/CapsuleOpening").then((module) => module.CapsuleOpening),
);
