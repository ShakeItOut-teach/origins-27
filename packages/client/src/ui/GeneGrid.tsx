import { GENE_FAMILIES } from "@o27/data";
import type { TextKey } from "@o27/data";
import { Fragment } from "react";
import { BAND_HEIGHT, cellLabel, segmentLine, traitWord } from "../game/geneGrid";
import type { GeneCell, GeneRow, TraitSegment } from "../game/geneGrid";
import { fillText } from "../game/researchTree";
import { MEDALLION } from "../game/treeShape";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { TreeGlyph, TreeLock } from "./TreeGlyph";
import "./GeneGrid.css";

interface Props {
  readonly grid: readonly GeneRow[];
  /** Les morceaux des traits, entre chaque ligne et la suivante. */
  readonly bands: readonly (readonly TraitSegment[])[];
  /** Les familles de gènes ne se nomment en tête de colonne qu'à leur palier. */
  readonly families: boolean;
  /** Ce qu'attend chaque ligne fermée, par numéro de ligne. */
  readonly opens: Readonly<Record<number, string>>;
  /** Le gène montré en détail sous la grille. */
  readonly shown: string | null;
  readonly lang: Lang;
  readonly onTouch: (cell: GeneCell) => void;
}

/**
 * La grille des gènes, gravée (ADR 0111) : une colonne par famille, la première ligne en haut.
 * Chaque gène est un médaillon ; son état se lit à sa forme et à un mot, jamais à la seule
 * couleur (G-07, G-57) : pris (fond encre, son trait), touché (fond bleu, cerclé de pointillés),
 * écarté (pointillé, « Écarté »), fermé (cadenas, pointillé, et la phrase qui dit quand la ligne
 * s'ouvre). Entre les lignes, les deux traits : le premier en filet plein, le second en double
 * filet ; vers un gène touché, en pointillé.
 */
export function GeneGrid({ grid, bands, families, opens, shown, lang, onTouch }: Props) {
  const t = (key: TextKey): string => translate(lang, key);
  const traced = grid.some((row) => row.cells.some((cell) => cell.trait !== null));
  return (
    <div className="gene-grid" data-testid="gene-grid">
      {families && (
        <div className="gene-grid-heads" aria-hidden="true">
          {GENE_FAMILIES.map((family) => (
            <span key={family} className="gene-grid-head" data-testid={`gene-family-${family}`}>
              {t(`family.${family}.name`)}
            </span>
          ))}
        </div>
      )}
      {grid.map((row, index) => (
        <Fragment key={row.row}>
          <section
            className={`gene-grid-row is-${row.state}`}
            data-testid={`gene-row-${String(row.row)}`}
            aria-label={fillText(t("genes.row.label"), { n: row.row })}
          >
            <ol className="gene-grid-cells">
              {row.cells.map((cell) => (
                <li key={cell.id} className={cell.trait === null ? undefined : traitClass(cell)}>
                  <GeneMedallion
                    cell={cell}
                    shown={cell.id === shown}
                    lang={lang}
                    onTouch={onTouch}
                  />
                </li>
              ))}
            </ol>
            {opens[row.row] !== undefined && (
              <p className="gene-grid-opens" data-testid={`gene-row-opens-${String(row.row)}`}>
                {opens[row.row]}
              </p>
            )}
          </section>
          {bands[index] !== undefined && <TraitBand segments={bands[index]} />}
        </Fragment>
      ))}
      {traced && <TraitLegend lang={lang} />}
    </div>
  );
}

/** La tige qui descend d'un gène pris vers la ligne suivante : pleine ou double, selon son trait. */
function traitClass(cell: GeneCell): string | undefined {
  if (cell.look !== "owned") return undefined;
  return cell.trait === 0 ? "has-trait-first" : "has-trait-second";
}

/** Un médaillon de la grille : le disque gravé, le pictogramme du gène, puis son nom et son mot. */
function GeneMedallion(props: {
  readonly cell: GeneCell;
  readonly shown: boolean;
  readonly lang: Lang;
  readonly onTouch: (cell: GeneCell) => void;
}) {
  const { cell, shown, lang, onTouch } = props;
  const { size, center, radius } = MEDALLION;
  let word: string | null = null;
  if (cell.trait !== null) word = traitWord(cell.trait, lang);
  else if (cell.look === "discarded") word = translate(lang, "genes.discarded");
  return (
    <button
      type="button"
      className={`gene-grid-cell is-${cell.look}${shown ? " is-shown" : ""}`}
      aria-pressed={cell.look === "picked"}
      aria-current={shown ? "true" : undefined}
      aria-label={cellLabel(cell, lang)}
      data-testid={`gene-${cell.id}`}
      onClick={() => {
        onTouch(cell);
      }}
    >
      <svg
        className="gene-grid-medallion"
        viewBox={`0 0 ${String(size)} ${String(size)}`}
        aria-hidden="true"
      >
        {cell.look === "picked" && (
          <circle className="gene-grid-pending" cx={center} cy={center} r={radius + 3.2} />
        )}
        <circle className="gene-grid-disc" cx={center} cy={center} r={radius} />
        <TreeGlyph glyph="gene" />
        {cell.look === "locked" && <TreeLock />}
      </svg>
      <span className="gene-grid-name">
        <span>{translate(lang, `mutation.${cell.id}.name`)}</span>
      </span>
      {word !== null && <span className="gene-grid-word">{word}</span>}
    </button>
  );
}

/** Les traits entre deux lignes, dans une bande de 100 de large : le premier plein, le second double. */
function TraitBand({ segments }: { readonly segments: readonly TraitSegment[] }) {
  return (
    <svg
      className="gene-grid-band"
      viewBox={`0 0 100 ${String(BAND_HEIGHT)}`}
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      {segments.map((segment) => {
        const line = segmentLine(segment, BAND_HEIGHT);
        const pending = segment.pending ? " is-pending" : "";
        const key = `${String(segment.trait)}-${String(segment.from)}`;
        return segment.trait === 0 ? (
          <line
            key={key}
            className={`gene-grid-trait${pending}`}
            {...line}
            vectorEffect="non-scaling-stroke"
          />
        ) : (
          <g key={key}>
            <line
              className={`gene-grid-trait is-double${pending}`}
              {...line}
              vectorEffect="non-scaling-stroke"
            />
            <line
              className={`gene-grid-trait is-gap${pending}`}
              {...line}
              vectorEffect="non-scaling-stroke"
            />
          </g>
        );
      })}
    </svg>
  );
}

/** La légende des deux traits, sous la grille : un filet plein, un double filet, et leurs noms. */
function TraitLegend({ lang }: { readonly lang: Lang }) {
  const sample = { x1: 0, y1: 6, x2: 32, y2: 6 };
  return (
    <p className="gene-grid-legend">
      <span>
        <svg className="gene-grid-sample" viewBox="0 0 32 12" aria-hidden="true">
          <line className="gene-grid-trait" {...sample} />
        </svg>
        {translate(lang, "genes.legend.0")}
      </span>
      <span>
        <svg className="gene-grid-sample" viewBox="0 0 32 12" aria-hidden="true">
          <line className="gene-grid-trait is-double" {...sample} />
          <line className="gene-grid-trait is-gap" {...sample} />
        </svg>
        {translate(lang, "genes.legend.1")}
      </span>
    </p>
  );
}
