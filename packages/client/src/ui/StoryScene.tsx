import type { BattleTroop, Report } from "@o27/core";
import { RESOURCE_IDS } from "@o27/data";
import { formatCount, formatSigned } from "../game/text";
import type { Lang } from "../game/text";
import { STORY_TROOPS } from "../game/story";
import type { Story, StoryStep } from "../game/story";
import { OrganelleGlyph } from "./OrganelleGlyph";
import { ResourceIcon, TroopIcon } from "./icons";
import { LineIcon } from "./LineIcon";
import { SideMark } from "./SideMark";
import { StoryFoeFace } from "./StoryFoeFace";
import "./StoryScene.css";

interface Props {
  readonly lang: Lang;
  readonly report: Report;
  readonly story: Story;
  readonly step: StoryStep;
}

/** Trois sortes de cellules au plus, gravées, avec leur rang (G-06). */
function Troops({ troops, big = false }: { troops: readonly BattleTroop[]; big?: boolean }) {
  return (
    <span className={`story-troops${big ? " is-big" : ""}`}>
      {troops.slice(0, STORY_TROOPS).map((entry) => (
        <span key={entry.troop} className="story-figure">
          <TroopIcon id={entry.troop} size={32} />
        </span>
      ))}
    </span>
  );
}

/** Le portrait de l'autre camp, cerné de son code et marqué de la forme de son camp (G-57). */
function Foe({ story, big = false }: { story: Story; big?: boolean }) {
  return (
    <span className={`story-foe is-${story.foe.camp}${big ? " is-big" : ""}`}>
      <StoryFoeFace foe={story.foe} />
      <SideMark camp={story.foe.camp} />
    </span>
  );
}

/**
 * Les deux forces face à face : la barre de chacun, et son chiffre. Votre camp à l'icône de votre
 * cellule, l'autre à son portrait marqué de la forme de son camp (ADR 0146, G-57, G-60) : aucun mot.
 */
function Duel({ lang, story }: { lang: Lang; story: Story }) {
  const most = Math.max(1, story.ours, story.foes);
  const rows = [
    { id: "mine", label: <LineIcon name="cell" size={20} />, value: story.ours },
    {
      id: story.foe.camp,
      label: (
        <>
          <StoryFoeFace foe={story.foe} />
          <SideMark camp={story.foe.camp} />
        </>
      ),
      value: story.foes,
    },
  ];
  return (
    <span className="story-duel" data-testid="story-duel">
      {rows.map((row) => (
        <span key={row.id} className={`story-duel-row is-${row.id}`}>
          <span className="story-duel-label">{row.label}</span>
          <span className="story-duel-bar">
            <span style={{ width: `${String(Math.round((100 * row.value) / most))}%` }} />
          </span>
          <span className="story-duel-value">{formatCount(row.value, lang)}</span>
        </span>
      ))}
    </span>
  );
}

/** Ce qui a pesé le plus : la sorte décisive en attaque, la Paroi en défense. */
function KeyFigure({ story }: { story: Story }) {
  if (story.decisive !== null) {
    const entry = story.mine.find((found) => found.troop === story.decisive?.troop);
    return entry === undefined ? null : <Troops troops={[entry]} big />;
  }
  if (story.wall !== null) {
    return (
      <span className="story-wall">
        <OrganelleGlyph id="wall" />
      </span>
    );
  }
  return story.mine.length > 0 ? (
    <Troops troops={story.mine.slice(0, 1)} big />
  ) : (
    <Foe story={story} big />
  );
}

/** Le butin rapporté, ou ce qui a été pris, aux signes des ressources (G-09). */
function Loot({ lang, report, taken }: { lang: Lang; report: Report; taken: boolean }) {
  const found = RESOURCE_IDS.filter((id) => report[id] > 0);
  if (found.length === 0) return null;
  return (
    <span className={`story-loot${taken ? " is-taken" : ""}`}>
      {found.map((id) => (
        <span key={id}>
          <ResourceIcon id={id} />
          {formatSigned(taken ? -report[id] : report[id], lang)}
        </span>
      ))}
    </span>
  );
}

/**
 * Une image du récit (ADR 0144) : sur un panneau sombre, les deux camps posés là où en est
 * l'histoire. Ce qui est dit est dans la légende ; l'image est muette pour un lecteur d'écran.
 */
export function StoryScene({ lang, report, story, step }: Props) {
  const defending = story.side === "defense" || story.side === "escort";
  const theirs = (
    <span className="story-camp is-theirs">
      <Foe story={story} />
      <Troops troops={story.theirs} />
    </span>
  );
  const mine = (
    <span className="story-camp is-mine">
      {story.mine.length === 0 && story.wall !== null ? (
        <span className="story-wall">
          <OrganelleGlyph id="wall" />
        </span>
      ) : (
        <Troops troops={story.mine} />
      )}
    </span>
  );
  return (
    <span
      className={`story-scene is-${step}${defending ? " is-defending" : ""}`}
      aria-hidden="true"
    >
      {(step === "approach" || step === "clash") && (
        <>
          {theirs}
          {mine}
        </>
      )}
      {step === "key" && (
        <>
          <span className="story-key-figure">
            <KeyFigure story={story} />
          </span>
          <Duel lang={lang} story={story} />
        </>
      )}
      {(step === "return" || step === "after") && (
        <>
          {mine}
          <Loot lang={lang} report={report} taken={step === "after" && !story.won} />
        </>
      )}
    </span>
  );
}
