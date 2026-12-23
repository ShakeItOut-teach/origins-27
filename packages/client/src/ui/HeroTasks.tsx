import { MICRO, questIsAmount, questsRenewAt } from "@o27/core";
import type { PlayerState, Quest } from "@o27/core";
import { CHEST_REWARDS } from "@o27/data";
import type { TextKey } from "@o27/data";
import type { ChestLoot } from "../game/chestLoot";
import { bonusChestFact, renewFact, takenFact, taskChestFact } from "../game/heroFacts";
import { countOf, fillText, formatSigned, translate } from "../game/text";
import type { Lang } from "../game/text";
import { FactView } from "./FactView";
import { EnergyIcon, ResourceIcon } from "./icons";
import { LineIcon } from "./LineIcon";

interface Props {
  readonly state: PlayerState;
  readonly lang: Lang;
  /** Prend le coffre d'une quête finie ; rend ce qu'elle a donné en ressources. */
  readonly onClaim: (index: number) => ChestLoot | null;
  readonly taken: ChestLoot | null;
  readonly takes: number;
}

/** Objectif et avancement d'une quête, en unités lisibles. */
function inUnits(quest: Quest, value: number): number {
  return questIsAmount(quest.id) ? Math.floor(value / MICRO) : value;
}

/**
 * Une quête : ce qu'il faut faire (la consigne reste écrite), son avancement et sa jauge, puis
 * son coffre, le bouton qui le prend, ou la coche quand il est pris (G-60).
 */
function Task(props: Props & { readonly quest: Quest; readonly index: number }) {
  const { quest, index, lang } = props;
  const t = (key: TextKey): string => translate(lang, key);
  const target = inUnits(quest, quest.target);
  const done = quest.progress >= quest.target;
  const now = inUnits(quest, Math.min(quest.progress, quest.target));
  return (
    <li className={`hero-task${done && !quest.claimed ? " is-ready" : ""}`}>
      <span className="hero-task-text">
        <strong>{fillText(t(`quest.${quest.id}`), { n: String(target) })}</strong>
        <span className="hero-task-count">{countOf(lang, now, target)}</span>
        <span
          className="hero-gauge"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={target}
          aria-valuenow={now}
        >
          <span
            style={{ width: `${String(Math.min(100, (100 * quest.progress) / quest.target))}%` }}
          />
        </span>
      </span>
      {quest.claimed ? (
        <FactView fact={takenFact(lang)} className="hero-task-taken" />
      ) : done ? (
        <button
          type="button"
          className="button button-quiet hero-take"
          data-testid={`claim-${String(index)}`}
          onClick={() => props.onClaim(index)}
        >
          <LineIcon name="chest" size={20} />
          {t("hero.take")}
        </button>
      ) : quest.challenge ? null : (
        <FactView fact={taskChestFact(lang)} className="hero-task-chest" />
      )}
    </li>
  );
}

/** Ce que le dernier coffre pris a donné en ressources : la coche, puis chaque ressource. */
function Taken({ loot, lang }: { readonly loot: ChestLoot; readonly lang: Lang }) {
  return (
    <>
      <span className="voice-only">{translate(lang, "hero.tookChest")}</span>
      <LineIcon name="done" size={20} />
      {CHEST_REWARDS.filter((id) => loot[id] > 0).map((id) => {
        const energy = id === "energy";
        const amount = formatSigned(energy ? loot.energy * MICRO : loot[id], lang);
        return (
          <span
            key={id}
            className="hero-taken-res"
            role="img"
            aria-label={fillText(translate(lang, "hero.lootLine"), {
              resource: translate(lang, energy ? "label.energy" : `resource.${id}`),
              n: amount,
            })}
          >
            {energy ? <EnergyIcon /> : <ResourceIcon id={id} />}
            {amount}
          </span>
        );
      })}
    </>
  );
}

/**
 * Les quêtes du jour (ADR 0135) : cinq, un coffre de héros chacune, un de plus quand toutes sont
 * faites ; le défi après, qui donne des ressources. Elles se renouvellent à minuit de saison.
 */
export function HeroTasks(props: Props) {
  const { state, lang } = props;
  const t = (key: TextKey): string => translate(lang, key);
  const quests = state.quests;
  if (quests === null) return null;
  const rows = quests.items.map((quest, index) => ({ quest, index }));
  const tasks = rows.filter(({ quest }) => !quest.challenge);
  const finished = tasks.filter(({ quest }) => quest.progress >= quest.target).length;
  return (
    <section className="hero-tasks" data-testid="quests">
      <div className="hero-tasks-head">
        <h3 className="hero-caps">{t("hero.tasks")}</h3>
        <FactView fact={renewFact(lang, questsRenewAt(state) - state.now)} />
      </div>
      <ul>
        {tasks.map(({ quest, index }) => (
          <Task key={index} {...props} quest={quest} index={index} />
        ))}
      </ul>
      <FactView fact={bonusChestFact(lang, finished, tasks.length)} className="hero-bonus-chest" />
      <div className="hero-taken" role="status">
        {props.taken !== null && <Taken key={props.takes} loot={props.taken} lang={lang} />}
      </div>
      <h3 className="hero-caps hero-section">{t("label.challenge")}</h3>
      <ul>
        {rows
          .filter(({ quest }) => quest.challenge)
          .map(({ quest, index }) => (
            <Task key={index} {...props} quest={quest} index={index} />
          ))}
      </ul>
    </section>
  );
}
