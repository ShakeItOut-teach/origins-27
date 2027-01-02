import type { GuideTextKey } from "./fr/guide-page";

type GuideTerms = Readonly<Partial<Record<GuideTextKey, string>>>;

export const frGuideTerms: GuideTerms = {
  "guide.word.sugar": "[ATP|sugar]",
  "guide.word.theSugar": "[l’ATP|sugar]",
  "guide.word.someSugar": "[de l’ATP|sugar]",
  "guide.word.someBricks": "[des lipides|bricks]",
  "guide.word.ribosome": "[le {o:ribosome}|ribosome]",
  "guide.word.nursery": "[le {o:nursery}|nursery]",
  "guide.word.hunter": "[le Phagocyte|hunter]",
  "guide.word.hunters": "[{n} Phagocytes|hunter]",
  "guide.word.armored": "[le Dinoflagellé cuirassé|armored]",
  "guide.word.swift": "[le Flagellé|swift]",
  "guide.word.it": "il",
};

export const enGuideTerms: GuideTerms = {
  "guide.word.sugar": "[ATP|sugar]",
  "guide.word.theSugar": "[ATP|sugar]",
  "guide.word.someSugar": "[ATP|sugar]",
  "guide.word.someBricks": "[lipids|bricks]",
  "guide.word.hunter": "[the Phagocyte|hunter]",
  "guide.word.hunters": "[{n} Phagocytes|hunter]",
  "guide.word.armored": "[the Armoured dinoflagellate|armored]",
  "guide.word.swift": "[the Flagellate|swift]",
};
