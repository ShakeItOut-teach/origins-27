import { chestChances } from "@o27/core/hero-page";
import type { PlayerState } from "@o27/core";
import { HEROES } from "@o27/data";
import type { TextKey } from "@o27/data";
import { useState } from "react";
import type { ChestLoot } from "../game/chestLoot";
import {
  LEGENDARY_TICKS,
  chancesHeadFacts,
  chestsFact,
  legendaryFact,
  legendaryTicks,
} from "../game/heroFacts";
import { capsuleImage, chancePercent, rarityName } from "../game/heroView";
import { noteGesture } from "../game/gestures";
import { translate, fillText } from "../game/text";
import type { Lang } from "../game/text";
import { isVisible } from "../game/unlock";
import { FactView } from "./FactView";
import { HeroTasks } from "./HeroTasks";
import { LineIcon } from "./LineIcon";
import { WaitBadge } from "./WaitBadge";
import "./HeroActions.css";

interface Props {
  readonly state: PlayerState;
  readonly lang: Lang;
  /** Ouvre ce nombre de coffres : les capsules se montrent ensuite une à une. */
  readonly onOpen: (count: number) => void;
  readonly onClaim: (index: number) => ChestLoot | null;
  readonly taken: ChestLoot | null;
  readonly takes: number;
}

function NextLegendary({ state, lang }: Pick<Props, "state" | "lang">) {
  const filled = legendaryTicks(state.heroes);
  return (
    <div className="hero-guaranteed">
      <FactView fact={legendaryFact(lang, state.heroes)} testId="hero-guaranteed" />
      {filled !== null && (
        <span className="hero-ticks" data-testid="hero-ticks" aria-hidden>
          {Array.from({ length: LEGENDARY_TICKS }, (_, tick) => (
            <i key={tick} className={tick < filled ? "is-done" : undefined} />
          ))}
        </span>
      )}
    </div>
  );
}

function Chances({ lang }: { readonly lang: Lang }) {
  const t = (key: TextKey): string => translate(lang, key);
  const [open, setOpen] = useState(false);
  return (
    <details
      className="hero-chances"
      onToggle={(event) => {
        setOpen(event.currentTarget.open);
        if (event.currentTarget.open) noteGesture("heroChances");
      }}
    >
      <summary className="glyph-button" aria-label={t("hero.chances")}>
        <LineIcon name="list" />
      </summary>
      {open && <ChancesTable lang={lang} />}
    </details>
  );
}

function ChancesTable({ lang }: { readonly lang: Lang }) {
  const head = chancesHeadFacts(lang);
  return (
    <table>
      <thead>
        <tr>
          <th scope="col" />
          <th scope="col">
            <FactView fact={head.whole} />
          </th>
          <th scope="col">
            <FactView fact={head.cells} />
          </th>
        </tr>
      </thead>
      <tbody>
        {[...chestChances()].reverse().map((chance) => (
          <tr key={chance.rarity}>
            <th scope="row">
              <i className={`hero-dot rarity-${chance.rarity}`} aria-hidden />
              {rarityName(lang, chance.rarity)}
            </th>
            <td>{chancePercent(lang, chance.wholePpm)}</td>
            <td>{chancePercent(lang, chance.cellsPpm)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function HeroChests(props: Props) {
  const { state, lang } = props;
  const t = (key: TextKey): string => translate(lang, key);
  const chests = state.heroes.chests;
  const batch = Math.min(chests, HEROES.openAtOnce);
  const dot = (
    <WaitBadge waiting={{ count: chests, tone: "reward" }} on="button" testId="hero-open-dot" />
  );
  const quests = isVisible("dailyQuests", state.tier);
  return (
    <section className="hero-chests" data-testid="hero-chests">
      <div className="hero-chest-head">
        {chests > 0 && <img className="hero-chest-capsule" src={capsuleImage(false)} alt="" />}
        <FactView fact={chestsFact(lang, chests)} className="hero-chest-count" />
      </div>
      {chests > 0 && (
        <div className="hero-actions">
          <button
            type="button"
            className="button"
            data-testid="hero-open-one"
            data-waits={batch > 1 ? undefined : ""}
            onClick={() => {
              props.onOpen(1);
            }}
          >
            {t("hero.openOne")}
            {batch === 1 && dot}
          </button>
          {batch > 1 && (
            <button
              type="button"
              className="button button-quiet"
              data-testid="hero-open-many"
              data-waits=""
              onClick={() => {
                props.onOpen(batch);
              }}
            >
              {fillText(t("hero.openMany"), { n: String(batch) })}
              {dot}
            </button>
          )}
        </div>
      )}
      <NextLegendary state={state} lang={lang} />
      <Chances lang={lang} />
      {quests && (
        <HeroTasks
          state={state}
          lang={lang}
          onClaim={props.onClaim}
          taken={props.taken}
          takes={props.takes}
        />
      )}
    </section>
  );
}
