import { chestChances, chestsToGuaranteed } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { HEROES } from "@o27/data";
import type { TextKey } from "@o27/data";
import type { ChestLoot } from "../game/chestLoot";
import { capsuleImage, chancePercent, rarityName } from "../game/heroView";
import { noteGesture } from "../game/gestures";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { isVisible } from "../game/unlock";
import { HeroTasks } from "./HeroTasks";
import { LineIcon } from "./LineIcon";

interface Props {
  readonly state: PlayerState;
  readonly lang: Lang;
  /** Ouvre ce nombre de coffres : les capsules se montrent ensuite une à une. */
  readonly onOpen: (count: number) => void;
  readonly onClaim: (index: number) => ChestLoot | null;
  readonly taken: ChestLoot | null;
}

/** Combien de coffres attendent, en une phrase. */
function waitingKey(chests: number): TextKey {
  if (chests === 0) return "hero.chestsNone";
  return chests === 1 ? "hero.chestsOne" : "hero.chestsMany";
}

/** Le garanti : combien de coffres au plus, et une jauge de dix crans sur le centième. */
function Guaranteed({ state, lang }: Pick<Props, "state" | "lang">) {
  const t = (key: TextKey): string => translate(lang, key);
  if (state.heroes.arrival > 0) return <p className="hero-note">{t("hero.arrival")}</p>;
  const left = chestsToGuaranteed(state.heroes);
  const filled = Math.floor(((HEROES.guaranteedEvery - left) * 10) / HEROES.guaranteedEvery);
  return (
    <div className="hero-guaranteed">
      <span>
        {left === 1
          ? t("hero.guaranteedOne")
          : t("hero.guaranteedMany").replace("{n}", String(left))}
      </span>
      <span className="hero-ticks" aria-hidden>
        {Array.from({ length: 10 }, (_, index) => (
          <i key={index} className={index < filled ? "is-done" : undefined} />
        ))}
      </span>
    </div>
  );
}

/** Ce qu'un coffre ordinaire peut donner, rareté par rareté, avec les vraies chances. */
function Chances({ lang }: { readonly lang: Lang }) {
  const t = (key: TextKey): string => translate(lang, key);
  return (
    <details
      className="hero-chances"
      onToggle={(event) => {
        if (event.currentTarget.open) noteGesture("heroChances");
      }}
    >
      <summary>
        <LineIcon name="list" size={16} />
        {t("hero.chances")}
      </summary>
      <table>
        <thead>
          <tr>
            <th scope="col" />
            <th scope="col">{t("hero.chancesWhole")}</th>
            <th scope="col">
              {t("hero.chancesCells").replace("{n}", String(HEROES.cellsPerChest))}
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
    </details>
  );
}

/**
 * Les coffres (ADR 0139) : ceux à ouvrir, le garanti, la règle, les chances, puis les tâches du
 * jour qui en donnent. Ouvrir montre les capsules d'œufs une à une, même plusieurs à la suite.
 */
export function HeroChests(props: Props) {
  const { state, lang } = props;
  const t = (key: TextKey): string => translate(lang, key);
  const chests = state.heroes.chests;
  const batch = Math.min(chests, HEROES.openAtOnce);
  const quests = isVisible("dailyQuests", state.tier);
  return (
    <section className="hero-chests" data-testid="hero-chests">
      <div className="hero-chest-head">
        {chests > 0 ? (
          <img className="hero-chest-capsule" src={capsuleImage(false)} alt="" />
        ) : (
          <span className="hero-chest-icon">
            <LineIcon name="chest" size={24} />
          </span>
        )}
        <span>
          <strong>{t(waitingKey(chests)).replace("{n}", String(chests))}</strong>
          <span>
            {chests > 0
              ? t("hero.chestsNote")
              : t(quests ? "hero.chestsNoneNote" : "hero.chestsNoneEarly")}
          </span>
        </span>
      </div>
      {chests > 0 && (
        <div className="hero-actions">
          <button
            type="button"
            className="button"
            data-testid="hero-open-one"
            onClick={() => {
              props.onOpen(1);
            }}
          >
            {t("hero.openOne")}
          </button>
          {batch > 1 && (
            <button
              type="button"
              className="button button-quiet"
              data-testid="hero-open-many"
              onClick={() => {
                props.onOpen(batch);
              }}
            >
              {t("hero.openMany").replace("{n}", String(batch))}
            </button>
          )}
        </div>
      )}
      <Guaranteed state={state} lang={lang} />
      <p className="hero-note">{t("hero.chestRule")}</p>
      <Chances lang={lang} />
      {quests && (
        <HeroTasks state={state} lang={lang} onClaim={props.onClaim} taken={props.taken} />
      )}
    </section>
  );
}
