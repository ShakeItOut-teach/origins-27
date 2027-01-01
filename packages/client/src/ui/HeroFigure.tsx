import type { HeroId } from "@o27/data";
import { useEffect, useRef, useState } from "react";
import { useHeroLife } from "../game/heroLife";
import type { HeroStage } from "../game/heroLife";
import { heroImage } from "../game/heroView";

export function HeroFigure(props: {
  readonly hero: HeroId;
  readonly moving: string;
  readonly stage: HeroStage;
}) {
  const paper = useRef<HTMLDivElement>(null);
  const lives = useHeroLife(props.stage, paper);
  const [ready, setReady] = useState("");
  useEffect(() => {
    if (!lives) return undefined;
    return () => {
      setReady("");
    };
  }, [lives]);
  const shown = lives && ready === props.moving;
  return (
    <div ref={paper} className="hero-paper">
      <img
        src={heroImage(props.hero)}
        alt=""
        decoding="async"
        className={shown ? "is-replaced" : undefined}
      />
      {lives && (
        <img
          key={props.moving}
          src={props.moving}
          alt=""
          decoding="sync"
          loading="lazy"
          className={shown ? undefined : "is-replaced"}
          onLoad={(event) => {
            const done = (): void => {
              setReady(props.moving);
            };
            event.currentTarget.decode().then(done, () => undefined);
          }}
        />
      )}
    </div>
  );
}
