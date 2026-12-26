import type { OrderResult, PlayerState } from "@o27/core";
import type { HeroId, Order, TextKey } from "@o27/data";
import { noteGesture } from "../game/gestures";
import { amberFact } from "../game/heroPurse";
import { heroName } from "../game/heroView";
import { purseFocus } from "../game/purseFocus";
import { listLegend, starRows } from "../game/starList";
import type { StarRow } from "../game/starList";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { FactView } from "./FactView";
import { GoMark } from "./GoMark";
import { HeroGauge } from "./HeroGauge";
import { HeroMedal, HeroStars } from "./HeroPlate";
import { HeroSheet } from "./HeroSheet";
import { ScreenLegend } from "./ScreenLegend";
import { SheetFrame } from "./SheetFrame";
import { StarDot } from "./StarDot";
import "./Heroes.css";
import "./HeroLists.css";
import "./HeroPurseSheets.css";

interface Props {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly onHero: (hero: HeroId) => void;
  readonly onChests: () => void;
  readonly onClose: () => void;
}

function Row({ state, lang, row, onHero }: Props & { readonly row: StarRow }) {
  const { hero, gauges } = row;
  return (
    <li>
      <button
        type="button"
        className="hero-row"
        data-testid={`purse-hero-${hero}`}
        onClick={() => {
          onHero(hero);
        }}
      >
        <span className="hero-purse-medal">
          <HeroMedal hero={hero} />
          <StarDot shown={row.ready} lang={lang} on="page" />
        </span>
        <span className="hero-row-text">
          <span className="hero-purse-name">
            <strong>{heroName(lang, hero)}</strong>
            <HeroStars stars={state.heroes.owned[hero]?.stars ?? 0} lang={lang} />
          </span>
          {gauges.length > 0 && (
            <span className="hero-purse-price">
              {gauges.map((gauge) => (
                <HeroGauge key={gauge.fact.label} gauge={gauge} testId="purse-gauge" price />
              ))}
            </span>
          )}
        </span>
        <GoMark />
      </button>
    </li>
  );
}

function StarList(props: Props) {
  const { state, lang } = props;
  const t = (key: TextKey): string => translate(lang, key);
  const rows = starRows(state, lang);
  return (
    <SheetFrame
      title={t("purse.title")}
      testId="hero-purse-sheet"
      closeLabel={t("action.close")}
      onClose={props.onClose}
      side
    >
      <div className="hero-purse-top">
        <p className="hero-purse-amber">
          <FactView fact={amberFact(lang, state.heroes.amber)} />
        </p>
        <ScreenLegend
          lang={lang}
          gesture="legendPurse"
          entries={() => listLegend(state, lang)}
          testId="purse-legend"
        />
      </div>
      {rows.length === 0 ? (
        <p>{t("purse.none")}</p>
      ) : (
        <ul className="hero-purse-list">
          {rows.map((row) => (
            <Row key={row.hero} {...props} row={row} />
          ))}
        </ul>
      )}
      <button type="button" className="link-button" onClick={props.onChests}>
        {t("hero.toChests")}
      </button>
    </SheetFrame>
  );
}

export function HeroPurseSheets(props: {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly open: HeroId | "list";
  readonly send: (order: Order) => OrderResult;
  readonly onOpen: (open: HeroId | null) => void;
  readonly onChests: () => void;
}) {
  const { state, lang, open, onOpen, onChests } = props;
  const onClose = (): void => {
    onOpen(null);
  };
  if (open !== "list")
    return (
      <HeroSheet
        {...{ state, lang, onClose, onChests }}
        hero={open}
        send={props.send}
        returnFocus={() => purseFocus(document)}
      />
    );
  return (
    <StarList
      {...{ state, lang, onClose, onChests }}
      onHero={(hero) => {
        noteGesture("heroSheet");
        onOpen(hero);
      }}
    />
  );
}
