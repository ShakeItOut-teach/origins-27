import { enGuardGestures } from "./i18n/en/guard-gestures";
import { enGuardStats } from "./i18n/en/guard-stats";
import { enGuardCheat } from "./i18n/en/guard-cheat";
import { enGuardNames } from "./i18n/en/guard-names";
import { enGuardRhythm } from "./i18n/en/guard-rhythm";
import { frGuardGestures } from "./i18n/fr/guard-gestures";
import { frGuardStats } from "./i18n/fr/guard-stats";
import { frGuardCheat } from "./i18n/fr/guard-cheat";
import { frGuardNames } from "./i18n/fr/guard-names";
import { frGuardRhythm } from "./i18n/fr/guard-rhythm";

export const frGuard = {
  ...frGuardGestures,
  ...frGuardStats,
  ...frGuardCheat,
  ...frGuardNames,
  ...frGuardRhythm,
} as const;

export type GuardTextKey = keyof typeof frGuard;

export const enGuard = {
  ...enGuardGestures,
  ...enGuardStats,
  ...enGuardCheat,
  ...enGuardNames,
  ...enGuardRhythm,
} as const satisfies Record<GuardTextKey, string>;
