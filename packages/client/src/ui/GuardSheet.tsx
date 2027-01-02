import { partyOf } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { bestGuards, marchViews } from "@o27/core/marches-page";
import type { Order } from "@o27/data";
import { line, legendOf } from "../game/facts";
import { keepKeyboard } from "../game/keyboardRoom";
import { marchText } from "../game/marchText";
import { fillText, formatCount, pluralForm } from "../game/text";
import type { Lang } from "../game/text";
import { useParty } from "../game/useParty";
import { PartyRows, PartyShortcuts } from "./PartyPicker";
import { SaveDock } from "./SaveDock";
import { SendSheet } from "./SendSheet";

const missingIn = (state: PlayerState): number =>
  marchViews(state).reduce((sum, { missing }) => sum + missing, 0);

export function GuardSheet(props: {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly onClose: () => void;
  readonly onOrder: (order: Order) => boolean;
}) {
  const { state, lang, onOrder, onClose } = props;
  const home = { ...state, guards: partyOf() };
  const pick = useParty(home, { start: state.guards });
  const short = missingIn({ ...state, guards: pick.party }) - missingIn(state);
  const key = `guard.leaves.${pluralForm(short, lang)}` as const;
  const shortText = fillText(marchText(lang, key), { n: formatCount(short, lang) });
  return (
    <SendSheet
      side
      lang={lang}
      testId="guard-sheet"
      gesture="legendForecast"
      title={marchText(lang, "guard.change")}
      facts={<span className="send-note">{marchText(lang, "guard.stays")}</span>}
      entries={() => legendOf(lang, [line("cells")])}
      quick={
        <PartyShortcuts
          {...{ lang, pick }}
          just={false}
          why=""
          more={
            <button
              type="button"
              className="button button-small button-quiet"
              data-testid="guard-best"
              onMouseDown={keepKeyboard}
              onClick={() => {
                pick.take(bestGuards(state));
              }}
            >
              {marchText(lang, "guard.best")}
            </button>
          }
        />
      }
      dock={
        <SaveDock
          lang={lang}
          count={pick.count}
          note={short > 0 ? shortText : marchText(lang, "guard.home")}
          testId="guard-save"
          label={marchText(lang, "march.save")}
          onSave={() => {
            if (onOrder({ type: "placeGuards", party: pick.party })) onClose();
          }}
        />
      }
      onClose={onClose}
    >
      <PartyRows {...{ state: home, lang, pick }} />
    </SendSheet>
  );
}
