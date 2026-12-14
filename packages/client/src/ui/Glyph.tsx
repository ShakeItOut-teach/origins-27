import { useId } from "react";
import type { CSSProperties, ReactElement } from "react";
import type { Engraved, EngravedBody, Layer, Stroke } from "../game/engrave";
import type { GlyphPart } from "../game/glyphsTroops";
import { engrave } from "../game/engrave";
import "./Glyph.css";

/** Le trait d'ombre et le lavis sont décalés vers le bas à droite : la lumière vient d'en haut à gauche. */
const SHADE_SHIFT = "translate(1.3 1.4)";
const WASH_SHIFT = "translate(2.2 2.5)";

/**
 * Une icône n'est gravée qu'une fois : ses hachures et son pointillé sont gardés, rangés par
 * son dessin (deux icônes de même nom ne se mélangent pas).
 */
const engraved = new WeakMap<readonly Layer[], readonly Engraved[]>();
function engravedOf(name: string, layers: readonly Layer[]): readonly Engraved[] {
  const known = engraved.get(layers);
  if (known !== undefined) return known;
  const made = engrave(name, layers);
  engraved.set(layers, made);
  return made;
}

function GlyphBody({
  layer,
  clip,
  wash,
}: {
  readonly layer: EngravedBody;
  readonly clip: string;
  readonly wash: string;
}) {
  const rule = layer.holed === true ? "evenodd" : undefined;
  if (layer.open === true)
    return <path d={layer.d} fillRule={rule} strokeWidth={layer.line ?? 2.3} />;
  return (
    <>
      <clipPath id={clip}>
        <path d={layer.d} clipRule={rule} />
      </clipPath>
      <path d={layer.d} fillRule={rule} className="glyph-shade" transform={SHADE_SHIFT} />
      <path d={layer.d} fillRule={rule} className="glyph-paper" />
      {layer.wash === undefined ? null : (
        <path
          d={layer.d}
          fillRule={rule}
          className="glyph-wash"
          fill={`var(--glyph-${layer.wash})`}
          filter={`url(#${wash})`}
          transform={WASH_SHIFT}
        />
      )}
      {layer.hatchD === "" ? null : (
        <path d={layer.hatchD} clipPath={`url(#${clip})`} className="glyph-hatch" />
      )}
      {layer.stippleD === "" ? null : (
        <path d={layer.stippleD} clipPath={`url(#${clip})`} className="glyph-stipple" />
      )}
      <path d={layer.d} fillRule={rule} strokeWidth={layer.line ?? 2.3} />
    </>
  );
}

function GlyphStroke({ layer }: { readonly layer: Stroke }) {
  const fill = layer.fill === undefined ? undefined : `var(--glyph-${layer.fill})`;
  const tone = layer.tone === undefined ? undefined : `var(--glyph-${layer.tone}-line)`;
  return (
    <path
      d={layer.d}
      fill={fill}
      stroke={layer.width === 0 ? "none" : tone}
      strokeWidth={layer.width === 0 ? undefined : layer.width}
      strokeDasharray={layer.dash}
    />
  );
}

function GlyphLayer({
  layer,
  index,
  id,
}: {
  readonly layer: Engraved;
  readonly index: number;
  readonly id: string;
}) {
  if (layer.kind === "body")
    return <GlyphBody layer={layer} clip={`${id}k${String(index)}`} wash={`${id}w`} />;
  if (layer.kind === "stroke") return <GlyphStroke layer={layer} />;
  return (
    <path
      d={layer.d}
      className="glyph-wash"
      fill={`var(--glyph-${layer.wash})`}
      filter={`url(#${id}w)`}
      stroke="none"
    />
  );
}

/**
 * Les couches rangées en morceaux (ADR 0107) : un morceau qui bouge (cils, flagelle, pattes)
 * est un groupe qui tourne autour de son point d'attache ; un morceau fixe reste tel quel.
 */
function groupParts(drawn: readonly ReactElement[], parts: readonly GlyphPart[]): ReactElement[] {
  const out: ReactElement[] = [];
  let at = 0;
  parts.forEach((part, index) => {
    const slice = drawn.slice(at, at + part.count);
    at += part.count;
    if (part.motion === undefined || part.origin === undefined) {
      out.push(...slice);
      return;
    }
    const origin = { "--origin": `${String(part.origin[0])}px ${String(part.origin[1])}px` };
    out.push(
      <g
        key={`p${String(index)}`}
        className={`glyph-part is-${part.motion}`}
        style={origin as CSSProperties}
      >
        {slice}
      </g>,
    );
  });
  return out;
}

/**
 * Une icône gravée (charte Atlas, § 7 ; ADR 0089) : sans texte, elle se comprend d'un coup
 * d'œil. Elle ne dit rien aux lecteurs d'écran : c'est le bouton qui la porte qui a un nom.
 * Sur le papier, trait d'encre et lavis des pigments ; dans un bouton ouvert (`.is-on`, la
 * planche noire), trait couleur d'os et lavis pâles. Une silhouette de cellule fille donne ses
 * `parts` : ses morceaux qui bougent quand elle est vivante (ADR 0107).
 */
export function Glyph({
  name,
  layers,
  parts,
}: {
  readonly name: string;
  readonly layers: readonly Layer[];
  readonly parts?: readonly GlyphPart[];
}) {
  const id = useId();
  const drawn = engravedOf(name, layers).map((layer, index) => (
    <GlyphLayer key={String(index)} layer={layer} index={index} id={id} />
  ));
  return (
    <svg
      className="glyph"
      viewBox="0 0 48 48"
      aria-hidden="true"
      focusable="false"
      data-glyph={name}
    >
      <filter id={`${id}w`} x="-20%" y="-20%" width="140%" height="140%">
        <feGaussianBlur stdDeviation="1.1" />
      </filter>
      {parts === undefined ? drawn : groupParts(drawn, parts)}
    </svg>
  );
}
