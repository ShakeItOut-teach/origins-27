import { enGuardGestures } from "./i18n/en/guard-gestures";
import { enGuardStats } from "./i18n/en/guard-stats";
import { enGuardCheat } from "./i18n/en/guard-cheat";
import { frGuardGestures } from "./i18n/fr/guard-gestures";
import { frGuardStats } from "./i18n/fr/guard-stats";
import { frGuardCheat } from "./i18n/fr/guard-cheat";

export const frGuard = {
  ...frGuardGestures,
  ...frGuardStats,
  ...frGuardCheat,
} as const;

export type GuardTextKey = keyof typeof frGuard;

export const enGuard = {
  ...enGuardGestures,
  ...enGuardStats,
  ...enGuardCheat,
} as const satisfies Record<GuardTextKey, string>;
