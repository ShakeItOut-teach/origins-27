import type { UpdateTextKey } from "./fr/updates";

type UpdateScienceTexts = Readonly<Partial<Record<UpdateTextKey, string>>>;

export const frUpdatesScience: UpdateScienceTexts = {
  "update.evolutionPrice":
    "Les évolutions coûtent nettement plus d’ATP, et à peine moins de lipides.",
};

export const enUpdatesScience: UpdateScienceTexts = {
  "update.evolutionPrice": "Evolutions cost noticeably more ATP, and barely fewer lipids.",
};
