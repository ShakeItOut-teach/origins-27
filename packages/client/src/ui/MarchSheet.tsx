import { marchLeads, partyOf } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { marchForce, marchPlans, marchPool, plannedLead } from "@o27/core/marches-page";
import { contenders } from "@o27/core/hero-page";
import { TROOP_IDS } from "@o27/data";
import type { HeroId, Order } from "@o27/data";
import { useState } from "react";
import { factIcons, legendOf } from "../game/facts";
import { noteGesture } from "../game/gestures";
import { joinLegend, stripLegend } from "../game/heroStrip";
import { marchFacts, marchName } from "../game/marchFacts";
import { marchText } from "../game/marchText";
import type { Lang } from "../game/text";
import { useParty } from "../game/useParty";
import { FactView } from "./FactView";
import { HeroStrip } from "./HeroStrip";
import { LeadFigure } from "./LeadFigure";
import { LineIcon } from "./LineIcon";
import { PartyRows, PartyShortcuts } from "./PartyPicker";
import { SaveDock } from "./SaveDock";
import { SendSheet } from "./SendSheet";

function firstLead(state: PlayerState, march: number): HeroId | null {
  if (state.marches.custom || march === 0) return plannedLead(state, march);
  return marchPlans(state)[march]?.hero ?? marchLeads(state)[march] ?? null;
}

export function MarchSheet(props: {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly march: number;
  readonly onClose: () => void;
  readonly onOrder: (order: Order) => boolean;
}) {
  const { state, lang, march, onOrder, onClose } = props;
  const pool = { ...state, troops: marchPool(state), guards: partyOf() };
  const [first] = useState(() => ({
    hero: firstLead(state, march),
    party: marchPlans(state)[march]?.party ?? partyOf(),
  }));
  const pick = useParty(pool, { start: first.party });
  const [hero, setHero] = useState(first.hero);
  const same = hero === first.hero && TROOP_IDS.every((id) => pick.party[id] === first.party[id]);
  const facts = marchFacts(lang, marchForce(state, hero, pick.party));
  const led = contenders(state, "offense").length > 0;
  return (
    <SendSheet
      lang={lang}
      testId="march-sheet"
      gesture="legendForecast"
      title={marchName(lang, march)}
      figure={led && <LeadFigure hero={hero} stage="sheet" />}
      facts={facts.map((fact) => (
        <FactView key={fact.label} fact={fact} className="send-fact" />
      ))}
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
            if (!same && !onOrder({ type: "setMarch", march, hero, party: pick.party })) return;
            if (!same && hero !== null) noteGesture("heroPicked");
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
              gesture="heroPicked"
              lead={hero}
              onLead={setHero}
            />
          </div>
        )}
        <PartyRows {...{ state: pool, lang, pick }} />
      </div>
    </SendSheet>
  );
}
