import {
  attackEndsShield,
  attacksToday,
  isAlly,
  isSpecimen,
  keepsShield,
  raidOffer,
  sortieAt,
} from "@o27/core";
import type { PlayerState, Rival, Sortie } from "@o27/core";
import { contenders } from "@o27/core/hero-page";
import { BALANCE } from "@o27/data";
import type { Order, TextKey, TroopId } from "@o27/data";
import { useState } from "react";
import { bannerTag } from "../game/banner";
import { raidBlocked } from "../game/blocked";
import { placeLine } from "../game/coords";
import { guardText } from "../game/cutText";
import { sendLegend } from "../game/forecastLegend";
import { joinLegend, stripLegend } from "../game/heroStrip";
import { noteGesture } from "../game/gestures";
import { keepKeyboard } from "../game/keyboardRoom";
import { marchShort } from "../game/marchFacts";
import { organismName } from "../game/organismName";
import { weakenedKey } from "../game/rivalGuard";
import {
  countsDouble,
  raidSituation,
  relationOf,
  rivalSigns,
  spyFoiled,
  spyTellsGuard,
  spyingOn,
  targetOf,
  unseenKey,
} from "../game/rivalView";
import type { Spying } from "../game/rivalView";
import { rivalFacts } from "../game/rivalReport";
import { firstOdds, firstRaidOffer, noProbeText, notEnoughText } from "../game/sendText";
import { counterOf, rivalFight } from "../game/targetForecast";
import type { Fight } from "../game/targetForecast";
import { fillText, translate } from "../game/text";
import type { Lang } from "../game/text";
import { isVisible } from "../game/unlock";
import { useFriendRival } from "../game/useFriendRival";
import { marchOf, useMarch } from "../game/useMarch";
import type { MarchPick } from "../game/useMarch";
import { useParty } from "../game/useParty";
import type { PartyPick } from "../game/useParty";
import { useReveal } from "../game/useReveal";
import { FriendFights } from "./FriendFights";
import { LineIcon } from "./LineIcon";
import { MarchNow } from "./MarchNow";
import { MarchPicks } from "./MarchPicks";
import { PartyLeader, PartyRows, PartyShortcuts } from "./PartyPicker";
import { RaiderWarning } from "./RaiderWarning";
import { RelationMark } from "./RelationMark";
import { RevengeNote } from "./RevengeNote";
import { RivalReport } from "./RivalReport";
import { SendDock } from "./SendDock";
import { SendFact, TripFacts } from "./SendFact";
import { SendSheet } from "./SendSheet";
import { Weakness } from "./Weakness";

interface Props {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly rival: Rival;
  readonly onClose: () => void;
  readonly onOrder: (order: Order) => boolean;
}

