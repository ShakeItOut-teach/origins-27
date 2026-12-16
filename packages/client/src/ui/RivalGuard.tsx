import { rubricGlyph } from "../game/glyphs";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { Glyph } from "./Glyph";

interface Props {
  /** Un humain a une « Défense », un rival simulé une « Garde ». */
  readonly human: boolean;
  readonly value: string;
  readonly lang: Lang;
}

const SHIELD = rubricGlyph("defense", false);

/**
 * La garde d'un rival dans sa ligne (ADR 0121) : le bouclier gravé de la rubrique Défense à la
 * place du mot, puis le nombre. Le mot reste écrit pour le lecteur d'écran, caché à l'œil.
 */
export function RivalGuard({ human, value, lang }: Props) {
  return (
    <span className="rival-guard" data-testid="rival-guard">
      <span className="rival-guard-shield" aria-hidden="true">
        <Glyph name={SHIELD.name} layers={SHIELD.layers} />
      </span>
      <span className="rival-guard-word">
        {translate(lang, human ? "label.defense" : "label.guard")}
      </span>{" "}
      <strong>{value}</strong>
    </span>
  );
}
