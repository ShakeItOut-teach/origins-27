import { MICRO, questIsAmount, questsRenewAt } from "@o27/core";
import type { PlayerState, Quest } from "@o27/core";
import type { TextKey } from "@o27/data";
import type { ChestLoot } from "../game/chestLoot";
import { formatAmount, formatAway, translate } from "../game/text";
import type { Lang } from "../game/text";
import { ResourceIcon } from "./icons";
import { LineIcon } from "./LineIcon";

interface Props {
  readonly state: PlayerState;
  readonly lang: Lang;
  /** Prend le coffre d'une tâche finie ; rend ce qu'elle a donné en ressources. */
  readonly onClaim: (index: number) => ChestLoot | null;
  readonly taken: ChestLoot | null;
}

/** Objectif et avancement d'une tâche, en unités lisibles. */
function inUnits(quest: Quest, value: number): number {
  return questIsAmount(quest.id) ? Math.floor(value / MICRO) : value;
}

function Task(props: Props & { readonly quest: Quest; readonly index: number }) {
  const { quest, index, lang } = props;
  const t = (key: TextKey): string => translate(lang, key);
  const target = inUnits(quest, quest.target);
  const done = quest.progress >= quest.target;
  return (
    <li className={`hero-task${done && !quest.claimed ? " is-ready" : ""}`}>
      <span className="hero-task-text">
        <strong>{t(`quest.${quest.id}`).replace("{n}", String(target))}</strong>
        <span className="hero-task-count">
          {t("hero.progress")
            .replace("{n}", String(inUnits(quest, Math.min(quest.progress, quest.target))))
            .replace("{max}", String(target))}
        </span>
        <span
          className="hero-gauge"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={target}
          aria-valuenow={inUnits(quest, Math.min(quest.progress, quest.target))}
        >
          <span
            style={{ width: `${String(Math.min(100, (100 * quest.progress) / quest.target))}%` }}
          />
        </span>
      </span>
      {quest.claimed ? (
        <span className="hero-task-taken">
          <LineIcon name="done" size={16} />
          {t("hero.taken")}
        </span>
      ) : done ? (
        <button
          type="button"
          className="button hero-take"
          data-testid={`claim-${String(index)}`}
          onClick={() => props.onClaim(index)}
        >
          <LineIcon name="chest" size={16} />
          {t("hero.take")}
        </button>
      ) : quest.challenge ? null : (
        <span className="hero-task-chest" aria-label={t("hero.taskChest")} role="img">
          <LineIcon name="chest" size={16} />1
        </span>
      )}
    </li>
  );
}

/** Ce que le dernier coffre pris a donné en ressources. */
function Taken({ loot, lang }: { readonly loot: ChestLoot; readonly lang: Lang }) {
  return (
    <p className="hero-taken" role="status">
      <LineIcon name="done" size={16} />
      {translate(lang, "hero.tookChest")}
      {(["sugar", "bricks", "proteins"] as const)
        .filter((id) => loot[id] > 0)
        .map((id) => (
          <span
            key={id}
            className="hero-taken-res"
            role="img"
            aria-label={`${translate(lang, `resource.${id}`)} +${formatAmount(loot[id], lang)}`}
          >
            <ResourceIcon id={id} />+{formatAmount(loot[id], lang)}
          </span>
        ))}
    </p>
  );
}

/**
 * Les tâches du jour (ADR 0135) : cinq, un coffre de héros chacune, un de plus quand toutes sont
 * faites ; le défi après, qui donne des ressources. Elles se renouvellent à minuit de saison.
 */
export function HeroTasks(props: Props) {
  const { state, lang } = props;
  const t = (key: TextKey): string => translate(lang, key);
  const quests = state.quests;
  if (quests === null) return null;
  const rows = quests.items.map((quest, index) => ({ quest, index }));
  return (
    <section className="hero-tasks" data-testid="quests">
      <h3 className="hero-caps hero-section">{t("hero.tasks")}</h3>
      <ul>
        {rows
          .filter(({ quest }) => !quest.challenge)
          .map(({ quest, index }) => (
            <Task key={index} {...props} quest={quest} index={index} />
          ))}
      </ul>
      <p className="hero-note">
        <LineIcon name="chest" size={16} />
        {t("hero.tasksBonus")}
      </p>
      {props.taken !== null && <Taken loot={props.taken} lang={lang} />}
      <h3 className="hero-caps hero-section">{t("label.challenge")}</h3>
      <ul>
        {rows
          .filter(({ quest }) => quest.challenge)
          .map(({ quest, index }) => (
            <Task key={index} {...props} quest={quest} index={index} />
          ))}
      </ul>
      <p className="hero-note">{t("hero.challengeNote")}</p>
      <p className="hero-note">
        {t("label.renews")} {formatAway(questsRenewAt(state) - state.now, lang)}
      </p>
    </section>
  );
}
