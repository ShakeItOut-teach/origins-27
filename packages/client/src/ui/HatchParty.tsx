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

const MOUTH = 0.52;

function boxOf(stage: HTMLElement, card: HTMLElement, shell: HTMLElement): PartyBox {
  const around = stage.getBoundingClientRect();
  const place = card.getBoundingClientRect();
  const mouth = shell.getBoundingClientRect();
  return {
    width: around.width,
    height: around.height,
    x: place.x - around.x + place.width / 2,
    y: place.y - around.y + place.height / 2,
    halfWidth: place.width / 2,
    halfHeight: place.height / 2,
    mouthX: mouth.x - around.x + mouth.width / 2,
    mouthY: mouth.y - around.y + mouth.height * MOUTH,
  };
}

export function HatchParty(props: {
  readonly level: PartyLevel;
  readonly hero: HeroId;
  readonly calm: boolean;
  readonly card: RefObject<HTMLElement | null>;
  readonly shell: RefObject<HTMLElement | null>;
}) {
  const { level, hero, calm, card, shell } = props;
  const canvas = useRef<HTMLCanvasElement>(null);
  const stage = useRef<PartyStage | null>(null);
  const still = useRef(calm);
  useEffect(() => {
    const board = canvas.current;
    if (board === null || card.current === null || shell.current === null) return undefined;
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
    const [slot, base] = [card.current, shell.current];
    const watch = new ResizeObserver(() => {
      opened.resize(boxOf(board, slot, base));
    });
    watch.observe(board);
    return () => {
      watch.disconnect();
      opened.stop();
      stage.current = null;
    };
  }, [level, hero, card, shell]);
  useEffect(() => {
    if (calm) stage.current?.settle();
  }, [calm]);
  return <canvas ref={canvas} className="hatch-party" data-testid="hatch-party" aria-hidden />;
}
