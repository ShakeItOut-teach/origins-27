/**
 * Textes français, en mots simples. Chaque clé doit exister aussi dans en.ts.
 * Ils sont rangés par thème dans `fr/` ; ce fichier les assemble.
 */
import { frCell } from "./fr/cell";
import { frTroops } from "./fr/troops";
import { frMap } from "./fr/map";
import { frRivals } from "./fr/rivals";
import { frRanking } from "./fr/ranking";
import { frAlliance } from "./fr/alliance";
import { frGazette } from "./fr/gazette";
import { frGuide } from "./fr/guide";
import { frAccount } from "./fr/account";
import { frDisplay } from "./fr/display";
import { frClosing } from "./fr/closing";
import { frTree } from "./fr/tree";
import { frTabs } from "./fr/tabs";
import { frTutorials } from "./fr/tutorials";

export const fr = {
  ...frCell,
  ...frTroops,
  ...frMap,
  ...frRivals,
  ...frRanking,
  ...frAlliance,
  ...frGazette,
  ...frGuide,
  ...frAccount,
  ...frDisplay,
  ...frClosing,
  ...frTree,
  ...frTabs,
  ...frTutorials,
} as const;

export type TextKey = keyof typeof fr;
