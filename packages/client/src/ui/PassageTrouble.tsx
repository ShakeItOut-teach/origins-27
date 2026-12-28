import { enLink, frLink } from "@o27/data";
import type { Lang } from "../game/text";
import type { PassageOpening } from "../game/usePassageOpening";
import { KeptGameTrouble } from "./KeptGameTrouble";

export function PassageTrouble(props: {
  readonly lang: Lang;
  readonly view: PassageOpening["trouble"];
}) {
  const { lang, view } = props;
  return <KeptGameTrouble view={view} t={(key) => (lang === "fr" ? frLink : enLink)[key]} />;
}
