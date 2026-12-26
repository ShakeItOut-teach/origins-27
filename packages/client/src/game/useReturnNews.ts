/**
 * Ce qui s'ouvre de soi-même au retour du joueur, et pendant qu'il joue (demande du propriétaire
 * du 11/12/2026) : la carte de chaque combat, une à une, puis le bilan du retour. Rien ne
 * s'ouvre par-dessus autre chose : ni sur une fiche, une fenêtre ou un voile, ni pendant un tuto.
 */
import type { AbsenceSummary, GameEvent, PlayerState, Report } from "@o27/core";
import type { RaidingFriendRead } from "@o27/data";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import {
  NO_COMBATS,
  combatKey,
  countCardShown,
  dropCombat,
  enqueueCombats,
  nextShowing,
  shownBoosts,
} from "./combatQueue";
import type { CombatReport, ReturnShowing } from "./combatQueue";
import { noteGesture } from "./gestures";
import { panelOpen } from "./screenBusy";
import type { GameStore } from "./store";
import { isVisible } from "./unlock";

export interface ReturnNews {
  /** Une carte ou le bilan attend : aucun tuto ne commence, « Aller plus loin » patiente. */
  readonly pending: boolean;
  readonly shown: boolean;
  /** La file a rattrapé la partie : on sait ce qui doit s'ouvrir, et dans quel ordre. */
  readonly settled: boolean;
  /** La carte à l'écran, et les accélérateurs gagnés qu'elle annonce. */
  readonly card: CombatReport | null;
  readonly boosts: number;
  /** Après cette carte, quelque chose suit : une autre carte, ou le bilan. */
  readonly more: boolean;
  /** Le bilan à l'écran. */
  readonly summary: AbsenceSummary | null;
  readonly raider: RaidingFriendRead | null;
  /** Ce rapport a été montré sur une carte : pour la rubrique Rapports, il est lu. */
  readonly cardShown: (report: Report) => boolean;
  readonly next: () => void;
  /** « Voir le détail » : la carte se ferme, la fiche du combat s'ouvre à sa place. */
  readonly detail: () => void;
  /** « Continuer » sous le bilan. */
  readonly done: () => void;
  readonly raiderDone: (understood: boolean) => void;
  /** L'écran est libre : la première carte, ou le bilan, s'ouvre. */
  readonly open: () => void;
}

type RaidReturned = Extract<GameEvent, { type: "raidReturned" }>;

const isWonBoost = (event: GameEvent): event is RaidReturned =>
  event.type === "raidReturned" && !event.cancelled && event.boosts > 0;

/** Les accélérateurs gagnés à chaque attaque rentrée, par instant : le rapport ne les garde pas. */
function useFoeBoosts(store: GameStore): ReadonlyMap<number, number> {
  const [boosts, setBoosts] = useState<ReadonlyMap<number, number>>(() => new Map());
  useEffect(
    () =>
      store.onEvents((events) => {
        const won = events.filter(isWonBoost);
        if (won.length === 0) return;
        setBoosts(
          (known) => new Map([...known, ...won.map((event) => [event.at, event.boosts] as const)]),
        );
      }),
    [store],
  );
  return boosts;
}

/** Compte une fois chaque carte et chaque bilan montrés (règle C-17), et retient les cartes vues. */
function useShownCount(
  card: CombatReport | null,
  boosts: number,
  summary: AbsenceSummary | null,
): ReadonlySet<string> {
  const [seen, setSeen] = useState<ReadonlySet<string>>(() => new Set());
  const counted = useRef<{ cards: Set<string>; summary: AbsenceSummary | null }>({
    cards: new Set(),
    summary: null,
  });
  useEffect(() => {
    if (card === null) return;
    const key = combatKey(card);
    if (counted.current.cards.has(key)) return;
    counted.current.cards.add(key);
    countCardShown(boosts);
    setSeen((known) => new Set([...known, key]));
  }, [card, boosts]);
  useEffect(() => {
    if (summary === null || counted.current.summary === summary) return;
    counted.current.summary = summary;
    noteGesture("returnSummary");
  }, [summary]);
  return seen;
}

export function useReturnNews(store: GameStore, state: PlayerState): ReturnNews {
  const freshSince = useSyncExternalStore(store.subscribe, store.getFreshSince);
  const firstVisit = useSyncExternalStore(store.subscribe, store.awaitsFirstVisit);
  const absence = useSyncExternalStore(store.subscribe, store.getAbsence);
  const sent = useSyncExternalStore(store.subscribe, store.getRaider);
  const raider = isVisible("friends", state.tier) ? sent : null;
  const [queue, setQueue] = useState(NO_COMBATS);
  const [showing, setShowing] = useState<ReturnShowing>(null);
  const [shownRaider, setShownRaider] = useState<number | null>(null);
  const foeBoosts = useFoeBoosts(store);
  const reports = state.reports;
  useEffect(() => {
    setQueue((known) => enqueueCombats(known, reports, freshSince));
  }, [reports, freshSince]);

  const raided = showing === "raider" && raider?.id === shownRaider ? raider : null;
  useEffect(() => {
    if (showing === "raider" && raided === null) setShowing(null);
  }, [showing, raided]);

  const waiting = queue.waiting.length;
  const card = showing === "card" ? (queue.waiting[0] ?? null) : null;
  const summary = showing === "summary" ? absence : null;
  const boosts = card?.kind === "raid" ? shownBoosts(foeBoosts.get(card.at) ?? 0, state.tier) : 0;
  const seen = useShownCount(card, boosts, summary);
  const after = (cards: number): ReturnShowing =>
    nextShowing(cards, absence !== null, raider !== null);
  const show = (cards: number): void => {
    setShowing(after(cards));
    setShownRaider(raider?.id ?? null);
  };
  // Avant la première visite, ou un combat neuf pas encore enfilé : on ne sait pas encore ce qui
  // s'ouvrira, aucun tuto ne doit le devancer. Une première visite ratée ne retient plus rien :
  // aucun combat n'est neuf, le reste du jeu passe.
  const unsure = firstVisit || enqueueCombats(queue, reports, freshSince) !== queue;
  return {
    pending: unsure || after(waiting) !== null,
    settled: !unsure,
    shown: card !== null || summary !== null || raided !== null,
    card,
    boosts,
    more: after(waiting - 1) !== null,
    summary,
    raider: raided,
    cardShown: (report) => seen.has(combatKey(report)),
    next() {
      setQueue(dropCombat);
      show(waiting - 1);
    },
    detail() {
      noteGesture("combatDetail");
      setQueue(dropCombat);
      setShowing(null);
    },
    done() {
      store.dismissAbsence();
      setShowing(null);
    },
    raiderDone(understood) {
      if (raider !== null) store.closeRaider(raider.id, understood);
      setShowing(null);
    },
    open() {
      show(waiting);
    },
  };
}

/**
 * Ouvre la carte ou le bilan qui attend, dès que l'écran est libre. `blocked` : un tuto en cours,
 * la page de titre. `now` fait revenir la question à chaque pas de jeu.
 */
export function useReturnGate(news: ReturnNews, blocked: boolean, now: number): void {
  const { shown, pending, settled, open } = news;
  useEffect(() => {
    if (shown || !pending || !settled || blocked || panelOpen(document)) return;
    open();
  }, [shown, pending, settled, blocked, open, now]);
}
