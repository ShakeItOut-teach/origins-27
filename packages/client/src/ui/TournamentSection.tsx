/**
 * Le tournoi des APEX sur l'écran de fermeture (ADR 0111 ; spécification du tournoi, partie 3,
 * point 3), à côté du podium : le Hall of Fame du monde, la ligne du joueur et ses rencontres, les
 * alliances, puis le classement des APEX. Tant que le monde se compte, il le dit et le redemande
 * (`game/serverPoll.ts`) ; une panne se dit aussi. Chargé à la demande (règle F-15).
 */
import type { TextKey } from "@o27/data";
import { useEffect, useMemo, useState } from "react";
import { noteGesture } from "../game/gestures";
import { organismName } from "../game/organismName";
import { pollOffsetSeconds, pollServer } from "../game/serverPoll";
import type { ServerView } from "../game/serverPoll";
import { tournamentPending } from "../game/tournament";
import type { TournamentReply } from "../game/tournament";
import { meetingLines, mineLine } from "../game/tournament-text";
import { fillText, translate } from "../game/text";
import type { Lang } from "../game/text";
import { ApexEngraving } from "./ApexEngraving";
import { FameWorldView } from "./HallOfFame";
import { TournamentArmy } from "./TournamentArmy";
import { TournamentMeetings } from "./TournamentMeetings";
import { TournamentBanners, TournamentStandings } from "./TournamentStandings";
import "./Tournament.css";

type Text = (key: TextKey) => string;
type Counted = Extract<TournamentReply, { readonly kind: "counted" }>;

const START: ServerView<TournamentReply> = { reply: null, failed: false };

/** Le tournoi, redemandé tant que la partie se fige ou que le monde se compte. */
function useTournament(load: (() => Promise<TournamentReply | null>) | null, seed: number) {
  const [view, setView] = useState(START);
  useEffect(() => {
    if (load === null) return;
    return pollServer({
      load,
      pending: tournamentPending,
      onView: setView,
      offsetSeconds: pollOffsetSeconds(seed),
      network: window,
    });
  }, [load, seed]);
  return view;
}

/** Ce que dit l'écran à la place du tournoi : en attente, en panne, ou le monde qui se compte. */
export function TournamentWaiting({
  lang,
  view,
}: {
  readonly lang: Lang;
  readonly view: ServerView<TournamentReply>;
}) {
  const t: Text = (key) => translate(lang, key);
  const reply = view.reply;
  if (view.failed) return <p className="closing-note is-alert">{t("closing.failed")}</p>;
  if (reply === null) return <p className="closing-note">{t("tournament.loading")}</p>;
  if (reply.kind === "waiting") return <p className="closing-note">{t("closing.notFrozen")}</p>;
  if (reply.kind === "counting") {
    return (
      <p className="closing-note" data-testid="tournament-counting">
        {fillText(t("tournament.counting"), { world: reply.world })}
      </p>
    );
  }
  return null;
}

/** La ligne du joueur et ses rencontres ; sans APEX, une phrase dit pourquoi il n'a pas joué. */
function Mine({ lang, reply }: { readonly lang: Lang; readonly reply: Counted }) {
  const t: Text = (key) => translate(lang, key);
  const lines = useMemo(() => meetingLines(reply), [reply]);
  const me = reply.me;
  if (me === null) {
    return (
      <p className="tournament-note" data-testid="tournament-not-apex">
        {t("tournament.notApex")}
      </p>
    );
  }
  return (
    <>
      <div className="tournament-mine" data-testid="tournament-mine">
        <ApexEngraving lineage={me.lineage} />
        <div>
          <p className="fame-label">{t("tournament.mine")}</p>
          <p className="fame-name">{organismName(lang, me.name)}</p>
          <p className="fame-score">{mineLine(lang, me, reply.standings.length)}</p>
        </div>
      </div>
      {reply.army !== null && <TournamentArmy lang={lang} army={reply.army} />}
      <TournamentMeetings lang={lang} lines={lines} mine={me.lineage} />
    </>
  );
}

/** Le monde compté : le Hall of Fame, la ligne du joueur, les alliances, le classement. */
export function TournamentWorld({ lang, reply }: { readonly lang: Lang; readonly reply: Counted }) {
  const t: Text = (key) => translate(lang, key);
  useEffect(() => {
    noteGesture("tournamentSeen");
  }, []);
  if (reply.standings.length === 0) {
    return (
      <p className="closing-note" data-testid="tournament-empty">
        {fillText(t("tournament.empty"), { world: reply.world })}
      </p>
    );
  }
  return (
    <div className="tournament" data-testid="tournament">
      {reply.fame !== null && (
        <>
          <h3 className="sheet-title">{fillText(t("tournament.fame"), { world: reply.world })}</h3>
          <FameWorldView lang={lang} fame={{ world: reply.world, ...reply.fame }} />
        </>
      )}
      <Mine lang={lang} reply={reply} />
      <TournamentBanners lang={lang} banners={reply.banners} />
      <TournamentStandings
        lang={lang}
        world={reply.world}
        standings={reply.standings}
        me={reply.me}
      />
      {reply.simulated && <p className="tournament-note">{t("tournament.oceanNote")}</p>}
    </div>
  );
}

export function TournamentSection({
  lang,
  seed,
  load,
}: {
  readonly lang: Lang;
  /** La graine de la partie : le décalage propre au joueur quand il redemande. */
  readonly seed: number;
  /** Lit le tournoi ; absent quand le jeu tourne sans serveur. */
  readonly load: (() => Promise<TournamentReply | null>) | null;
}) {
  const t: Text = (key) => translate(lang, key);
  const view = useTournament(load, seed);
  const reply = view.reply;
  return (
    <section className="tournament-section" data-testid="tournament-section">
      {load === null ? (
        <p className="closing-note">{t("tournament.offline")}</p>
      ) : (
        <TournamentWaiting lang={lang} view={view} />
      )}
      {reply?.kind === "counted" && <TournamentWorld lang={lang} reply={reply} />}
    </section>
  );
}
