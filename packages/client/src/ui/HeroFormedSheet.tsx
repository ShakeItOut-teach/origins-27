import type { HeroId } from "@o27/data";
import { useMemo, useRef } from "react";
import { formedReveal } from "../game/formedHeroes";
import { partyLevel } from "../game/hatchParty";
import { rarityOf } from "../game/heroView";
import { revealSaid } from "../game/revealWords";
import { useAnnounce } from "../game/screenBusy";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { useFormedParty } from "../game/useFormedParty";
import { Dialog } from "./Dialog";
import { GlyphClose } from "./GlyphClose";
import { HatchParty } from "./HatchParty";
import { RevealCard } from "./RevealCard";
import "./CapsuleOpening.css";
import "./StageHead.css";
import "./Hatch.css";
import "./HeroActions.css";
import "./HeroFormed.css";

interface Props {
  readonly lang: Lang;
  readonly hero: HeroId;
  readonly isHeld: boolean;
  readonly onDone: () => void;
}

export function HeroFormedScene({ lang, hero, onDone }: Omit<Props, "isHeld">) {
  const reveal = useMemo(() => formedReveal(hero), [hero]);
  const { calm, touch, end } = useFormedParty(reveal, onDone);
  const card = useRef<HTMLDivElement>(null);
  const mouth = useRef<HTMLSpanElement>(null);
  const next = useRef<HTMLButtonElement>(null);
  const level = partyLevel(reveal, rarityOf(hero));
  const close = { label: translate(lang, "action.close"), onClose: end };
  return (
    <Dialog
      veilClassName="veil capsule-veil"
      className="capsule-stage hero-formed"
      testId="hero-formed"
      close={close}
      initialFocus={next}
      described
      returnFocus={() => document.querySelector<HTMLElement>(`[data-testid="hero-card-${hero}"]`)}
    >
      {(titleId, textId) => (
        <>
          <header className="stage-head">
            <h2 id={titleId}>{translate(lang, "essence.formed")}</h2>
            <GlyphClose {...close} />
          </header>
          <p id={textId} className="voice-only">
            {revealSaid(lang, reveal)}
          </p>
          <div
            className={`capsule-scene is-open party-${level ?? "common"}${calm ? " is-calm" : ""}`}
            data-testid="hero-formed-scene"
            data-calm={calm}
          >
            {level !== null && <HatchParty {...{ level, hero, calm, card, mouth }} />}
            <button
              type="button"
              className="capsule-anywhere"
              tabIndex={-1}
              aria-hidden="true"
              onClick={touch}
            />
            <div className="hero-formed-rise">
              <div ref={card} className="hatch-slot">
                <RevealCard reveal={reveal} lang={lang} />
              </div>
              <span ref={mouth} className="hero-formed-mouth" aria-hidden="true" />
            </div>
            <div className="hero-actions">
              <button
                ref={next}
                type="button"
                className="button"
                data-testid="hero-formed-next"
                onClick={end}
              >
                {translate(lang, "action.continue")}
              </button>
            </div>
          </div>
        </>
      )}
    </Dialog>
  );
}

export function HeroFormedSheet({ isHeld, ...scene }: Props) {
  const [phase] = useAnnounce("due", isHeld);
  return phase === "shown" ? <HeroFormedScene {...scene} /> : null;
}
