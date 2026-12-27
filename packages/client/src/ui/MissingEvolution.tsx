import type { EvolutionNeed } from "@o27/core";
import type { EvolutionId } from "@o27/data";
import { noteGesture } from "../game/gestures";
import { EVOLUTION_GLYPHS } from "../game/glyphsEvolutions";
import { missingEvolution } from "../game/organelle-needs";
import type { Lang } from "../game/text";
import { Glyph } from "./Glyph";
import "./MissingBuildings.css";

interface Props {
  readonly lang: Lang;
  readonly need: EvolutionNeed;
  readonly onChoose: (id: EvolutionId) => void;
}

export function MissingEvolution({ lang, need, onChoose }: Props) {
  const { before, item, after } = missingEvolution(lang, need);
  return (
    <p className="missing-buildings" data-testid="missing-evolution">
      <span className="missing-buildings-lead">{before}</span>
      <span className="missing-buildings-item">
        <button
          type="button"
          className="link-button missing-buildings-link"
          data-testid={`need-${need.evolution}`}
          onClick={() => {
            noteGesture("missingEvolutionLink");
            onChoose(need.evolution);
          }}
        >
          <span className="missing-evolution-icon">
            <Glyph name={`evolution-${need.evolution}`} layers={EVOLUTION_GLYPHS[need.evolution]} />
          </span>
          {item}
        </button>
      </span>
      {after}
    </p>
  );
}
