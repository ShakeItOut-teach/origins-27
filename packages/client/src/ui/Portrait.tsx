import { isHeroFigure } from "@o27/data";
import type { FigureId, OutlineId } from "@o27/data";
import { memo, useId, useMemo } from "react";
import {
  PORTRAIT_SIDE,
  ciliaPath,
  cuirassPath,
  fernFronds,
  portraitShape,
} from "../cell/portraitShape";
import type { CellInside, PortraitShape } from "../cell/portraitShape";
import { heroMedalImage } from "../game/heroView";
import type { PortraitLook } from "../game/portraitChoice";
import { portraitHead } from "../game/portraitHead";
import type { HeadFigure } from "../game/portraitHead";
import { portraitTints } from "../game/portraitTint";
import "./Portrait.css";

type Size = "icon" | "case" | "big";

interface PortraitProps extends PortraitLook {
  readonly hue: number;
  readonly seed: number;
  readonly size: Size;
  readonly locked?: boolean;
  readonly onMissing?: (figure: FigureId) => void;
}

const HEAD_SPREAD = 1.127;

function Cell({ inside, small }: { readonly inside: CellInside; readonly small: boolean }) {
  const { nucleus, nucleolus, vacuole } = inside;
  return (
    <>
      <rect className="portrait-wash" width={PORTRAIT_SIDE} height={PORTRAIT_SIDE} />
      {!small && (
        <>
          <g className="portrait-vesicles">
            {inside.vesicles.map(({ x, y, r }, index) => (
              <circle key={index} cx={x} cy={y} r={r} />
            ))}
          </g>
          {inside.mitochondria.map(({ x, y, turn }, index) => (
            <g
              key={index}
              className="portrait-mitochondrion"
              transform={`translate(${String(x)} ${String(y)}) rotate(${String(turn)})`}
            >
              <ellipse rx="6" ry="2.9" />
              <path d="M-3.6-1.9v2.6M-1.2 2.4v-2.8M1.2-2.5v2.9M3.6 1.9v-2.6" />
            </g>
          ))}
          <circle className="portrait-vacuole" cx={vacuole.x} cy={vacuole.y} r={vacuole.r} />
        </>
      )}
      <circle className="portrait-nucleus" cx={nucleus.x} cy={nucleus.y} r={nucleus.r} />
      {!small && (
        <circle className="portrait-pores" cx={nucleus.x} cy={nucleus.y} r={nucleus.r * 0.88} />
      )}
      <circle className="portrait-nucleolus" cx={nucleolus.x} cy={nucleolus.y} r={nucleolus.r} />
    </>
  );
}

function Head(props: {
  readonly figure: HeadFigure;
  readonly radius: number;
  readonly size: Size;
  readonly locked: boolean;
  readonly onMissing: PortraitProps["onMissing"];
}) {
  const { figure, radius, locked, onMissing } = props;
  const half = radius * (locked ? 0.8 : HEAD_SPREAD);
  const href =
    locked && isHeroFigure(figure)
      ? heroMedalImage(figure)
      : portraitHead(figure, props.size === "big");
  return (
    <image
      data-known={locked ? "false" : undefined}
      href={href}
      x={PORTRAIT_SIDE / 2 - half}
      y={PORTRAIT_SIDE / 2 - half + (locked ? 0 : 1)}
      width={half * 2}
      height={half * 2}
      onError={() => onMissing?.(figure)}
    />
  );
}

function Outline(props: {
  readonly outline: OutlineId;
  readonly seed: number;
  readonly small: boolean;
}) {
  const { outline, seed, small } = props;
  if (outline === "cilia") return <path className="portrait-cilia" d={ciliaPath(seed, small)} />;
  if (outline === "cuirass")
    return <path className="portrait-cuirass" d={cuirassPath(seed, small)} />;
  if (outline === "membrane") return null;
  return fernFronds(small).map(({ stem, leaves }) => (
    <g key={stem} className="portrait-frond">
      <path className="portrait-leaves" d={leaves} />
      <path className="portrait-stem" d={stem} />
    </g>
  ));
}

function Water({ shape }: { readonly shape: PortraitShape }) {
  return (
    <>
      <rect className="portrait-deep" width={PORTRAIT_SIDE} height={PORTRAIT_SIDE} />
      <path className="portrait-middle" d={shape.ring(0.82)} />
      <path className="portrait-shallow" d={shape.ring(0.56)} />
    </>
  );
}

function PortraitFigure(props: PortraitProps) {
  const { figure, water, outline, hue, seed, size, locked = false, onMissing } = props;
  const small = size === "icon";
  const clip = useId();
  const shape = useMemo(() => portraitShape(seed, outline, small), [seed, outline, small]);
  const membrane = shape.ring(1);
  const veiled = locked && figure !== null;
  return (
    <svg
      className={`portrait${small ? " is-small" : ""}${locked ? " is-locked" : ""}`}
      viewBox={`0 0 ${String(PORTRAIT_SIDE)} ${String(PORTRAIT_SIDE)}`}
      style={portraitTints(hue, water)}
      aria-hidden="true"
    >
      <clipPath id={clip}>
        <path d={membrane} />
      </clipPath>
      {outline !== "ferns" && <Outline {...{ outline, seed, small }} />}
      <g clipPath={`url(#${clip})`}>
        <Water shape={shape} />
        {veiled && <rect className="portrait-veil" width={PORTRAIT_SIDE} height={PORTRAIT_SIDE} />}
        {figure === "cell" && <Cell inside={shape.inside} small={small} />}
        {figure !== null && figure !== "cell" && (
          <Head {...{ figure, size, locked, onMissing }} radius={shape.radius} />
        )}
        {!small && !locked && <path className="portrait-hatches" d={shape.hatches} />}
        {!locked && <path className="portrait-shine" d={shape.shine} />}
      </g>
      <path className="portrait-membrane" d={membrane} />
      {!small && !locked && <path className="portrait-inner" d={shape.ring(0.945)} />}
      {outline === "ferns" && <Outline {...{ outline, seed, small }} />}
    </svg>
  );
}

export const Portrait = memo(PortraitFigure);
