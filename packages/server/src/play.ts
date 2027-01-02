/**
 * Une visite et un ordre, et ce qu'ils laissent en base après la réponse : la vitrine du joueur
 * (ce que les autres humains de la saison voient de lui) et de quoi mesurer l'audience. Une
 * visite porte aussi la sanction que le joueur n'a pas encore vue (`sanction`, R-142d).
 */
import { humanCard } from "@o27/core";
import {
  CHEAT,
  FIRST_HOUR_AWAY_MINUTES,
  FRIEND_ARRIVAL_GESTURES,
  GESTURE_MAX,
  SPLICED_CELLS_MAX,
} from "@o27/data";
import type { GameEvent, PlayerState } from "@o27/core";
import type { AutoBackGesture, FriendArrival } from "@o27/data";
import { dayOf, describeOrder, describeReturn, describeTake, describeVisit } from "./community";
import type { FeedbackDeps } from "./community";
import { freezeFirst } from "./freeze";
import type { FreezeDeps } from "./freeze";
import {
  FRIENDS_TIER,
  countFriends,
  friendChestMeasure,
  friendChestsWaiting,
  noteFriendCount,
} from "./friendChests";
import type { CountDeps } from "./friendChests";
import { friendRaidWarning } from "./friendRaids";
import { friendRequestsWaiting } from "./friendRequests";
import { friendCodeOf } from "./friends";
import { json, STATUS } from "./http";
import type { GameResponse } from "./http";
import { catchUpMeasures, heroMeasures } from "./heroMeasure";
import type { HeroMeasure } from "./heroMeasure";
import { landMeasures } from "./landMeasure";
import { chosenGenes } from "./mutationShare";
import { hiddenNames } from "./nameReports";
import { later, noteGestures } from "./notes";
import type { NoteDeps } from "./notes";
import { plannedNotifications } from "./notify";
import { countFirst, readPodium } from "./podium";
import { readTournament } from "./tournament";
import { reserveMeasures } from "./reserveMeasure";
import { portraitMeasure } from "./portraitMeasure";
import { firstRaidMeasure } from "./firstRaidMeasure";
import { cameBack, firstHourMeasure, refillMeasure } from "./firstHourMeasure";
import { pendingSanction } from "./sanction";
import { marchMeasure } from "./marchMeasure";
import { sortieMeasure } from "./sortieMeasure";
import { boostMeasure } from "./boostMeasure";
import { donationMeasure } from "./donationMeasure";
import { questMeasure } from "./questMeasure";
import { splicingMeasure } from "./splicingMeasure";
import { handleOrder, handleState } from "./service";
import type { OrderReply, ServerDeps } from "./service";

export type PlayDeps = ServerDeps &
  FeedbackDeps &
  Pick<FreezeDeps, "crowdOfWorld"> &
  NoteDeps & { readonly seasonId: number };

type SeasonNotes = NoteDeps & Pick<PlayDeps, "seasonId">;

function noteHeroes(deps: SeasonNotes, heroes: readonly HeroMeasure[]): void {
  if (heroes.length === 0) return;
  later(deps, "noter_heros_lot", {
    p_saison: deps.seasonId,
    p_mesures: Object.fromEntries(heroes.map((added) => [added.measure, added.amount])),
  });
}

function stepNotes(deps: NoteDeps): (before: PlayerState, after: PlayerState) => void {
  return (before, after) => {
    noteGestures(deps, dayOf(after.now), after.tier, {
      ...portraitMeasure(before, after),
      ...firstRaidMeasure(before, after),
      ...refillMeasure(before, after),
    });
  };
}

export function autoBackMeasure(
  before: PlayerState,
  after: PlayerState,
  back: boolean,
): Readonly<Partial<Record<AutoBackGesture, number>>> {
  const away = after.now - (before.presence?.at ?? after.now);
  if (!back || !before.autoHarvest || away <= FIRST_HOUR_AWAY_MINUTES * 60_000) return {};
  const trips = Math.min(after.counters.mapHarvests - before.counters.mapHarvests, GESTURE_MAX);
  return trips > 0 ? { autoBack: 1, autoBackTrips: trips } : { autoBack: 1 };
}

export function keptNotes(deps: NoteDeps, back: boolean): Pick<ServerDeps, "onKept"> {
  return {
    onKept: (before, after) => {
      noteGestures(deps, dayOf(after.now), after.tier, {
        ...firstHourMeasure(before, after, back),
        ...autoBackMeasure(before, after, back),
      });
    },
  };
}

function birthNotes(deps: CountDeps): Pick<ServerDeps, "onFriendBorn" | "onFriendsCounted"> {
  return {
    onFriendBorn: (born: PlayerState, arrival: FriendArrival) => {
      noteGestures(deps, dayOf(born.now), born.tier, { [FRIEND_ARRIVAL_GESTURES[arrival]]: 1 });
    },
    onFriendsCounted: (count) => {
      noteFriendCount(deps, count);
    },
  };
}

