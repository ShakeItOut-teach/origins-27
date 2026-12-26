import type { PlayerState } from "@o27/core";
import { useEffect, useRef } from "react";
import { purseFace } from "../game/starList";
import type { PurseFace } from "../game/starList";
import { fillText, formatCount, translate } from "../game/text";
import type { Lang } from "../game/text";
import { HeroMedal } from "./HeroPlate";
import { LineIcon } from "./LineIcon";
import "./HeroPurse.css";

interface Props {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly onOpen: () => void;
}

function useWidth(element: { readonly current: HTMLElement | null }): void {
  useEffect(() => {
    const node = element.current;
    if (node === null) return;
    const root = document.documentElement;
    const watch = new ResizeObserver(() => {
      root.style.setProperty("--purse-width", `${String(node.offsetWidth)}px`);
    });
    watch.observe(node);
    return () => {
      watch.disconnect();
      root.style.removeProperty("--purse-width");
    };
  }, [element]);
}

function Max({ lang, n }: { readonly lang: Lang; readonly n: string }) {
  return <small>{fillText(translate(lang, "counter.of"), { n })}</small>;
}

function Face({ face, lang }: { readonly face: PurseFace; readonly lang: Lang }) {
  const { near, stars } = face;
  return (
    <>
      <span className="hero-purse-part">
        <LineIcon name="amber" size={20} />
        <span>
          {face.amber}
          {face.amberMax !== null && <Max lang={lang} n={face.amberMax} />}
        </span>
      </span>
      {stars > 0 && (
        <span className="hero-purse-part is-ready" data-testid="purse-stars">
          <LineIcon name="star" size={20} filled />
          <span>{formatCount(stars, lang)}</span>
        </span>
      )}
      {near !== null && (
        <span className="hero-purse-part" data-testid="purse-near">
          <HeroMedal hero={near.hero} />
          {near.cells !== null && (
            <span>
              {formatCount(near.cells.now, lang)}
              <Max lang={lang} n={formatCount(near.cells.max, lang)} />
            </span>
          )}
        </span>
      )}
    </>
  );
}

export function HeroPurse(props: Props) {
  const { state, lang } = props;
  const tongue = useRef<HTMLButtonElement>(null);
  useWidth(tongue);
  const face = purseFace(state, lang);
  return (
    <div className="hero-purse">
      <button
        type="button"
        ref={tongue}
        className="glyph-button hero-purse-button"
        aria-label={face.label}
        data-testid="hero-purse"
        onClick={props.onOpen}
      >
        <Face face={face} lang={lang} />
      </button>
    </div>
  );
}
