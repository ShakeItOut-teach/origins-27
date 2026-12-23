import { attacksToday, isAlly, isNewcomer, protectedUntil, raidOffer, sortieAt } from "@o27/core";
import type { PlayerState, Rival, Sortie } from "@o27/core";
import { BALANCE } from "@o27/data";
import type { Order, TextKey, TroopId } from "@o27/data";
import { useState } from "react";
import { bannerTag } from "../game/banner";
import { raidBlocked } from "../game/blocked";
import { placeLine } from "../game/coords";
import { guardText } from "../game/cutText";
import { sendLegend } from "../game/forecastLegend";
import { noteGesture } from "../game/gestures";
import { weakenedKey } from "../game/rivalGuard";
import { countsDouble, raidSituation, relationOf, spyingOn, targetOf } from "../game/rivalView";
import type { Spying } from "../game/rivalView";
import { noProbeText, notEnoughText } from "../game/sendText";
import { counterOf, rivalFight } from "../game/targetForecast";
import type { Fight } from "../game/targetForecast";
import { fillText, translate } from "../game/text";
import type { Lang } from "../game/text";
import { useParty } from "../game/useParty";
import type { PartyPick } from "../game/useParty";
import { LineIcon } from "./LineIcon";
import { MarchNow } from "./MarchNow";
import { PartyLeader, PartyRows, PartyShortcuts } from "./PartyPicker";
import { RelationMark } from "./RelationMark";
import { HumanReport, RivalReport } from "./RivalReport";
import { SendDock } from "./SendDock";
import { SendFact, TripFacts } from "./SendFact";
import { SendSheet } from "./SendSheet";

interface Props {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly rival: Rival;
  readonly onClose: () => void;
  readonly onOrder: (order: Order) => boolean;
}

export function RivalSheet({ state, rival, lang, onClose, onOrder }: Props) {
  const offer = raidOffer(state, rival, state.now);
  const fight = rivalFight(state, rival);
  const pick = useParty(state, { memory: "rival", fight });
  const mine = sortieAt(state, "raid", rival.id);
  const spying = spyingOn(state, rival);
  const blocked = raidBlocked(state, raidSituation(state, rival, offer.energy, lang), lang);
  const choosing = mine === null && blocked === null;
  const known = { state, lang, rival };
  return (
    <SendSheet
      lang={lang}
      testId="rival-sheet"
      title={<RivalTitle {...known} />}
      facts={
        <>
          {!choosing && !rival.human && (
            <SendFact
              lang={lang}
              icon="defense"
              name="label.guard"
              value={guardText(fight.guard, lang)}
            />
          )}
          <TripFacts {...{ state, lang }} durationMs={offer.durationMs} energy={offer.energy} />
          <RivalTag {...known} />
        </>
      }
      entries={() => sendLegend(lang, state.tier, ["time", "energy"], true)}
      quick={
        choosing && (
          <PartyShortcuts
            {...{ lang, pick }}
            just={!rival.human}
            why={notEnoughText(fight.guard, lang)}
          />
        )
      }
      dock={<RivalDock {...{ ...known, mine, fight, pick, spying, blocked, onOrder, onClose }} />}
      onClose={onClose}
    >
      <RivalWarnings {...{ state, lang, choosing }} weakened={offer.weakened && !spying.ally} />
      {spying.level > 0 && !spying.ally && (
        <RivalKnown {...{ ...known, offer }} level={spying.level} />
      )}
      {choosing && (
        <div className="send-party">
          <PartyLeader {...{ state, lang }} />
          <PartyRows {...{ state, lang, pick }} counter={counterFor(fight, rival, spying)} />
        </div>
      )}
      <RivalNotes {...{ ...known, spying }} />
    </SendSheet>
  );
}

const counterFor = (fight: Fight, rival: Rival, spying: Spying) =>
  countsDouble(rival, spying.level)
    ? (id: TroopId): number | null => counterOf(fight, rival.kind, id)
    : undefined;

function RivalDock(
  props: Props & {
    readonly mine: Sortie | null;
    readonly fight: Fight;
    readonly pick: PartyPick;
    readonly spying: Spying;
    readonly blocked: string | null;
  },
) {
  const { state, lang, rival, mine, fight, pick, spying, blocked, onOrder } = props;
  const [tried, setTried] = useState(false);
  const button = spying.more ? (
    <SpyButton
      {...{ lang, spying }}
      onSpy={() => {
        setTried(true);
        onOrder({ type: "spyRival", rival: rival.id });
      }}
    />
  ) : null;
  const failed = tried && spying.level === 0 && spying.more && (
    <p className="send-note is-warning" data-testid="rival-spy-failed">
      {translate(lang, "spy.failed")}
    </p>
  );
  if (mine !== null)
    return (
      <>
        {failed}
        <MarchNow {...{ state, lang, onOrder }} sortie={mine} name="rival" />
        {button}
      </>
    );
  return (
    <>
      {failed}
      <SendDock
        {...{ state, lang, pick, fight }}
        blocked={blocked === null ? null : { text: blocked, testId: "rival-status" }}
        forecastId="rival-chance"
        spy={{ first: spying.probes > 0 && fight.guard.known !== "exact", button }}
        note={spying.more && spying.probes === 0 ? noProbeText(state, lang) : undefined}
        label={translate(lang, "action.raid")}
        testId="rival-raid"
        onSend={() => {
          const order = { type: "sendRaid", rival: rival.id, party: pick.party } as const;
          if (pick.sent(onOrder(order))) props.onClose();
        }}
      />
    </>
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
      {rival.name}
    </>
  );
}

function RivalTag({ state, lang, rival }: Known) {
  if (isAlly(state, rival))
    return (
      <span className="badge" data-testid="rival-ally">
        {translate(lang, "label.ally")}
      </span>
    );
  if (!rival.human) return null;
  return (
    <span className="human-tag" data-testid="rival-human">
      {translate(lang, "label.human")}
    </span>
  );
}

function RivalWarnings(props: {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly choosing: boolean;
  readonly weakened: boolean;
}) {
  const { state, lang } = props;
  const guarded = isNewcomer(state) || protectedUntil(state, state.now) > state.now;
  const told: readonly (readonly [string, TextKey, boolean])[] = [
    ["rival-weakened", weakenedKey(state), props.weakened],
    ["shield-drop", "label.shieldDrop", props.choosing && guarded],
  ];
  return told
    .filter(([, , shown]) => shown)
    .map(([id, key]) => (
      <p key={id} className="send-note is-warning" data-testid={id}>
        {translate(lang, key)}
      </p>
    ));
}

function RivalKnown(
  props: Known & {
    readonly offer: ReturnType<typeof raidOffer>;
    readonly level: number;
  },
) {
  const { state, lang, rival } = props;
  if (!rival.human) return <RivalReport {...props} />;
  const intel = state.intel[rival.id];
  return intel === undefined ? null : <HumanReport {...{ state, lang, intel }} />;
}

function RivalNotes(props: Known & { readonly spying: Spying }) {
  const { state, lang, rival, spying } = props;
  const target = spying.ally ? null : targetOf(state, rival);
  const t = (key: TextKey): string => translate(lang, key);
  return (
    <>
      {state.tier >= BALANCE.ocean.tier && (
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
      {!spying.ally && spying.receptors === 0 && (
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
      aria-label={fillText(translate(lang, "action.spyProbe"), {
        n: String(spying.probes),
        max: String(spying.most),
      })}
      data-testid="rival-spy"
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