export function catchUpNotes(deps: SeasonNotes): (events: readonly GameEvent[]) => void {
  return (events) => {
    noteHeroes(deps, catchUpMeasures(events));
  };
}

/**
 * Les prochains instants à prévenir sur le téléphone (QV-20), écrits après la réponse. Le moteur
 * fait avancer la partie pour les trouver (ADR 0110) : si ce calcul échouait, l'erreur va au
 * journal et la visite ou l'ordre, déjà écrits, répondent quand même (règle B-07).
 */
function planNotifications(
  deps: PlayDeps,
  playerId: string,
  state: PlayerState,
  visit: boolean,
): void {
  let args: Readonly<Record<string, unknown>>;
  try {
    args = plannedNotifications(playerId, state, visit);
  } catch (error) {
    deps.log(error);
    return;
  }
  later(deps, "prevoir_notifications", args);
}

/** Met à jour la vitrine du joueur, après la réponse. La base la range dans le monde du joueur. */
function showCard(deps: PlayDeps, playerId: string, state: PlayerState): void {
  later(deps, "montrer_vitrine", {
    p_joueur: playerId,
    p_saison: deps.seasonId,
    p_place: state.slot,
    p_carte: humanCard(state),
  });
}

/**
 * Garde la marque de l'adresse de la visite (spécification R-142, partie 5.1), avant la réponse :
 * la détection en dépend, elle ne va donc pas dans un travail qui peut se perdre (règle B-07).
 * Une marque qui ne s'écrit pas est journalisée et ne coûte pas la visite au joueur.
 */
async function noteMark(deps: PlayDeps, playerId: string, mark: string): Promise<void> {
  try {
    const result = await deps.db.rpc("noter_marque", {
      p_joueur: playerId,
      p_jour: dayOf(deps.clock()),
      p_marque: mark,
      p_garder_jours: CHEAT.markDays,
      // La saison : pour repérer les autres joueurs de la saison venus de la même adresse.
      p_saison: deps.seasonId,
    });
    if (result.error !== null) deps.log(result.error);
  } catch (error) {
    deps.log(error);
  }
}

async function markThenCount(
  deps: PlayDeps,
  playerId: string,
  mark: string | null,
  tier: number,
): Promise<number | null> {
  if (mark !== null) await noteMark(deps, playerId, mark);
  if (tier < FRIENDS_TIER) return 0;
  await countFriends(deps, deps.seasonId, playerId);
  return friendChestsWaiting(deps, deps.friends);
}

/**
 * Après la fermeture (R-139), un lot de parties est figé d'abord, puis la clôture avance d'un
 * pas : un monde compté, le podium qui avance, ou un lot de rangs de la saison.
 */
async function closeFirst(deps: PlayDeps, playerId: string): Promise<void> {
  await freezeFirst(deps, playerId);
  await countFirst(deps, playerId);
}

/** Le podium de la saison, après un pas de la clôture (tâche A4). */
export async function playPodium(deps: PlayDeps, playerId: string): Promise<GameResponse> {
  await closeFirst(deps, playerId);
  return readPodium(deps, playerId);
}

/** Le tournoi des APEX du monde du joueur, après un pas de la clôture (ADR 0111). */
export async function playTournament(deps: PlayDeps, playerId: string): Promise<GameResponse> {
  await closeFirst(deps, playerId);
  return readTournament(deps, playerId);
}

