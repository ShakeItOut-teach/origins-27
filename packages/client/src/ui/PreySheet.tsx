import { sortieAt } from "@o27/core";
import type { PlayerState, PreyOffer } from "@o27/core";
import { TROOP_IDS } from "@o27/data";
import type { Order, PreyKind, TroopId } from "@o27/data";
import { preyBlocked } from "../game/blocked";
import { FIGHT_SIGNS, sendLegend } from "../game/forecastLegend";
import { joinLegend, stripLegend } from "../game/heroStrip";
import { marchShort } from "../game/marchFacts";
import { preyTarget } from "../game/partyMemory";
import { notEnoughText } from "../game/sendText";
import { counterOf, huntFight } from "../game/targetForecast";
import { formatSigned, translate } from "../game/text";
import type { Lang } from "../game/text";
import { marchOf, useMarch } from "../game/useMarch";
import { useParty } from "../game/useParty";
import { FactLevel } from "./FactView";
import { MarchNow } from "./MarchNow";
import { MarchPicks } from "./MarchPicks";
import { PartyLeader, PartyRows, PartyShortcuts } from "./PartyPicker";
import { SendDock } from "./SendDock";
import { SendFact, TripFacts } from "./SendFact";
import { SendSheet } from "./SendSheet";
import { Weakness } from "./Weakness";

type HuntOrder = Extract<Order, { readonly type: "sendHunt" | "huntPredator" | "huntLeviathan" }>;

interface Props {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly target: { readonly id: string; readonly kind: PreyKind };
  readonly offerOf: (state: PlayerState) => PreyOffer;
  readonly title: string;
  readonly name?: string;
  readonly level?: number;
  readonly note?: string;
  readonly closed?: string | null;
  readonly order: (party: Readonly<Record<TroopId, number>>) => HuntOrder;
  readonly onClose: () => void;
  readonly onOrder: (order: Order) => boolean;
}

export function PreySheet(props: Props) {
  const { state, lang, target, onOrder } = props;
  const march = useMarch(state);
  const { led } = march;
  const offer = props.offerOf(led);
  const mine = sortieAt(state, "hunt", target.id);
  const fight = huntFight(led, target.kind, offer.power);
  const blocked = preyBlocked(state, { ...props, offer }, lang);
  const choosing = mine === null && blocked === null;
  const pick = useParty(led, { memory: preyTarget(target.id), ...(choosing && { fight }) });
  const why = notEnoughText(fight.guard, lang);
  const counter = (id: TroopId): number | null => counterOf(fight, id);
  const countered = TROOP_IDS.some((id) => led.troops[id] > 0 && counter(id) !== null);
  const shown = [
    "proteins",
    "time",
    "energy",
    ...(props.level === undefined ? [] : ["level" as const]),
  ] as const;
  const signs = [
    ...(choosing ? FIGHT_SIGNS : []),
    ...(choosing && countered ? ["double" as const] : []),
  ];
  return (
    <SendSheet
      lang={lang}
      testId="prey-sheet"
      gesture="legendForecast"
      title={<PreyTitle {...props} />}
      facts={
        <>
          <SendFact
            lang={lang}
            icon="proteins"
            name="resource.proteins"
            value={formatSigned(offer.proteins, lang)}
            tone="gain"
          />
          <TripFacts {...{ state, lang }} durationMs={offer.durationMs} energy={offer.energy} />
        </>
      }
      entries={() =>
        joinLegend(
          lang,
          sendLegend(lang, state.tier, shown, signs),
          choosing
            ? stripLegend(lang, state, "offense", march.index === null ? undefined : march.lead)
            : [],
        )
      }
      quick={
        choosing && (
          <PartyShortcuts {...{ lang, pick, why }} just onChoose={march.leave}>
            <MarchPicks {...{ state, lang, march, pick }} />
          </PartyShortcuts>
        )
      }
      dock={
        mine !== null ? (
          <MarchNow {...{ state, lang, onOrder }} sortie={mine} name="prey" />
        ) : (
          <SendDock
            {...{ lang, pick, fight, why }}
            state={led}
            note={marchShort(lang, march.view)}
            blocked={blocked === null ? null : { text: blocked, testId: "prey-status" }}
            label={translate(lang, "action.hunt")}
            testId="prey-send"
            onSend={() => {
              if (pick.sent(onOrder({ ...props.order(pick.party), ...marchOf(march) })))
                props.onClose();
            }}
          />
        )
      }
      onClose={props.onClose}
    >
      {choosing && (
        <div>
          <PartyLeader {...{ state, lang, onOrder, march }} />
          <PartyRows {...{ lang, pick, counter }} state={led} />
        </div>
      )}
      {!(choosing && countered) && <Weakness kind={target.kind} lang={lang} />}
      {props.note !== undefined && <p className="send-note">{props.note}</p>}
    </SendSheet>
  );
}

function PreyTitle({ title, name, level }: Pick<Props, "title" | "name" | "level">) {
  if (name === undefined || level === undefined) return <>{title}</>;
  return (
    <>
      <span className="voice-only">{title}</span>
      <span aria-hidden="true">
        {name} <FactLevel level={level} />
      </span>
    </>
  );
}
