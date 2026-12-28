import type { EssenceGain } from "@o27/core";
import { essenceLines, essencesLeft } from "../game/essenceReport";
import type { Lang } from "../game/text";
import { LineIcon } from "./LineIcon";

export function EssenceLines({ lang, gain }: { readonly lang: Lang; readonly gain: EssenceGain }) {
  const left = essencesLeft(lang, gain);
  return (
    <>
      <dl className="combat-card-lines">
        {essenceLines(lang, gain).map((one) => (
          <div key={one.source} className="combat-card-line" data-testid={`essence-${one.source}`}>
            <dt>
              <LineIcon name="heroCells" size={20} />
              {one.name}
            </dt>
            <dd className="is-gain">{one.gain}</dd>
          </div>
        ))}
      </dl>
      {left !== null && <p data-testid="essence-left">{left}</p>}
    </>
  );
}
