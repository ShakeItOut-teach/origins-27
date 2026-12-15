import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { DefenseIcon } from "./StatIcons";

interface Props {
  /** Un humain a une « Défense », un rival simulé une « Garde » : lu par le lecteur d'écran. */
  readonly human: boolean;
  readonly value: string;
  readonly lang: Lang;
}

/**
 * La garde d'un rival dans sa ligne : l'écu de la défense et le nombre, sans le mot, pour que le
 * nom tienne au téléphone (demande du propriétaire, 15/12/2026). Le mot reste pour qui écoute.
 */
export function RivalGuard({ human, value, lang }: Props) {
  const label = translate(lang, human ? "label.defense" : "label.guard");
  return (
    <span className="rival-guard" aria-label={`${label} ${value}`}>
      <DefenseIcon />
      <strong aria-hidden="true">{value}</strong>
    </span>
  );
}
