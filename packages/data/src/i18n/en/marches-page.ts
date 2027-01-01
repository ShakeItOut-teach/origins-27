import type { MarchTextKey } from "../fr/marches-page";

export const enMarchesPage: Readonly<Record<MarchTextKey, string>> = {
  "march.all": "Your marches",
  "march.balanced": "Balanced",
  "march.custom": "Custom",
  "march.name": "March {n}",
  "march.ready": "Ready",
  "march.short": "{n} missing",
  "march.empty": "Empty",
  "march.out": "Out: {t}",
  "march.noHero": "No hero",
  "march.save": "Save",
  "march.pick": "Leave with a march",
  "march.leads": "Leads march {n}",
  "march.noteBalanced":
    "Balanced: the game splits your free cells into equal marches, each able to attack and carry.",
  "march.noteCustom": "Custom: touch a march to choose its hero and its cells. It stays saved.",
  "march.leaves.one": "This march is missing {n} daughter cell: it leaves with the rest.",
  "march.leaves.other": "This march is missing {n} daughter cells: it leaves with the rest.",
  "guard.hero": "Defending hero",
  "guard.placed": "Posted cells",
  "guard.none": "None",
  "guard.change": "Post cells",
  "guard.best": "The best ones",
  "guard.stays": "A posted cell never leaves.",
  "guard.home": "Cells that stay home defend too.",
};
