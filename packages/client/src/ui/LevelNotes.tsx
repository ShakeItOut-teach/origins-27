import type { PlayerState } from "@o27/core";
import { BALANCE } from "@o27/data";
import type { OrganelleId } from "@o27/data";
import type { LevelOffer, LevelOrder, LevelView } from "../game/levelButton";
import { lackReason } from "../game/missing";
import { useOpenOrganelle } from "../game/organelleOpener";
import { fillText, formatDuration, translate } from "../game/text";
import type { Lang } from "../game/text";
import { ResourceIcon } from "./icons";
import { LandRankHint } from "./LandRankHint";
import { LevelButton } from "./LevelButton";
import { MissingBuildings } from "./MissingBuildings";
import { StorageHint } from "./StorageHint";

interface Props {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly id: OrganelleId;
  readonly view: LevelView;
  readonly onAct: (order: LevelOrder) => void;
}

function Reasons(props: {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly offer: LevelOffer;
}) {
  const { state, lang, offer } = props;
  return offer.lacks.map((lack) => {
    const why = lackReason(state, lack, lang);
    return why === null ? null : (
      <p key={lack.resource} className="level-why" data-testid={`missing-why-${lack.resource}`}>
        <ResourceIcon id={lack.resource} />
        {why}
      </p>
    );
  });
}

function OfferNotes(props: {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly id: OrganelleId;
  readonly offer: LevelOffer;
}) {
  const { state, lang, id, offer } = props;
  const open = useOpenOrganelle();
  return (
    <>
      {offer.land && <LandRankHint {...{ state, id, lang }} level={offer.toLevel} />}
      <StorageHint
        {...{ state, lang, cost: offer.cost }}
        onOpenStore={() => {
          open("vacuole");
        }}
      />
      <Reasons {...{ state, lang, offer }} />
      <MissingBuildings lang={lang} missing={offer.missing} />
    </>
  );
}

export function LevelNotes({ state, lang, id, view, onAct }: Props) {
  const { step, running, nextIn } = view;
  const say = (testId: string, text: string) => (
    <p className="sheet-note" data-testid={testId}>
      {text}
    </p>
  );
  return (
    <>
      {running !== null && step !== null && <LevelButton {...{ state, lang, step, onAct }} />}
      {nextIn !== null &&
        say(
          "sheet-one-build",
          fillText(translate(lang, "queue.one"), { t: formatDuration(nextIn, lang) }),
        )}
      {view.queueFull &&
        say(
          "sheet-queue-full",
          fillText(translate(lang, "queue.full"), { n: BALANCE.buildQueue.size }),
        )}
      {step?.kind === "land" &&
        say("sheet-needs-land", fillText(translate(lang, "landRank.needsLand"), { n: step.level }))}
      {step?.kind === "offer" && <OfferNotes {...{ state, lang, id }} offer={step} />}
    </>
  );
}
