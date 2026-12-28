import type { PlayerState } from "@o27/core";
import { createPart } from "../game/lazyPart";
import type { GameStore } from "../game/store";
import type { Lang } from "../game/text";
import { useFormedHeroes } from "../game/useFormedHeroes";
import { OnDemand } from "./OnDemand";

const sheet = createPart(() =>
  import("./HeroFormedSheet").then((module) => module.HeroFormedSheet),
);

export function HeroFormed(props: {
  readonly state: PlayerState;
  readonly store: Pick<GameStore, "onEvents" | "isReady" | "getState">;
  readonly lang: Lang;
  readonly isHeld: boolean;
}) {
  const { state, store, lang, isHeld } = props;
  const [hero, onDone] = useFormedHeroes(store, state);
  if (hero === null) return null;
  return (
    <OnDemand
      key={hero}
      part={sheet}
      props={{ lang, hero, isHeld, onDone }}
      sheet
      isHeld={isHeld}
      onDismiss={onDone}
    />
  );
}
