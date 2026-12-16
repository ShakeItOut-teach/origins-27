import type { ApexLineage, TextKey } from "@o27/data";
import { useId, useState } from "react";
import { noteGesture } from "../game/gestures";
import { fillText } from "../game/researchTree";
import { FIRST_ROWS, foeName, meetingResult, pointFor } from "../game/tournament-text";
import type { MeetingLine } from "../game/tournament-text";
import { formatCount, translate } from "../game/text";
import type { Lang } from "../game/text";
import { ApexEngraving } from "./ApexEngraving";
import { ApexUnitIcon } from "./ApexUnitIcon";

type Text = (key: TextKey) => string;

/** Deux nombres face à face, en lignes de sommaire : le mot, les points de conduite, le chiffre. */
function Duel({
  lang,
  rows,
}: {
  readonly lang: Lang;
  readonly rows: readonly (readonly [string, number])[];
}) {
  return (
    <dl className="tournament-duel">
      {rows.map(([label, value]) => (
        <div key={label} className="tournament-duel-line">
          <dt>{label}</dt>
          <dd>{formatCount(value, lang)}</dd>
        </div>
      ))}
    </dl>
  );
}

/** À qui va le point : le signe de marge (disque plein, losange vide) puis les mots (G-57). */
function Point({ won, text }: { readonly won: boolean; readonly text: string }) {
  return <p className={`tournament-point ${won ? "is-won" : "is-lost"}`}>{text}</p>;
}

/** La gravure d'une lignée, en grand, et le nom de l'espèce dessous. */
function Side({ lineage, name }: { readonly lineage: ApexLineage; readonly name: string }) {
  return (
    <figure className="tournament-side">
      <ApexEngraving lineage={lineage} />
      <figcaption>{name}</figcaption>
    </figure>
  );
}

/**
 * Une rencontre ouverte : les deux lignées face à face, le premier combat (le joueur attaque), le
 * second (il défend), puis le troisième point, ce qui reste des cellules filles.
 */
export function MeetingDetail({
  t,
  lang,
  line,
  mine,
  id,
}: {
  readonly t: Text;
  readonly lang: Lang;
  readonly line: MeetingLine;
  readonly mine: ApexLineage;
  readonly id: string;
}) {
  const name = foeName(lang, line);
  const [attack, defence] = line.meeting.combats;
  const third = line.meeting.third;
  return (
    <div className="tournament-detail" id={id} data-testid="tournament-detail">
      <div className="tournament-sides">
        <Side lineage={mine} name={t("gazette.you")} />
        {line.foe !== null && <Side lineage={line.foe.lineage} name={name} />}
      </div>
      <h4 className="tournament-step">{t("tournament.attack")}</h4>
      <Duel
        lang={lang}
        rows={[
          [t("tournament.yourForce"), attack.force],
          [t("tournament.theirGuard"), attack.guard],
        ]}
      />
      <Point won={attack.won} text={pointFor(lang, attack.won, name)} />
      <h4 className="tournament-step">{fillText(t("tournament.defend"), { name })}</h4>
      <Duel
        lang={lang}
        rows={[
          [t("tournament.theirForce"), defence.force],
          [t("tournament.yourGuard"), defence.guard],
        ]}
      />
      <Point won={defence.won} text={pointFor(lang, defence.won, name)} />
      <h4 className="tournament-step">{t("tournament.third")}</h4>
      <Duel
        lang={lang}
        rows={[
          [t("tournament.yourLeft"), line.meeting.left[0]],
          [t("tournament.theirLeft"), line.meeting.left[1]],
        ]}
      />
      <Point won={third.mine} text={pointFor(lang, third.mine, name)} />
      {third.by !== "left" && (
        <p className="tournament-note">{t(`tournament.thirdBy.${third.by}`)}</p>
      )}
    </div>
  );
}

/**
 * Les rencontres du joueur, une par adversaire, du mieux classé au dernier : l'issue d'abord ; un
 * toucher ouvre la rencontre, combat par combat (une seule ouverte à la fois). Les premières
 * d'abord, les autres d'un toucher.
 */
export function TournamentMeetings({
  lang,
  lines,
  mine,
}: {
  readonly lang: Lang;
  readonly lines: readonly MeetingLine[];
  /** La lignée du joueur : sa gravure, face à celle d'en face. */
  readonly mine: ApexLineage;
}) {
  const t: Text = (key) => translate(lang, key);
  const [open, setOpen] = useState<number | null>(null);
  const [all, setAll] = useState(false);
  const baseId = useId();
  const shown = all ? lines : lines.slice(0, FIRST_ROWS);
  return (
    <section className="tournament-meetings" data-testid="tournament-meetings">
      <h3 className="sheet-title">{t("tournament.meetings")}</h3>
      <p className="tournament-note">{t("tournament.rule")}</p>
      <ol className="tournament-list">
        {shown.map((line) => {
          const slot = line.meeting.opponent;
          const isOpen = open === slot;
          const detailId = `${baseId}-${String(slot)}`;
          return (
            <li key={slot} className="tournament-meeting">
              <button
                type="button"
                className={`link-button tournament-meeting-head${line.foe === null ? "" : " has-figure"}`}
                aria-expanded={isOpen}
                aria-controls={isOpen ? detailId : undefined}
                data-testid="tournament-meeting"
                onClick={() => {
                  if (!isOpen) noteGesture("tournamentMeeting");
                  setOpen(isOpen ? null : slot);
                }}
              >
                {line.foe !== null && <ApexUnitIcon lineage={line.foe.lineage} size={24} />}
                <span className="tournament-who">
                  <span className="tournament-name">{foeName(lang, line)}</span>
                  {line.foe !== null && <small>{t(`lineage.${line.foe.lineage}.name`)}</small>}
                </span>
                <span className={`tournament-result ${line.won ? "is-won" : "is-lost"}`}>
                  {meetingResult(lang, line)}
                </span>
              </button>
              {isOpen && <MeetingDetail t={t} lang={lang} line={line} mine={mine} id={detailId} />}
            </li>
          );
        })}
      </ol>
      {!all && lines.length > shown.length && (
        <button
          type="button"
          className="link-button tournament-more"
          onClick={() => {
            setAll(true);
          }}
        >
          {fillText(t("tournament.showMeetings"), { n: formatCount(lines.length, lang) })}
        </button>
      )}
    </section>
  );
}
