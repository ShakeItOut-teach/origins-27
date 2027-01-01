import type { GuideTextKey } from "./fr/guide-page";

type GuideTerms = Readonly<Partial<Record<GuideTextKey, string>>>;

export const frGuideTerms: GuideTerms = {
  "guide.word.sugar": "[ATP|sugar]",
  "guide.word.theSugar": "[l’ATP|sugar]",
  "guide.word.someSugar": "[de l’ATP|sugar]",
  "guide.word.someBricks": "[des lipides|bricks]",
  "guide.word.ribosome": "[le {o:ribosome}|ribosome]",
  "guide.word.nursery": "[le {o:nursery}|nursery]",
};

export const enGuideTerms: GuideTerms = {
  "guide.word.sugar": "[ATP|sugar]",
  "guide.word.theSugar": "[ATP|sugar]",
  "guide.word.someSugar": "[ATP|sugar]",
  "guide.word.someBricks": "[lipids|bricks]",
};