export function RivalSheet({ state, rival, lang, onClose, onOrder }: Props) {
  const march = useMarch(state);
  const { led } = march;
  const offer = raidOffer(led, rival, state.now);
  const fight = rivalFight(led, rival);
  const mine = sortieAt(state, "raid", rival.id);
  const spying = spyingOn(state, rival);
  const blocked = raidBlocked(state, raidSituation(state, rival, offer.energy, lang), lang);
  const choosing = mine === null && blocked === null;
  const pick = useParty(led, { memory: "rival", ...(choosing && { fight }) });
  const [tried, setTried] = useState(false);
  const failed = tried && spyFoiled(state, rival.id);
  const unseen = unseenKey(rival, spying, fight.guard);
  const why =
    unseen === null
      ? (firstOdds(state, fight, lang) ??
        notEnoughText(fight.guard, lang, !failed && spyTellsGuard(state, rival, spying)))
      : translate(lang, unseen);
  const report = rivalFacts(state, lang, rival, offer);
  const known = { state, lang, rival };
  const isFriend = useFriendRival(state, rival);
  return (
    <SendSheet
      lang={lang}
      testId="rival-sheet"
      gesture="legendForecast"
      title={<RivalTitle {...known} />}
      facts={
        <>
          <RobotTag {...known} />
          <RevengeNote {...{ ...known, isFriend }} />
          {!choosing && !rival.human && (
            <SendFact
              lang={lang}
              icon="defense"
              name="label.guard"
              value={guardText(fight.guard, lang)}
            />
          )}
          {choosing && (
            <TripFacts {...{ state, lang }} durationMs={offer.durationMs} energy={offer.energy} />
          )}
          {spying.more && <ProbesLeft {...{ lang, spying }} />}
          <AllyTag {...known} />
        </>
      }
      entries={() => {
        const asked = { choosing, going: pick.count, led: contenders(state, "offense").length > 0 };
        return joinLegend(
          lang,
          sendLegend(
            lang,
            state.tier,
            choosing ? ["time", "energy"] : [],
            rivalSigns(rival, spying, fight.guard, asked),
            report,
          ),
          choosing
            ? stripLegend(lang, state, "offense", march.index === null ? undefined : march.lead)
            : [],
        );
      }}
      quick={
        choosing && (
          <PartyShortcuts {...{ lang, pick, why }} just onChoose={march.leave}>
            <MarchPicks {...{ state, lang, march, pick }} />
          </PartyShortcuts>
        )
      }
      dock={
        <RivalDock
          {...{ ...known, mine, fight, pick, march, spying, blocked, why, onOrder, onClose }}
          onSpy={() => {
            setTried(onOrder({ type: "spyRival", rival: rival.id }));
          }}
        />
      }
      above={[failed, spying.level, spying.probes > 0, state.intel[rival.id]?.at].join()}
      onClose={onClose}
    >
      <RivalWarnings
        {...{ state, lang, rival, choosing, failed }}
        weakened={offer.weakened && !spying.ally}
      />
      <RivalReport facts={report} level={spying.level}>
        {countsDouble(rival, spying.level) && <Weakness kind={rival.kind} lang={lang} />}
      </RivalReport>
      {choosing && (
        <div>
          <PartyLeader {...{ state, lang, onOrder, march }} />
          <PartyRows {...{ lang, pick }} state={led} counter={counterFor(fight, rival, spying)} />
        </div>
      )}
      <RivalNotes {...{ ...known, spying, choosing }} />
      <FriendFights {...{ state, lang }} className="send-note" isKnown={isFriend === true} />
    </SendSheet>
  );
}

const counterFor = (fight: Fight, rival: Rival, spying: Spying) =>
  countsDouble(rival, spying.level)
    ? (id: TroopId): number | null => counterOf(fight, id)
    : undefined;

function RivalDock(
  props: Props & {
    readonly mine: Sortie | null;
    readonly fight: Fight;
    readonly pick: PartyPick;
    readonly march: MarchPick;
    readonly spying: Spying;
    readonly blocked: string | null;
    readonly why: string;
    readonly onSpy: () => void;
  },
) {
  const { state, lang, rival, mine, fight, pick, march, spying, blocked, why, onOrder } = props;
  const button = spying.more ? <SpyButton {...{ lang, spying }} onSpy={props.onSpy} /> : null;
  const note = spying.more && spying.probes === 0 ? noProbeText(state, lang) : undefined;
  if (mine !== null)
    return (
      <>
        <MarchNow {...{ state, lang, onOrder }} sortie={mine} name="rival" />
        {note !== undefined && <p className="send-note">{note}</p>}
        {button !== null && <div className="send-actions">{button}</div>}
      </>
    );
  return (
    <SendDock
      {...{ lang, pick, fight, why }}
      state={march.led}
      note={marchShort(lang, march.view) ?? note}
      blocked={blocked === null ? null : { text: blocked, testId: "rival-status" }}
      spy={{ first: spying.probes > 0 && fight.guard.known === "range", button }}
      label={translate(lang, "action.raid")}
      offer={firstRaidOffer(state, lang)}
      testId="rival-raid"
      onSend={() => {
        const base = { type: "sendRaid", rival: rival.id, party: pick.party } as const;
        const order = { ...base, ...marchOf(march) };
        if (pick.sent(onOrder(order))) props.onClose();
      }}
    />
  );
}

type Known = Pick<Props, "state" | "lang" | "rival">;

