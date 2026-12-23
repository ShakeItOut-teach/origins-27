/**
 * Les notes du moment, ensemble dans un seul conteneur : elles flottent sur la Cellule au téléphone,
 * dans le bandeau de droite sur un écran large (ui/Notes.css, ADR 0149). Une note ne vit jamais
 * hors de ce conteneur : elle pousserait la page.
 */
import type { PlayerState } from "@o27/core";
import { RESOURCE_IDS } from "@o27/data";
import type { BannerId, ResourceId, TextKey } from "@o27/data";
import { bannerLabel } from "../game/banner";
import type { DoneNote as Done } from "../game/doneNote";
import { strikeNoteKey } from "../game/eventNames";
import { fillText, formatSigned, translate } from "../game/text";
import type { Lang } from "../game/text";
import { ApexNote } from "./ApexNote";
import { companionName } from "./CompanionPanel";
import { DoneNote } from "./DoneNote";
import { ResourceIcon } from "./icons";
import { LossNote } from "./LossNote";
import { MomentNote } from "./MomentNote";

/** Ce que chaque note dit ; `null`, `0` ou `false` : pas de note. */
export interface Moments {
  /** La dernière recherche achevée (évolution, niveau de cellules filles). */
  readonly doneNote: Done | null;
  /** Cellules filles mortes de faim depuis la dernière note. */
  readonly starved: number;
  readonly contestRank: number | null;
  /** La sortie des eaux : la place gagnée. */
  readonly landed: number | null;
  /** La bannière qui vient d'accueillir le joueur, et s'il a été recruté d'office. */
  readonly enlisted: { readonly banner: BannerId; readonly auto: boolean } | null;
  /** La dernière frappe du Léviathan : repoussée, ou ce qu'elle a coûté. */
  readonly beastNote: {
    readonly repelled: boolean;
    readonly sugar: number;
    readonly bricks: number;
    readonly proteins: number;
    readonly troopsLost: number;
  } | null;
  readonly tamed: boolean;
  /** Résultat de la dernière chasse rentrée. */
  readonly huntNote: {
    readonly won: boolean;
    readonly gained: number;
    readonly losses: number;
  } | null;
  readonly loss: { readonly resource: ResourceId; readonly amount: number } | null;
}

export function MomentNotes({
  lang,
  state,
  moments,
  close,
}: {
  readonly lang: Lang;
  readonly state: PlayerState;
  readonly moments: Moments;
  /** Fermer chaque note. */
  readonly close: { readonly [K in keyof Moments]: () => void };
}) {
  const t = (key: TextKey): string => translate(lang, key);
  const { doneNote, starved, contestRank, landed, enlisted, beastNote, tamed, huntNote, loss } =
    moments;
  return (
    <div className="notes" role="status" aria-atomic="false" data-testid="moment-notes">
      {doneNote !== null && <DoneNote note={doneNote} lang={lang} onClose={close.doneNote} />}
      {starved > 0 && (
        <MomentNote
          {...{ lang, testId: "starve-note", good: false, title: t("starve.title") }}
          onClose={close.starved}
        >
          <span>{fillText(t("fact.amount"), { what: t("starve.text"), n: starved })}</span>
        </MomentNote>
      )}
      {contestRank !== null && (
        <MomentNote
          {...{ lang, testId: "contest-note", good: true, title: t("contest.ended") }}
          onClose={close.contestRank}
        >
          <span>{fillText(t("contest.endedRank"), { n: String(contestRank) })}</span>
        </MomentNote>
      )}
      {landed !== null && <ApexNote lang={lang} place={landed} onClose={close.landed} />}
      {enlisted !== null && (
        <MomentNote
          {...{ lang, testId: "alliance-note", good: true }}
          title={enlisted.auto ? t("alliance.recruited") : t("alliance.joined")}
          onClose={close.enlisted}
        >
          <span>{bannerLabel(lang, enlisted.banner)}</span>
        </MomentNote>
      )}
      {beastNote !== null && (
        <MomentNote
          {...{ lang, testId: "leviathan-note", good: beastNote.repelled }}
          title={t(strikeNoteKey(state, beastNote.repelled))}
          onClose={close.beastNote}
        >
          {!beastNote.repelled && (
            <span className="chest-loot">
              {RESOURCE_IDS.map((id) => (
                <span key={id}>
                  <ResourceIcon id={id} />
                  {formatSigned(-beastNote[id], lang)}
                </span>
              ))}
              <span>
                {fillText(t("fact.amount"), {
                  what: t("hunt.losses"),
                  n: beastNote.troopsLost,
                })}
              </span>
            </span>
          )}
        </MomentNote>
      )}
      {tamed && state.companion !== null && (
        <MomentNote
          {...{ lang, testId: "companion-note", good: true, title: t("companion.tamed") }}
          onClose={close.tamed}
        >
          <span>{companionName(lang, state.companion)}</span>
        </MomentNote>
      )}
      {huntNote !== null && (
        <MomentNote
          {...{ lang, testId: "hunt-note", good: huntNote.won }}
          title={<HuntTitle hunt={huntNote} lang={lang} />}
          onClose={close.huntNote}
        >
          <span>{fillText(t("fact.amount"), { what: t("hunt.losses"), n: huntNote.losses })}</span>
        </MomentNote>
      )}
      {loss !== null && <LossNote loss={loss} lang={lang} onClose={close.loss} />}
    </div>
  );
}

/** Le titre de la chasse rentrée : gagnée ou perdue, et les protéines rapportées. */
function HuntTitle({
  hunt,
  lang,
}: {
  readonly hunt: NonNullable<Moments["huntNote"]>;
  readonly lang: Lang;
}) {
  return (
    <>
      {translate(lang, hunt.won ? "hunt.won" : "hunt.lost")}
      {hunt.won && hunt.gained > 0 && (
        <>
          {" · "}
          <ResourceIcon id="proteins" />
          {formatSigned(hunt.gained, lang)}
        </>
      )}
    </>
  );
}
