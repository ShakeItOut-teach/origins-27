import { GENE_FAMILIES } from "@o27/data";
import type { TextKey } from "@o27/data";
import { Fragment } from "react";
import type { ReactNode } from "react";
import { geneEffectFact, showsEffect } from "../game/geneFacts";
import { BAND_HEIGHT, cellLabel, segmentLine, traitWord } from "../game/geneGrid";
import type { GeneCell, GeneRow, TraitSegment } from "../game/geneGrid";
import { SCREEN_GLYPHS } from "../game/glyphs";
import { GENE_GLYPHS } from "../game/glyphsGenes";
import { fillText, translate } from "../game/text";
import type { Lang } from "../game/text";
import { FactView } from "./FactView";
import { Glyph } from "./Glyph";
import { WaitBadge } from "./WaitBadge";
import "./GeneGrid.css";

interface Props {
  readonly grid: readonly GeneRow[];
  /** Les morceaux des traits, entre chaque ligne et la suivante. */
  readonly bands: readonly (readonly TraitSegment[])[];
  /** Les familles de gènes ne se nomment en tête de colonne qu'à leur palier. */
  readonly families: boolean;
  /** Ce qu'attend une ligne fermée, écrit une fois sous la première qui le porte (`rowNotes`). */
  readonly opens: Readonly<Record<number, string>>;
  readonly shown: string | null;
  readonly waits: boolean;
  readonly under: { readonly row: number; readonly detail: ReactNode } | null;
  readonly lang: Lang;
  readonly onTouch: (cell: GeneCell) => void;
}

/**
 * La grille des gènes, gravée (ADR 0112) : une colonne par famille, la première ligne en haut.
 * Chaque gène est un médaillon qui porte son icône gravée (G-01, G-04) ; son état se lit à sa
 * forme et à un mot, jamais à la seule couleur (G-07, G-57) : pris (fond encre, son trait), touché
 * (fond encre, cerclé de pointillés, son trait à venir), écarté (pointillé, « Écarté »), fermé
 * (le cadenas gravé, pointillé, et la phrase qui dit quand la ligne s'ouvre). Entre les lignes, les deux traits : le premier en filet plein, le second en double
 * filet ; vers un gène touché, en pointillé.
 */
export function GeneGrid(props: Props) {
  const { grid, bands, families, opens, shown, waits, under, lang, onTouch } = props;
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
            className={`gene-grid-row row-${row.state}`}
            data-testid={`gene-row-${String(row.row)}`}
            aria-label={fillText(t("genes.row.label"), { n: row.row })}
          >
            <ol className="gene-grid-cells">
              {row.cells.map((cell) => (
                <li
                  key={cell.id}
                  className={cell.trait === null ? undefined : traitClass(cell)}
                  data-trait={traitName(cell)}
                >
                  <GeneMedallion
                    cell={cell}
                    shown={cell.id === shown}
                    waits={waits && cell.look === "open"}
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
          {under?.row === row.row && under.detail}
          {bands[index] !== undefined && <TraitBand segments={bands[index]} />}
        </Fragment>
      ))}
      {traced && <TraitLegend lang={lang} />}
    </div>
  );
}

/** Le trait qui passe par un gène pris : le premier ou le second (lu aussi par les tests). */
function traitName(cell: GeneCell): "first" | "second" | undefined {
  if (cell.look !== "owned" || cell.trait === null) return undefined;
  return cell.trait === 0 ? "first" : "second";
}

/** La tige qui descend d'un gène pris vers la ligne suivante : pleine ou double, selon son trait. */
function traitClass(cell: GeneCell): string | undefined {
  const trait = traitName(cell);
  return trait === undefined ? undefined : `has-trait-${trait}`;
}

/** Un médaillon de la grille : l'icône gravée du gène dans son cercle, puis son nom et son mot. */
function GeneMedallion(props: {
  readonly cell: GeneCell;
  readonly shown: boolean;
  readonly waits: boolean;
  readonly lang: Lang;
  readonly onTouch: (cell: GeneCell) => void;
}) {
  const { cell, shown, waits, lang, onTouch } = props;
  let word: string | null = null;
  if (cell.trait !== null) word = traitWord(cell.trait, lang);
  else if (cell.look === "discarded") word = translate(lang, "genes.discarded");
  const on = cell.look === "owned" || cell.look === "picked";
  const effect = showsEffect(cell) ? geneEffectFact(lang, cell.id) : null;
  return (
    <button
      type="button"
      className={`gene-grid-cell look-${cell.look}${shown ? " is-shown" : ""}`}
      aria-pressed={cell.look === "picked"}
      aria-current={shown ? "true" : undefined}
      aria-label={cellLabel(cell, lang, effect?.label ?? "")}
      data-testid={`gene-${cell.id}`}
      data-look={cell.look}
      onClick={() => {
        onTouch(cell);
      }}
    >
      <span className={`gene-grid-medallion${on ? " is-on" : ""}`} aria-hidden="true">
        <Glyph name={`gene-${cell.id}`} layers={GENE_GLYPHS[cell.id]} />
        {cell.look === "locked" && (
          <span className="gene-grid-lock">
            <Glyph name="screen-lock" layers={SCREEN_GLYPHS.lock} />
          </span>
        )}
        {waits && (
          <WaitBadge
            waiting={{ count: 1, tone: "reward" }}
            on="page"
            testId={`gene-dot-${cell.id}`}
          />
        )}
      </span>
      <span className="gene-grid-name">
        <span>{translate(lang, `mutation.${cell.id}.name`)}</span>
      </span>
      {effect !== null && (
        <FactView fact={effect} className="gene-grid-effect" testId={`gene-effect-${cell.id}`} />
      )}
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
    <p className="gene-grid-legend" data-testid="gene-grid-legend">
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
