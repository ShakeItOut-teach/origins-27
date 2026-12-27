import { isSpecimen } from "@o27/core";
import type { OrganismName } from "@o27/core";
import { fillText, translate } from "./text";
import type { Lang } from "./text";

export const organismName = (lang: Lang, name: OrganismName): string =>
  isSpecimen(name) ? fillText(translate(lang, "organism.name"), { n: name.specimen }) : name;
