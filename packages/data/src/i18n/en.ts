/**
 * English texts, in plain words. Same keys as fr.ts, enforced by the compiler.
 * Rangés par thème dans `en/`, comme `fr/` ; ce fichier les assemble.
 */
import type { TextKey } from "./fr";
import { enCell } from "./en/cell";
import { enTroops } from "./en/troops";
import { enMap } from "./en/map";
import { enRivals } from "./en/rivals";
import { enRanking } from "./en/ranking";
import { enAlliance } from "./en/alliance";
import { enGazette } from "./en/gazette";
import { enGuide } from "./en/guide";
import { enAccount } from "./en/account";
import { enDisplay } from "./en/display";
import { enClosing } from "./en/closing";
import { enTree } from "./en/tree";
import { enTabs } from "./en/tabs";
import { enTutorials } from "./en/tutorials";

export const en = {
  ...enCell,
  ...enTroops,
  ...enMap,
  ...enRivals,
  ...enRanking,
  ...enAlliance,
  ...enGazette,
  ...enGuide,
  ...enAccount,
  ...enDisplay,
  ...enClosing,
  ...enTree,
  ...enTabs,
  ...enTutorials,
} as const satisfies Record<TextKey, string>;
