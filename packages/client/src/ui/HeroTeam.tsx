import type { PlayerState } from "@o27/core";
import { HEROES, HERO_SLOT_KEYS, HERO_SLOTS, SEASON_DAYS } from "@o27/data";
import type { HeroId, HeroSlot, TextKey } from "@o27/data";
import { hasHeroFor, heroName, slotBonusText } from "../game/heroView";
import { formatCount, translate } from "../game/text";
import type { Lang } from "../game/text";
import { isVisible } from "../game/unlock";
import { HeroPlate, HeroStars } from "./HeroPlate";
import { LineIcon } from "./LineIcon";
import type { LineIconName } from "../game/lineIcons";

interface Props {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly onOpenHero: (hero: HeroId) => void;
  readonly onCollection: () => void;
  readonly onChests: () => void;
}

/** Une place de l'équipe : son héros en grand, ou la place libre et de quoi la remplir. */
function Place({
  state,
  lang,
  onOpenHero,
  onCollection,
  onChests,
  slot,
}: Props & { slot: HeroSlot }) {
  const t = (key: TextKey): string => translate(lang, key);
  const hero = state.heroes[slot];
  const owned = hero === null ? undefined : state.heroes.owned[hero];
  if (hero === null || owned === undefined) {
    const fits = hasHeroFor(state.heroes, slot);
    return (
      <div className="hero-place is-empty" data-testid={`hero-place-${slot}`}>
        <span className="hero-caps">{t(HERO_SLOT_KEYS[slot])}</span>
        <div className="hero-place-free">
          <strong>{t("hero.slotEmpty")}</strong>
          <span>{t(fits ? "hero.slotEmptyNote" : "hero.slotNoneNote")}</span>
        </div>
        <button
          type="button"
          className="button button-quiet"
          onClick={fits ? onCollection : onChests}
        >
          {t(fits ? "hero.choose" : "hero.toChests")}
        </button>
      </div>
    );
  }
  return (
    <button
      type="button"
      className="hero-place"
      data-testid={`hero-place-${slot}`}
      onClick={() => {
        onOpenHero(hero);
      }}
    >
      <span className="hero-caps">{t(HERO_SLOT_KEYS[slot])}</span>
      <HeroPlate hero={hero} lang={lang} size="big" />
      <strong className="hero-place-name">{heroName(lang, hero)}</strong>
      <span className="hero-level-tag">{t("hero.level").replace("{n}", String(owned.level))}</span>
      <HeroStars stars={owned.stars} lang={lang} />
      <span className="hero-bonus">{slotBonusText(lang, hero, owned, slot)}</span>
    </button>
  );
}

/** Une ligne de « Devenir plus fort » : une icône, ce qu'on fait, où on le fait. */
function Tip(props: {
  readonly icon: LineIconName;
  readonly title: string;
  readonly note: string;
}) {
  return (
    <li className="hero-tip">
      <LineIcon name={props.icon} size={24} />
      <span>
        <strong>{props.title}</strong>
        <span>{props.note}</span>
      </span>
    </li>
  );
}

/**
 * L'équipe (ADR 0139) : les deux places en grand, l'ambre et « Devenir plus fort ». Monter et
 * dévorer n'existent qu'à partir de leur palier (`heroGrowth`, celui des troupes).
 */
export function HeroTeam(props: Props) {
  const { state, lang } = props;
  const t = (key: TextKey): string => translate(lang, key);
  const growth = isVisible("heroGrowth", state.tier);
  const quests = isVisible("dailyQuests", state.tier);
  return (
    <section className="hero-team" data-testid="hero-team">
      <div className="hero-places">
        {HERO_SLOTS.map((slot) => (
          <Place key={slot} {...props} slot={slot} />
        ))}
      </div>
      {growth && (
        <p className="hero-amber">
          <span className="hero-amber-chip">
            <LineIcon name="amber" size={16} />
            {t("hero.amber").replace("{n}", formatCount(state.heroes.amber, lang))}
          </span>
          <span>{t("hero.amberNote")}</span>
        </p>
      )}
      <h3 className="hero-caps hero-section">{t("hero.stronger")}</h3>
      <ul className="hero-tips">
        {growth && <Tip icon="levelUp" title={t("hero.tipLevel")} note={t("hero.tipLevelNote")} />}
        {growth && (
          <Tip
            icon="devour"
            title={t("hero.tipDevour")}
            note={t("hero.tipDevourNote").replace("{n}", String(HEROES.devourPercent))}
          />
        )}
        <Tip
          icon="chest"
          title={t("hero.tipRare")}
          note={t(quests ? "hero.tipRareNote" : "hero.tipRareEarly")}
        />
      </ul>
      <p className="hero-season">{t("hero.season").replace("{n}", String(SEASON_DAYS))}</p>
    </section>
  );
}
