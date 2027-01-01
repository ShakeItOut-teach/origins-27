import { escortTrip, withoutGuards } from "@o27/core";
import type { PlayerState } from "@o27/core";
import type { TextKey, TroopId } from "@o27/data";
import { escortBlocked } from "../game/blocked";
import { sendLegend } from "../game/forecastLegend";
import type { FeedAttack } from "../game/community";
import { fillText, formatDuration, translate } from "../game/text";
import type { Lang } from "../game/text";
import { useParty } from "../game/useParty";
import { PartyRows, PartyShortcuts } from "./PartyPicker";
import { SendDock } from "./SendDock";
import { TripFacts } from "./SendFact";
import { SendSheet } from "./SendSheet";

export function DefendSheet(props: {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly attack: FeedAttack;
  readonly over: string | null;
  readonly onClose: () => void;
  readonly onSend: (party: Readonly<Record<TroopId, number>>) => boolean;
}) {
  const { state, lang, attack } = props;
  const t = (key: TextKey): string => translate(lang, key);
  const home = withoutGuards(state);
  const pick = useParty(home);
  const trip = escortTrip(state, attack.defenderSlot);
  const blocked = props.over ?? escortBlocked(state, { trip, resolveAt: attack.resolveAt }, lang);
  return (
    <SendSheet
      lang={lang}
      testId="defend-sheet"
      gesture="legendDefend"
      title={fillText(t("feed.defendTitle"), { name: attack.defenderName })}
      facts={trip !== null && <TripFacts {...{ state, lang }} durationMs={trip} />}
      entries={() => sendLegend(lang, state.tier, ["time"], blocked === null ? ["cells"] : [])}
      quick={blocked === null && <PartyShortcuts {...{ lang, pick }} just={false} why="" />}
      dock={
        <SendDock
          {...{ state, lang, pick }}
          blocked={blocked === null ? null : { text: blocked, testId: "defend-blocked" }}
          label={t("feed.send")}
          testId="defend-send"
          onSend={() => {
            pick.sent(props.onSend(pick.party));
          }}
        />
      }
      onClose={props.onClose}
    >
      {blocked === null && <PartyRows {...{ lang, pick }} state={home} />}
      <p className="send-note">{t("feed.defendHint")}</p>
      {props.over === null && (
        <p className="send-note" data-testid="defend-trip">
          {fillText(t("feed.fightIn"), {
            c: formatDuration(Math.max(0, attack.resolveAt - state.now), lang),
          })}
        </p>
      )}
    </SendSheet>
  );
}
