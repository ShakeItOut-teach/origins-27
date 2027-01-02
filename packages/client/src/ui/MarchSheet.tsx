import { partyOf } from "@o27/core";
import type { PlayerState } from "@o27/core";
import {
  leadMove,
  marchForce,
  marchPlans,
  marchPool,
  marchRoom,
  plannedLead,
} from "@o27/core/marches-page";
import { contenders } from "@o27/core/hero-page";
import { TROOP_IDS } from "@o27/data";
import type { HeroId, Order, TroopId } from "@o27/data";
import { useState } from "react";
import { factIcons, legendOf } from "../game/facts";
import { noteGesture } from "../game/gestures";
import { joinLegend, stripLegend } from "../game/heroStrip";
import { heroName, rarityName, rarityOf } from "../game/heroView";
import { leadMoveText, marchFacts, marchName } from "../game/marchFacts";
import { marchText } from "../game/marchText";
import { fillText, formatCount, translate } from "../game/text";
import type { Lang } from "../game/text";
import { useParty } from "../game/useParty";
import { FactView } from "./FactView";
import { HeroStrip } from "./HeroStrip";
import "./HeroSwap.css";
import { LeadFigure } from "./LeadFigure";
import { LineIcon } from "./LineIcon";
import { PartyRows, PartyShortcuts } from "./PartyPicker";
import { SaveDock } from "./SaveDock";
import { SendSheet } from "./SendSheet";

function elsewhereText(lang: Lang, others: number, posted: number): string | null {
  const said = [
    ...(others > 0
      ? [fillText(marchText(lang, "march.elsewhere"), { n: formatCount(others, lang) })]
      : []),
    ...(posted > 0
      ? [fillText(marchText(lang, "march.posted"), { n: formatCount(posted, lang) })]
      : []),
  ];
  return said.length === 0 ? null : said.join(", ");
}

const leadText = (lang: Lang, hero: HeroId): string =>
  fillText(translate(lang, "hero.stripLabel"), {
    a: heroName(lang, hero),
    b: rarityName(lang, rarityOf(hero)),
  });

export function MarchSheet(props: {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly march: number;
  readonly onClose: () => void;
  readonly onOrder: (order: Order) => boolean;
}) {
  const { state, lang, march, onOrder, onClose } = props;
  const all = marchPool(state);
  const pool = { ...state, troops: marchRoom(state, march), guards: partyOf() };
  const [first] = useState(() => ({
    hero: plannedLead(state, march),
    party: marchPlans(state)[march]?.party ?? partyOf(),
  }));
  const pick = useParty(pool, { start: first.party });
  const [hero, setHero] = useState(first.hero);
  const isKept = TROOP_IDS.every(
    (id) => pick.party[id] === Math.min(first.party[id], pool.troops[id]),
  );
  const same = hero === first.hero && isKept;
  const party = isKept && state.marches.custom ? first.party : pick.party;
  const move = hero === null || hero === first.hero ? null : leadMove(state, hero, march);
  const facts = marchFacts(lang, marchForce(state, hero, pick.party));
  const led = contenders(state, "offense").length > 0;
  return (
    <SendSheet
      side
      lang={lang}
      testId="march-sheet"
      gesture="legendForecast"
      title={marchName(lang, march)}
      figure={led && <LeadFigure hero={hero} stage="sheet" moves={hero === first.hero} />}
      facts={
        <>
          {led && (
            <span className="send-note send-empty" data-testid="march-hero">
              {hero !== null && leadText(lang, hero)}
            </span>
          )}
          {facts.map((fact) => (
            <FactView key={fact.label} fact={fact} className="send-fact" />
          ))}
        </>
      }
      entries={() =>
        joinLegend(
          lang,
          legendOf(lang, factIcons(facts)),
          led ? stripLegend(lang, state, "offense", hero) : [],
        )
      }
      quick={<PartyShortcuts {...{ lang, pick }} just={false} why="" />}
      dock={
        <SaveDock
          {...{ lang }}
          count={pick.count}
          testId="march-save"
          label={marchText(lang, "march.save")}
          onSave={() => {
            if (!same && !onOrder({ type: "setMarch", march, hero, party })) return;
            if (hero !== null && hero !== first.hero) noteGesture("heroPlaced");
            onClose();
          }}
        />
      }
      onClose={onClose}
    >
      <div>
        {led && (
          <div className="party-leader" data-testid="march-leader">
            <LineIcon name="attack" size={20} />
            <HeroStrip
              {...{ state, lang, onOrder }}
              slot="offense"
              gesture="heroPlaced"
              planned
              lead={hero}
              onLead={setHero}
            />
            {hero !== null && move !== null && (
              <p className="send-note is-warning hero-swap" role="status" data-testid="march-takes">
                {leadMoveText(lang, hero, move)}
              </p>
            )}
          </div>
        )}
        <PartyRows
          {...{ state: pool, lang, pick }}
          listed={marchPool({ ...state, guards: partyOf() })}
          elsewhere={(id: TroopId) =>
            elsewhereText(lang, all[id] - pool.troops[id], state.guards[id])
          }
        />
      </div>
    </SendSheet>
  );
}
