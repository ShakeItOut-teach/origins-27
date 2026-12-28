import { useId, useSyncExternalStore } from "react";
import { questTrip } from "../game/questTrip";
import type { QuestTrip } from "../game/questTrip";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { isVisible } from "../game/unlock";
import "./SettingsEntries.css";

export function QuestTripEntry(props: {
  readonly lang: Lang;
  readonly tier: number;
  readonly trip?: QuestTrip;
}) {
  const { lang, tier, trip = questTrip() } = props;
  const label = useId();
  const { on } = useSyncExternalStore(trip.subscribe, trip.get, trip.get);
  if (!isVisible("dailyQuests", tier)) return null;
  return (
    <button
      type="button"
      className="menu-entry"
      aria-pressed={on}
      aria-labelledby={label}
      data-testid="menu-quest-trip"
      onClick={() => {
        trip.turn(!on);
      }}
    >
      <span id={label}>{translate(lang, "questTrip.setting")}</span>
      <span className="settings-entry-state">{translate(lang, on ? "zoom.on" : "zoom.off")}</span>
    </button>
  );
}
