import { MICRO, allySpot, questIsAmount, questReady, questsRenewAt, rivalName } from "@o27/core";
import type { PlayerState, Quest, QuestAlly } from "@o27/core";
import { BALANCE } from "@o27/data";
import type { TextKey } from "@o27/data";
import { useState } from "react";
import type { ChestLoot } from "../game/chestLoot";
import { noteGesture } from "../game/gestures";
import { requestMapFocus } from "../game/mapFocus";
import { useUnnamed } from "../game/nameVeil";
import { organismName } from "../game/organismName";
import { bonusChestFact, renewFact, takenFact, taskChestFact } from "../game/heroFacts";
import { readyFirst, rowsIn } from "../game/questOrder";
import { countOf, fillText, translate } from "../game/text";
import type { Lang } from "../game/text";
import { FactView } from "./FactView";
import { HeroBar } from "./HeroGauge";
import { LineIcon } from "./LineIcon";
import { TakenLoot } from "./TakenLoot";
import { WaitBadge } from "./WaitBadge";
import "./HeroCaps.css";

interface Props {
  readonly state: PlayerState;
  readonly lang: Lang;
  /** Prend le coffre d'une quête finie ; rend ce qu'elle a donné en ressources. */
  readonly onClaim: (index: number) => ChestLoot | null;
  readonly taken: ChestLoot | null;
  readonly takes: number;
}

const allyId = ({ slot }: QuestAlly): string => `o:${String(slot)}`;

/** Objectif et avancement d'une quête, en unités lisibles. */
function inUnits(quest: Quest, value: number): number {
  return questIsAmount(quest.id) ? Math.floor(value / MICRO) : value;
}

/**
 * Une quête : ce qu'il faut faire (la consigne reste écrite), son avancement et sa jauge, puis
 * son coffre, le bouton qui le prend, ou la coche quand il est pris (G-60).
 */
function Task(props: Props & { readonly quest: Quest; readonly index: number }) {
  const { quest, index, lang, state } = props;
  const { toward } = quest;
  const t = (key: TextKey): string => translate(lang, key);
  const target = inUnits(quest, quest.target);
  const now = inUnits(quest, Math.min(quest.progress, quest.target));
  const { name } = useUnnamed({
    name:
      toward === undefined
        ? ""
        : organismName(lang, rivalName(state, allyId(toward))) || t("reports.someAlly"),
  });
  const asked = fillText(t(`quest.${quest.id}`), {
    n: String(target),
    name,
    ...BALANCE.quests.longTripMinutes,
  });
  return (
    <li className={`hero-task${questReady(quest) ? " is-ready" : ""}`}>
      <span className="hero-task-text">
        <strong>{asked}</strong>
        <span className="hero-task-count">{countOf(lang, now, target)}</span>
        <HeroBar label={asked} now={now} max={target} />
        {toward !== undefined && quest.progress < quest.target && (
          <button
            type="button"
            className="button button-quiet button-small hero-task-see"
            data-testid="quest-ally"
            onClick={() => {
              noteGesture("questAllyMap");
              requestMapFocus(allySpot(state, toward), allyId(toward));
            }}
          >
            {t("battle.foeAt.show")}
          </button>
        )}
      </span>
      {quest.claimed ? (
        <FactView fact={takenFact(lang)} className="hero-task-taken" />
      ) : questReady(quest) ? (
        <button
          type="button"
          className="button button-quiet hero-take"
          data-testid={`claim-${String(index)}`}
          data-waits=""
          onClick={() => props.onClaim(index)}
        >
          <LineIcon name="chest" size={20} />
          {t("hero.take")}
          <WaitBadge
            waiting={{ count: 1, tone: "reward" }}
            on="button"
            testId={`quest-dot-${String(index)}`}
          />
        </button>
      ) : quest.challenge ? null : (
        <FactView fact={taskChestFact(lang)} className="hero-task-chest" />
      )}
    </li>
  );
}

function TaskList(props: Props & { readonly quests: readonly Quest[] }) {
  const { quests } = props;
  const [order] = useState(() => readyFirst(quests));
  return (
    <ul>
      {rowsIn(order, quests)
        .filter(({ quest }) => !quest.challenge)
        .map(({ quest, index }) => (
          <Task key={index} {...props} quest={quest} index={index} />
        ))}
    </ul>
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
      <TaskList key={quests.day} {...props} quests={quests.items} />
      <FactView fact={bonusChestFact(lang, finished, tasks.length)} className="hero-bonus-chest" />
      <div className="hero-taken" role="status">
        {props.taken !== null && <TakenLoot key={props.takes} loot={props.taken} lang={lang} />}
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