function RivalTitle({ state, lang, rival }: Known) {
  return (
    <>
      {state.alliance !== null && rival.banner !== null && (
        <small className="banner-tag">{bannerTag(lang, rival.banner)} </small>
      )}
      <RelationMark relation={relationOf(state, rival.id)} lang={lang} />
      {organismName(lang, rival.name)}
    </>
  );
}

function RobotTag({ lang, rival }: Known) {
  return (
    isSpecimen(rival.name) && (
      <span className="send-note" data-testid="rival-robot">
        {translate(lang, "organism.robot")}
      </span>
    )
  );
}

function AllyTag({ state, lang, rival }: Known) {
  return (
    isAlly(state, rival) && (
      <span className="badge" data-testid="rival-ally">
        {translate(lang, "label.ally")}
      </span>
    )
  );
}

function RivalWarnings(props: {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly rival: Rival;
  readonly choosing: boolean;
  readonly failed: boolean;
  readonly weakened: boolean;
}) {
  const { state, lang } = props;
  const said = useReveal<HTMLParagraphElement>(props.failed);
  const endsShield = attackEndsShield(state, state.now) && !keepsShield(state, !props.rival.human);
  const told: readonly (readonly [string, TextKey, boolean])[] = [
    ["rival-weakened", weakenedKey(state), props.weakened],
    ["shield-drop", "label.shieldDrop", props.choosing && endsShield],
  ];
  return (
    <>
      {props.choosing && <RaiderWarning {...{ lang, tier: state.tier, rival: props.rival.id }} />}
      {props.failed && (
        <p className="send-note is-warning" ref={said} data-testid="rival-spy-failed">
          {translate(lang, "spy.failed")}
        </p>
      )}
      {told
        .filter(([, , shown]) => shown)
        .map(([id, key]) => (
          <p key={id} className="send-note is-warning" data-testid={id}>
            {translate(lang, key)}
          </p>
        ))}
    </>
  );
}

const probesText = (lang: Lang, spying: Spying, key: TextKey): string =>
  fillText(translate(lang, key), { n: String(spying.probes), max: String(spying.most) });

function ProbesLeft({ lang, spying }: { readonly lang: Lang; readonly spying: Spying }) {
  return (
    <SendFact
      lang={lang}
      icon="spy"
      name="label.probes"
      value={probesText(lang, spying, "count.outOf")}
      tone={spying.probes === 0 ? "missing" : undefined}
      testId="rival-probes"
    />
  );
}

function RivalNotes(props: Known & { readonly spying: Spying; readonly choosing: boolean }) {
  const { state, lang, rival, spying, choosing } = props;
  const target = spying.ally ? null : targetOf(state, rival);
  const t = (key: TextKey): string => translate(lang, key);
  return (
    <>
      {isVisible("worldMap", state.tier) && (
        <p className="send-note" data-testid="rival-zone">
          {placeLine(lang, rival, rival.zone)}
        </p>
      )}
      {target !== null && (
        <p className="send-note" data-testid="rival-versus">
          {t("versus.rules")}{" "}
          {fillText(t("versus.today"), {
            n: String(attacksToday(state, target.slot)),
            max: String(BALANCE.rivals.versus.perTargetPerDay),
          })}
        </p>
      )}
      {!spying.ally && spying.receptors === 0 && !(rival.human && choosing) && (
        <p className="send-note" data-testid="rival-spy-locked">
          {t("spy.needReceptors")}
        </p>
      )}
    </>
  );
}

function SpyButton(props: {
  readonly lang: Lang;
  readonly spying: Spying;
  readonly onSpy: () => void;
}) {
  const { lang, spying } = props;
  return (
    <button
      type="button"
      className="button button-quiet send-spy"
      disabled={spying.probes <= 0}
      aria-label={probesText(lang, spying, "action.spyProbe")}
      data-testid="rival-spy"
      onMouseDown={keepKeyboard}
      onClick={() => {
        noteGesture("forecastSpy");
        props.onSpy();
      }}
    >
      <LineIcon name="spy" />
      {translate(lang, "action.spy")}
    </button>
  );
}
