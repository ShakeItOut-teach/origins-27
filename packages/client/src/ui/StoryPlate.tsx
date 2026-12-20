import type { TextKey } from "@o27/data";
import { useEffect, useRef } from "react";
import { fillText } from "../game/researchTree";
import type { BattleReport } from "../game/reportText";
import { arrowToKeep, plateNumber } from "../game/story";
import type { Story, StoryArrow } from "../game/story";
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
 * L'image en cours d'un récit (ADR 0144), sur un panneau sombre, son numéro « Pl. II », et les
 * deux flèches à ses bords pour revenir ou avancer : elles se voient, rien n'est caché derrière un
 * geste (G-19). Son filet dit l'issue, vert pour gagné, corail pour perdu ; le titre la dit en mots.
 * Au bord du récit, une flèche disparaît : si elle avait le focus, l'autre le prend (F-12).
 */
export function StoryPlate({ lang, report, story, index, onGo }: Props) {
  const t = (key: TextKey): string => translate(lang, key);
  const step = story.steps[index] ?? "approach";
  const count = story.steps.length;
  const previous = useRef<HTMLButtonElement>(null);
  const next = useRef<HTMLButtonElement>(null);
  const held = useRef<StoryArrow | null>(null);
  useEffect(() => {
    const active = document.activeElement;
    if (held.current === null || (active !== null && active !== document.body)) return;
    const keep = arrowToKeep(held.current, index, count);
    (keep === "next" ? next : previous).current?.focus();
  }, [index, count]);
  const arrow = (to: number, name: StoryArrow) => (
    <button
      ref={name === "next" ? next : previous}
      type="button"
      className={`glyph-button story-tap is-${name}`}
      aria-label={t(`story.${name}`)}
      data-testid={`story-${name}`}
      onFocus={() => {
        held.current = name;
      }}
      onBlur={(event) => {
        // Le focus part ailleurs dans la page : la flèche ne le garde plus.
        if (event.relatedTarget !== null) held.current = null;
      }}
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
      {index < count - 1 && arrow(index + 1, "next")}
    </div>
  );
}
