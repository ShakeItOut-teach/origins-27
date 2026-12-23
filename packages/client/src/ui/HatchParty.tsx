import type { HeroId } from "@o27/data";
import { useEffect, useRef } from "react";
import type { RefObject } from "react";
import { openPartyStage } from "../cell/partyStage";
import type { PartyStage } from "../cell/partyStage";
import type { PartyBox } from "../game/hatchMotion";
import { PARTIES } from "../game/hatchParty";
import type { PartyLevel } from "../game/hatchParty";
import { heroImage, rarityOf } from "../game/heroView";
import { partyInks } from "../game/partyInks";
import { tokenMs } from "../game/tokens";

function boxOf(stage: HTMLElement, card: HTMLElement, mouth: HTMLElement): PartyBox {
  const around = stage.getBoundingClientRect();
  const place = card.getBoundingClientRect();
  const source = mouth.getBoundingClientRect();
  return {
    width: around.width,
    height: around.height,
    x: place.x - around.x + place.width / 2,
    y: place.y - around.y + place.height / 2,
    halfWidth: place.width / 2,
    halfHeight: place.height / 2,
    mouthX: source.x - around.x,
    mouthY: source.y - around.y,
  };
}

export function HatchParty(props: {
  readonly level: PartyLevel;
  readonly hero: HeroId;
  readonly calm: boolean;
  readonly card: RefObject<HTMLElement | null>;
  readonly mouth: RefObject<HTMLElement | null>;
}) {
  const { level, hero, calm, card, mouth } = props;
  const canvas = useRef<HTMLCanvasElement>(null);
  const stage = useRef<PartyStage | null>(null);
  const still = useRef(calm);
  useEffect(() => {
    const board = canvas.current;
    if (board === null || card.current === null || mouth.current === null) return undefined;
    const party = PARTIES[level];
    const giant = party.giant ? new Image() : null;
    if (giant !== null) giant.src = heroImage(hero);
    const opened = openPartyStage({
      canvas: board,
      party,
      inks: partyInks(rarityOf(hero)),
      durationMs: still.current ? 0 : tokenMs(party.duration),
      density: window.devicePixelRatio,
      giant,
    });
    stage.current = opened;
    const [slot, source] = [card.current, mouth.current];
    const watch = new ResizeObserver(() => {
      opened.resize(boxOf(board, slot, source));
    });
    watch.observe(board);
    return () => {
      watch.disconnect();
      opened.stop();
      stage.current = null;
    };
  }, [level, hero, card, mouth]);
  useEffect(() => {
    if (calm) stage.current?.settle();
  }, [calm]);
  return <canvas ref={canvas} className="hatch-party" data-testid="hatch-party" aria-hidden />;
}