export async function playState(
  deps: PlayDeps,
  playerId: string,
  body: unknown,
  mark: string | null = null,
): Promise<GameResponse> {
  await closeFirst(deps, playerId);
  const reply = await handleState(
    {
      ...deps,
      onCatchUp: catchUpNotes(deps),
      ...birthNotes(deps),
      ...keptNotes(deps, cameBack(body)),
    },
    playerId,
    friendCodeOf(body),
  );
  if (reply.status === "done") {
    // La marque et la sanction à voir, en même temps : une marque ne fait jamais partir de
    // sanction (seulement un signalement, que le gardien regarde).
    const friendly = reply.state.tier >= FRIENDS_TIER;
    const [friendChests, sanction, friendRaids, friendRequests, reportedNames] = await Promise.all([
      markThenCount(deps, playerId, mark, reply.state.tier),
      pendingSanction(deps, playerId, deps.seasonId),
      friendly ? friendRaidWarning(deps, deps.seasonId, playerId) : undefined,
      friendly ? friendRequestsWaiting(deps, deps.seasonId, playerId) : 0,
      hiddenNames(deps, playerId),
    ]);
    showCard(deps, playerId, reply.state);
    // Les prochains instants à prévenir sur le téléphone (QV-20) ; rien sans appareil abonné.
    planNotifications(deps, playerId, reply.state, true);
    // La mesure de la réserve de départ (règle C-17, ADR 0141) : deux appels au plus, sans le
    // joueur, et seulement les jours 1 à 11.
    for (const added of reserveMeasures(reply)) {
      later(deps, "noter_reserve", {
        p_saison: deps.seasonId,
        p_mesure: added.measure,
        p_quantite: added.amount,
      });
    }
    const visit = describeVisit(playerId, reply.state, reply.state.now, body);
    later(deps, "noter_visite", {
      p_joueur: playerId,
      p_jour: visit.day,
      p_jour_saison: visit.seasonDay,
      p_palier: visit.tier,
      p_puissance: visit.power,
      p_langue: visit.lang,
      p_appareil: visit.device,
      p_installe: visit.installed,
      p_source: visit.source,
      p_saison: reply.state.seasonStart,
      p_planche: visit.plate,
    });
    // Les gestes faits à l'écran : des totaux par jour et par palier, sans le joueur.
    noteGestures(deps, visit.day, visit.tier, visit.gestures);
    return json(STATUS[reply.status], {
      ...reply,
      ...(sanction === null ? {} : { sanction }),
      ...(friendRaids === undefined ? {} : { friendRaids }),
      ...(friendChests === 0 ? {} : { friendChests }),
      ...(friendRequests === 0 ? {} : { friendRequests }),
      ...(reportedNames?.length === 0 ? {} : { reportedNames }),
    });
  }
  return json(STATUS[reply.status], reply);
}

const orderGestures = (body: unknown, reply: OrderReply): Readonly<Record<string, number>> => ({
  ...sortieMeasure(body, reply),
  ...marchMeasure(body, reply),
  ...donationMeasure(body, reply),
  ...boostMeasure(body, reply),
  ...questMeasure(body, reply),
  ...friendChestMeasure(body, reply),
});

export async function playOrder(
  deps: PlayDeps,
  playerId: string,
  body: unknown,
): Promise<GameResponse> {
  await closeFirst(deps, playerId);
  let before: PlayerState | null = null;
  const noteStep = stepNotes(deps);
  const reply = await handleOrder(
    {
      ...deps,
      onCatchUp: catchUpNotes(deps),
      onAccepted: (ready, after) => {
        before = ready;
        noteStep(ready, after);
      },
      ...birthNotes(deps),
      ...keptNotes(deps, false),
    },
    playerId,
    body,
  );
  const record =
    reply.status === "done" ? describeOrder(playerId, reply.state.now, body, reply) : null;
  if (reply.status === "done") {
    showCard(deps, playerId, reply.state);
    planNotifications(deps, playerId, reply.state, false);
  }
  for (const [name, moved] of [
    ["prendre_gisement", describeTake(playerId, body, reply)],
    ["rendre_gisement", describeReturn(playerId, reply)],
  ] as const) {
    if (moved === null) continue;
    later(deps, name, {
      p_saison: deps.seasonId,
      p_gisement: moved.deposit,
      p_quantite: moved.amount,
      p_joueur: moved.player,
    });
  }
  // La mesure de la terre ferme (règle C-17, ADR 0115) : deux appels au plus, sans le joueur.
  for (const added of landMeasures(body, reply)) {
    later(deps, "noter_terre", {
      p_saison: deps.seasonId,
      p_mesure: added.measure,
      p_quantite: added.amount,
    });
  }
  noteHeroes(deps, heroMeasures(body, reply, before));
  if (record !== null) {
    noteGestures(deps, record.day, record.tier, orderGestures(body, reply));
    const spliced = splicingMeasure(body, reply);
    noteGestures(deps, record.day, record.tier, spliced, SPLICED_CELLS_MAX);
  }
  // Les gènes pris comptent dans la part des espèces de la saison (QV-18) : deux au plus, une
  // ligne de la grille (ADR 0112), donc deux appels au plus.
  for (const picked of chosenGenes(reply)) {
    later(deps, "noter_mutation", {
      p_saison: deps.seasonId,
      p_mutation: picked.mutation,
      p_premiere: picked.first,
    });
  }
  if (record?.error) later(deps, "noter_refus", { p_jour: record.day, p_code: record.error });
  // Les ordres arrivés après la fermeture (R-139) sont comptés avec les autres refus.
  if (reply.status === "closed") {
    later(deps, "noter_refus", { p_jour: dayOf(deps.clock()), p_code: "closed" });
  }
  if (record !== null) {
    later(deps, "noter_ordre", {
      p_joueur: playerId,
      p_jour: record.day,
      p_jour_saison: record.seasonDay,
      p_palier: record.tier,
      p_type: record.type,
      p_accepte: record.ok,
    });
  }
  return json(STATUS[reply.status], reply);
}
