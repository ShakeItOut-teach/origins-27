import type { TextKey } from "@o27/data";
import { fillText } from "../game/researchTree";
import type { BattleReport } from "../game/reportText";
import { plateNumber } from "../game/story";
import type { Story } from "../game/story";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { LineIcon } from "./LineIcon";
import { StoryScene } from "./StoryScene";

interface Props {
  readonly lang: Lang;
  readonly report: BattleReport;
  readonly story: Story;
  readonly index: number;
  readonly onGo: (index: number) => void;
}

/**
 * L'image en cours d'un récit (ADR 0144), sur la planche noire, son numéro « Pl. II », et les deux
 * flèches à ses bords pour revenir ou avancer : elles se voient, rien n'est caché derrière un
 * geste (G-19). Son filet dit l'issue, vert pour gagné, corail pour perdu ; le titre la dit en mots.
 */
export function StoryPlate({ lang, report, story, index, onGo }: Props) {
  const t = (key: TextKey): string => translate(lang, key);
  const step = story.steps[index] ?? "approach";
  const arrow = (to: number, name: "previous" | "next") => (
    <button
      type="button"
      className={`glyph-button story-tap is-${name}`}
      aria-label={t(`story.${name}`)}
      data-testid={`story-${name}`}
      onClick={() => {
        onGo(to);
      }}
    >
      <LineIcon name={name} />
    </button>
  );
  return (
    <div className={`story-plate is-${story.won ? "won" : "lost"}`}>
      <StoryScene lang={lang} report={report} story={story} step={step} />
      <span className="story-number">{fillText(t("story.plate"), { n: plateNumber(index) })}</span>
      {index > 0 && arrow(index - 1, "previous")}
      {index < story.steps.length - 1 && arrow(index + 1, "next")}
    </div>
  );
}
