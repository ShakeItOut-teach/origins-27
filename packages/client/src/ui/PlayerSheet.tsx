import { humansBySlot } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { zoneNameKey } from "@o27/data";
import type { TextKey } from "@o27/data";
import { noteGesture } from "../game/gestures";
import { requestMapFocus } from "../game/mapFocus";
import { PageFrame } from "../game/pageFrame";
import { figureLabel } from "../game/portrait-stats";
import { UNKNOWN, playerFacts } from "../game/playerFacts";
import type { PlayerFacts } from "../game/playerFacts";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { PlayerFace } from "./PlayerFace";
import { SheetFrame } from "./SheetFrame";
import "./PlayerSheet.css";

interface Props {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly slot: number;
  readonly toldName?: string;
  readonly onClose: () => void;
}

function Told({ lang, facts }: Pick<Props, "lang"> & { readonly facts: PlayerFacts }) {
  const { human, place, banner } = facts;
  if (!human && place === null && banner === null) return null;
  return (
    <p className="player-told">
      {human && (
        <span className="human-tag" data-testid="player-human">
          {translate(lang, "label.human")}
        </span>
      )}
      {place !== null && (
        <span data-testid="player-zone">{translate(lang, zoneNameKey(place.zone))}</span>
      )}
      {banner !== null && (
        <span data-testid="player-banner">{translate(lang, `banner.${banner}.name`)}</span>
      )}
    </p>
  );
}

export function PlayerSheet({ state, lang, slot, toldName, onClose }: Props) {
  const t = (key: TextKey): string => translate(lang, key);
  const told = toldName !== undefined && !humansBySlot(state).has(slot);
  const facts = told ? UNKNOWN : playerFacts(state, slot);
  const { look, place } = facts;
  const face =
    look.figure === null ? {} : { role: "img", "aria-label": t(figureLabel(look.figure)) };
  return (
    <PageFrame.Provider value={false}>
      <SheetFrame
        title={facts.name ?? toldName ?? t("battle.camp.unknown")}
        testId="player-sheet"
        closeLabel={t("action.close")}
        onClose={onClose}
        side
      >
        <div className="player" data-testid="player">
          <span className="player-face" data-testid="player-face" {...face}>
            <PlayerFace look={look} size="big" />
          </span>
          <Told {...{ lang, facts }} />
          {place !== null && (
            <button
              type="button"
              className="button"
              data-testid="player-map"
              onClick={() => {
                noteGesture("playerMap");
                requestMapFocus({ x: place.x, y: place.y }, `o:${String(slot)}`);
                onClose();
              }}
            >
              {t("battle.foeAt.show")}
            </button>
          )}
        </div>
      </SheetFrame>
    </PageFrame.Provider>
  );
}
