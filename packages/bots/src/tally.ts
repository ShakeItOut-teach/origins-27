/**
 * Ce que le robot compte en lisant les événements du jeu : butin, attaques, chasses, coffres.
 * `second` est la seconde de partie où il lit l'événement.
 */
export interface Tally {
  /** Butin rapporté et butin perdu faute de place, en millionièmes. */
  lootGained: number;
  lootLost: number;
  raidsWon: number;
  raidsLost: number;
  firstRaidResultSeconds: number | null;
  attacksRepelled: number;
  attacksSuffered: number;
  firstAttackSeconds: number | null;
  firstHuntWonSeconds: number | null;
  huntsLost: number;
  chestsOpened: number;
  challengeChestsOpened: number;
}

type Event = { readonly type: string };

export function emptyTally(): Tally {
  return {
    lootGained: 0,
    lootLost: 0,
    raidsWon: 0,
    raidsLost: 0,
    firstRaidResultSeconds: null,
    attacksRepelled: 0,
    attacksSuffered: 0,
    firstAttackSeconds: null,
    firstHuntWonSeconds: null,
    huntsLost: 0,
    chestsOpened: 0,
    challengeChestsOpened: 0,
  };
}

function countLoot(tally: Tally, event: Event): void {
  if (event.type === "expeditionReturned" && "lost" in event && "gained" in event) {
    tally.lootLost += Number(event.lost);
    tally.lootGained += Number(event.gained);
  }
}

function countAttack(tally: Tally, event: Event, second: number): void {
  if (event.type === "attackRepelled") tally.attacksRepelled += 1;
  if (event.type === "attackSuffered") tally.attacksSuffered += 1;
  if (event.type === "attackRepelled" || event.type === "attackSuffered") {
    tally.firstAttackSeconds ??= second;
  }
}

function countRaid(tally: Tally, event: Event, second: number): void {
  if (event.type !== "raidReturned" || !("won" in event) || !("cancelled" in event)) return;
  if (event.cancelled === true) return;
  tally.firstRaidResultSeconds ??= second;
  if (event.won === true) tally.raidsWon += 1;
  else tally.raidsLost += 1;
}

function countChest(tally: Tally, event: Event): void {
  if (event.type !== "chestOpened" || !("challenge" in event)) return;
  tally.chestsOpened += 1;
  if (event.challenge === true) tally.challengeChestsOpened += 1;
}

function countHunt(tally: Tally, event: Event, second: number): void {
  if (event.type !== "huntReturned" || !("won" in event) || !("cancelled" in event)) return;
  if (event.cancelled === true) return;
  if (event.won === true) tally.firstHuntWonSeconds ??= second;
  else tally.huntsLost += 1;
}

/** Ajoute les événements lus à la seconde `second`. */
export function countEvents(tally: Tally, events: readonly Event[], second: number): void {
  for (const event of events) {
    countLoot(tally, event);
    countAttack(tally, event, second);
    countRaid(tally, event, second);
    countChest(tally, event);
    countHunt(tally, event, second);
  }
}
