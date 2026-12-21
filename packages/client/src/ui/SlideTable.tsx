import type { PlayerState } from "@o27/core";
import type { OrganelleId, TextKey } from "@o27/data";
import type { CSSProperties } from "react";
import { cellSlots } from "../game/cellSlots";
import type { SlotLook } from "../game/cellSlots";
import { fillText } from "../game/researchTree";
import { buildProgress } from "../game/slideSteps";
import { formatTimer, translate } from "../game/text";
import type { Lang } from "../game/text";
import { isVisible } from "../game/unlock";
import type { MenuTrigger } from "../game/nucleusMenu";
import type { HoldHandlers } from "../game/useHold";
import type { OrganelleGlyph } from "./OrganelleGlyph";
import { QueueMark } from "./SlotMarks";
import "./SlideTable.css";

interface Props {
  readonly state: PlayerState;
  readonly lang: Lang;
  /** Une case touchée : comme l'organite sur la lame, elle mène à sa page ou ouvre sa fiche. */
  readonly onPick: (id: OrganelleId) => void;
  /** Revient à la lame. */
  readonly onSlide: () => void;
  /** L'appui long du noyau, qui ouvre son menu comme sur la lame ; `null` sans menu. */
  readonly hold: HoldHandlers | null;
  /** Ce que la case du noyau dit à voix haute de son menu (règle F-11). */
  readonly trigger: MenuTrigger;
  /** Le pictogramme, passé par la Cellule : chargé à la demande, le tableau n'importe rien de ce que le premier écran porte déjà (règle F-15). */
  readonly Glyph: typeof OrganelleGlyph;
  /** Les organites que le moteur bâtirait ou monterait maintenant, calculés par la Cellule. */
  readonly ready: ReadonlySet<OrganelleId>;
}

/** Ce qu'une case montre d'un coup d'œil, en plus du pictogramme et du niveau. */
interface TileFacts {
  readonly slot: SlotLook;
  /** Le minuteur du chantier, d'une seule unité comme sur la lame (G-07), s'il se montre à ce palier. */
  readonly timer: string | null;
  /** La part faite du chantier, de 0 à 1, ou `null`. */
  readonly progress: number | null;
  /** Le moteur le bâtirait ou le monterait maintenant. */
  readonly ready: boolean;
}

/** Ce que la case dit à voix haute : le nom, le niveau, puis le chantier, la file, et si c'est possible. */
function tileLabel(lang: Lang, { slot, timer, ready }: TileFacts): string {
  const t = (key: TextKey): string => translate(lang, key);
  const name = t(`organelle.${slot.id}.name`);
  // Une phrase par clé, à trous nommés (F-07) : chaque état enveloppe la phrase d'avant.
  let label =
    slot.level === 0
      ? fillText(t("slide.organelleNew"), { o: name })
      : fillText(t("slide.organelle"), { o: name, n: slot.level });
  if (timer !== null) label = fillText(t("slide.withTimer"), { o: label, t: timer });
  if (slot.queued > 0) label = fillText(t("slide.withQueue"), { o: label, n: slot.queued });
  if (ready) label = fillText(t("slide.withReady"), { o: label });
  return label;
}

interface TileProps {
  readonly lang: Lang;
  readonly facts: TileFacts;
  readonly hold: HoldHandlers | null;
  readonly trigger: MenuTrigger;
  readonly onPick: () => void;
  readonly Glyph: typeof OrganelleGlyph;
}

/**
 * Une case de la grille : le médaillon et son pictogramme, le niveau sur sa pastille (G-06), le
 * nom dessous. En chantier : le pictogramme pâle s'encre de bas en haut, le minuteur à la place du
 * niveau (G-07) ; la file au coin, son icône et « +2 » (G-60) ; ce qui est possible maintenant, la marque « + » à
 * l'autre coin (G-07, ADR 0137). Pas encore bâti : pâle, cerclé de pointillés.
 */
function SlideTile({ lang, facts, hold, trigger, onPick, Glyph }: TileProps) {
  const { slot, timer, progress, ready } = facts;
  const t = (key: TextKey): string => translate(lang, key);
  const ink = progress === null ? undefined : ({ "--done": progress } as CSSProperties);
  return (
    <button
      type="button"
      className={`slide-tile ${slot.looks}`}
      style={ink}
      aria-label={tileLabel(lang, facts)}
      data-testid={`table-${slot.id}`}
      {...trigger}
      {...hold}
      onClick={onPick}
    >
      <span className="slide-tile-disc" aria-hidden="true">
        <Glyph id={slot.id} />
        {progress !== null && (
          <span className="slide-tile-ink">
            <Glyph id={slot.id} />
          </span>
        )}
        {ready && <span className="slide-tile-ready">{t("slide.readyMark")}</span>}
        {slot.queued > 0 && (
          <QueueMark lang={lang} queued={slot.queued} className="slide-tile-queue" />
        )}
        {timer !== null && <span className="slide-tile-level">{timer}</span>}
        {timer === null && slot.level > 0 && slot.endsAt === null && (
          <span className="slide-tile-level">{slot.level}</span>
        )}
      </span>
      <span className="slide-tile-name" aria-hidden="true">
        {t(`organelle.${slot.id}.name`)}
      </span>
    </button>
  );
}

/**
 * Le tableau de la Cellule (ADR 0137, 0140) : tous les organites d'un coup d'œil, en une grille d'icônes
 * qui tient sur un écran de téléphone sans défiler (quatre colonnes). Rien ne s'y fait qu'on ne
 * fasse sur la lame : toucher une case mène au même endroit que toucher l'organite ; un appui long
 * sur le noyau ouvre son menu ; « Voir la lame » ramène la cellule.
 */
export function SlideTable(props: Props) {
  const { state, lang, onPick, onSlide, hold, trigger, Glyph } = props;
  if (!isVisible("buildSlots", state.tier)) return null;
  const timers = isVisible("constructionTimer", state.tier);
  return (
    <section
      className="slide-table"
      aria-label={translate(lang, "slide.table")}
      data-testid="slide-table"
    >
      <button
        type="button"
        className="button button-quiet button-small slide-table-back"
        data-testid="table-to-slide"
        onClick={onSlide}
      >
        {translate(lang, "slide.toSlide")}
      </button>
      <div className="slide-table-grid">
        {cellSlots(state).map((slot) => (
          <SlideTile
            key={slot.id}
            lang={lang}
            facts={{
              slot,
              timer:
                slot.endsAt !== null && timers ? formatTimer(slot.endsAt - state.now, lang) : null,
              progress: buildProgress(state, slot.id),
              ready: props.ready.has(slot.id),
            }}
            hold={slot.id === "nucleus" ? hold : null}
            trigger={slot.id === "nucleus" ? trigger : {}}
            onPick={() => {
              onPick(slot.id);
            }}
            Glyph={Glyph}
          />
        ))}
      </div>
    </section>
  );
}
