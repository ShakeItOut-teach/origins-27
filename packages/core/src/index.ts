export { createRng, type Rng } from "./rng";
export {
  battleAdvice,
  partyDefense,
  troopAttack,
  troopDefense,
  versusPower,
  withoutFoeAt,
} from "./battle";
export type { BattleAdvice } from "./battle";
export { MICRO, DAY_MS } from "./types";
export type {
  Alliance,
  ApexTitle,
  Battle,
  BattleLine,
  BattleLineKey,
  BattleSide,
  BattleTroop,
  Construction,
  Crowd,
  HallOfFameLine,
  HumanApex,
  HumanCard,
  HumanIntel,
  Politics,
  Escort,
  Duels,
  DailyRecord,
  Report,
  RewardChest,
  DailyQuests,
  Raid,
  Quest,
  Expedition,
  Sortie,
  CellMove,
  IncomingRaid,
  OceanCell,
  PathChoice,
  PathChoices,
  GameEvent,
  Hunt,
  SpliceLot,
  Splicing,
  Training,
  OrderErrorCode,
  OrganelleNeed,
  EvolutionNeed,
  OrderResult,
  PlayerState,
  Presence,
  Step,
} from "./types";
export { advance } from "./advance";
export { BOOST_MS, boostChoices, boostedWork, boostsKept, boostsReady } from "./boost";
export type { BoostChoice } from "./boost";
export { allBoostsOpen } from "./start-boost";
export { undoWindow } from "./undo-window";
export {
  CROWD_MAX_TAKEN,
  benchOf,
  benchPoints,
  crowdStamp,
  humanCount,
  humansBySlot,
  humansPerBanner,
  othersTaken,
  readCrowd,
  withCrowd,
} from "./crowd";
export { humanCard, humanFamilies, topFamily } from "./vitrine";
export { applyOrder } from "./apply";
export {
  canChooseGenes,
  geneDiscarded,
  geneRowOffer,
  geneTraits,
  openRow,
  ownedInRow,
  rowDone,
  rowGenes,
  rowPrice,
  rowTier,
} from "./gene-grid";
export type { GeneRowOffer } from "./gene-grid";
export {
  genomeLevel,
  heroHousePercent,
  mutationCostPercent,
  orderNeeds,
  researchSpeedPercent,
} from "./buildings";
export { nucleusNeeds, orderMissing, rotationRow } from "./rotation";
export { rankAcquired, rankNeeds, rankResearchOffer, type RankResearchOffer } from "./troop-ranks";
export { closedRanks, type ClosedRank } from "./closed-ranks";
export { aliveParty, cellsMissing, groupLeft, troopForce } from "./troop-force";
export type { CellsMissing, TroopForce } from "./troop-force";
export {
  combatLossPercent,
  lossesFor,
  maxTrainable,
  trainingCost,
  takeLosses,
  partyPower,
  partySize,
  huntForce,
  huntWins,
  canTrain,
  partyOf,
  birthsMs,
  trainMs,
  troopsOwned,
  upkeepRate,
  winChance,
} from "./hunt";
export { birthSchedule, type BirthBatch } from "./birth-queue";
export { trainingRefusal } from "./births";
export type { Party } from "./hunt";
export * from "./quests-api";
export { tutorialLoot } from "./tutorials";
export { attackWarning, isNewcomer, nightEnd, protectedUntil } from "./protection";
export { incomingRaid, type IncomingView } from "./incoming-raid";
export { notifyKindOpen, notifyMoments } from "./notify";
export type { NotifyMoment } from "./notify";
export { harvestRoom, loadLoot, onTheWay, partyCarry, reserveRoom, troopCarry } from "./loot";
export {
  defensePower,
  isAlly,
  reinforcements,
  rivalWeakened,
  raidForce,
  raidWins,
  raidOffer,
  nearRivals,
  oceanRivals,
  organismProfile,
  reachableRivals,
  rivalName,
  rivalStats,
  visibleRivals,
} from "./rivals";
export type { RaidOffer, Rival, RivalStats } from "./rivals";
export {
  ZONE_COUNT,
  cellDistance,
  cellIn,
  depositLeft,
  depositLoad,
  depthAt,
  findDeposit,
  migrateOffer,
  oceanDeposits,
  oceanOrganisms,
  oceanRadius,
  organismZone,
  inRichWater,
  playerCell,
  rankOf,
  richRadius,
  richWaters,
  richWeek,
  ringCells,
  zoneAt,
  zoneInner,
  zoneOpenDay,
} from "./ocean";
export type { Deposit, MigrateOffer, OceanOrganism, RichWater } from "./ocean";
export {
  cellFree,
  guestCell,
  migrateArrival,
  migrateBlocked,
  moveBlocked,
  moveOffer,
  nearestFree,
  settleNewborn,
  waitsForMove,
} from "./moves";
export { descentArrival, descentBlocked, descentOffer, leavesChosenCell } from "./descent";
export type { DescentOffer, DescentRefusal } from "./descent";
export { WORLD_PLACES, slotOf } from "./places";
export { arrivalBeside, friendCell, friendPlaces, welcomeInvitee } from "./friend-places";
export type { FriendPlaces } from "./friend-places";
export type { FriendChestContext } from "./friend-chests";
export { seenOrganism, seenOrganisms } from "./seen-organisms";
export type { MigrateRefusal, MoveContext, MoveOffer, MoveRefusal } from "./moves";
export {
  drawnFromLoot,
  gatherDrawn,
  gatherOffer,
  landEventGather,
  playerDeposit,
  playerDeposits,
} from "./gather";
export type { GatherOffer, LandEventGather } from "./gather";
export {
  anoxiaAt,
  bloomPercent,
  eventCovers,
  eventDeposits,
  findEvent,
  landGainPercent,
  oceanEvents,
  playerAnoxia,
  playerTroubles,
  visibleEvents,
} from "./events";
export type { ZoneEvent } from "./events";
export {
  leviathanBeaten,
  leviathanKind,
  leviathanOffer,
  leviathanPower,
  leviathanThreat,
} from "./leviathan";
export {
  allianceLevel,
  alliancePercent,
  allianceTechLevel,
  allianceView,
  bannerMembers,
  bannerOf,
  bannerProgress,
  techLevel,
  techThreshold,
} from "./banners";
export type { TechPool, TechView } from "./banners";
export {
  allianceToday,
  shopRefusal,
  bannerList,
  benchBanner,
  donationCost,
  donationPoints,
  giftFor,
  helpRequests,
  isOfficer,
  nearestBanner,
} from "./alliance";
export type { BannerRow } from "./alliance";
export { HARVESTS_KEPT, REPORTS_KEPT, SPIES_KEPT } from "./reports";
export { drillBonus, drillMaxLevel, drillOffer, drillPercent } from "./drills";
export type { DrillOffer } from "./drills";
export { crisisFamily, crisisKind, crisisOf, crisisPercent, crisisRate } from "./crisis";
export { energyAt, firstHourEnd, inFirstHour, playerSeen } from "./energy";
export { birthUpkeep, energyIn, isFull, netRate, nextEnergyIn } from "./reserves";
export type { BirthUpkeep } from "./reserves";
export type { Crisis, CrisisPhase } from "./crisis";
export { shownName, speciesOf, type Species } from "./species";
export { museumPlate, seasonOver } from "./museum";
export { seasonRankKey, seasonResult } from "./season-result";
export type { SeasonPlace, SeasonResult } from "./season-result";
export { bannerKey, PODIUM_KINDS, worldTally } from "./season-podium";
export type {
  BannerEntry,
  CountedPlayer,
  PlayerEntry,
  PodiumKind,
  PodiumLine,
  WorldTally,
} from "./season-podium";
export type { MuseumPlate } from "./museum";
export { APEX_ORGANELLES, apexArrivals, apexLineage, apexNeeds, apexOffer, onLand } from "./apex";
export type { ApexOffer } from "./apex";
export {
  contestBoard,
  contestChests,
  contestEndsAt,
  contestGain,
  contestProgress,
} from "./contest";
export { contestCalendar, contestPrizes } from "./contest-calendar";
export type { ContestBoard, ContestGain, ContestRow } from "./contest";
export { fossilOfDay, gazette } from "./gazette";
export type { ApexEntry, Gazette, GazetteNews } from "./gazette";
export { leagueGain, leagueOf } from "./league";
export type { LeagueGain } from "./league";
export { cellPower, playerScore, ranking, totalPower, troopPower } from "./power";
export type { RankRow, Ranking } from "./power";
export { readShownPortrait, shownPortrait, withApexTitle } from "./portrait";
export { evaluateTier, orderTier, seasonDay, seasonEndOf, seasonEndsAt, tierWait } from "./unlock";
export type { TierWait } from "./unlock";
export { familyGenes, hasLineage } from "./genes";
export { evolutionBonus, evolutionLevels, evolutionPercent, researchOffer } from "./evolutions";
export type { ResearchOffer } from "./evolutions";
export { nextOpening, seasonCalendar } from "./calendar";
export type { CalendarEntry } from "./calendar";
export {
  capacity,
  foePower,
  levelCost,
  levelDuration,
  maxLevelOf,
  isHigherLevel,
  plannedLevel,
  queueHasRoom,
  queueSchedule,
  queuedDuration,
  modifierPercent,
  productionRate,
  tapYield,
  travelMs,
} from "./stats";
export { createPlayer, deserializeState, needsWorldPlace, serializeState } from "./player";
export type { WorldPlace } from "./player";
export { stampPresence, summarizeAbsence, worthTelling } from "./absence";
export type { AbsenceNews, AbsenceSummary, TroopTally } from "./absence";
export { describeCreature } from "./creature";
export type { Creature } from "./creature";
export { SAVE_VERSION, isNewerSave } from "./save-version";
export {
  cancelReturnMs,
  cellSlot,
  placeOffer,
  recalledAt,
  preyOffer,
  slotCell,
  slotPosition,
  visiblePlaces,
  visiblePrey,
} from "./world";
export type { Offer, Place, Point, Prey, PreyOffer } from "./world";
export {
  receptorLevel,
  rivalReceptors,
  spiedLevel,
  spiesAt,
  spyCapacity,
  spyPower,
  spyReveal,
  guardEstimate,
} from "./spy";
export type { SpyReveal } from "./spy";
export { nucleusCap, nucleusFor, nucleusPercent, ordinaryCapacity, upgradeBlock } from "./stats";
export type { QueuedPlan } from "./stats";
// Les combats entre humains : garde-fous, espionnage, renforts, et le combat joué par le serveur.
export { attacksToday, duelsAt } from "./duels";
export {
  escortTrip,
  humanTarget,
  lootable,
  releaseEscort,
  resolveDuel,
  versusBlock,
} from "./versus";
export type {
  DuelInput,
  DuelResult,
  DuelSummary,
  HumanTarget,
  PendingAttack,
  VersusContext,
} from "./versus";
export { intelOf } from "./versus-spy";
export * from "./sortie-api";
export { freeTroops, withoutGuards } from "./guards";
export { marchLeads, marchOut, withLead } from "./marches";
export { marchViews } from "./march-view";
export type { MarchStatus, MarchView } from "./march-view";
export type { MarchPlan, Marches } from "./types";
export { parseBattle } from "./save-battle";
export {
  anoxiaProof,
  chosenPaths,
  counterPercent,
  forkBranches,
  forkDay,
  NO_PATHS,
  organismPaths,
  PATH_TROOPS,
  pathAllows,
  pathEffectWords,
  pathOf,
  pathPercent,
  pathSpyLevels,
  pathWonLoot,
  rivalPaths,
  troopShown,
  warningMinutes,
} from "./paths";
export type { FoePaths, PathEffectWords, PreviewContext } from "./paths";
// La politique des bannières : alliés, neutres, ennemis ; chef élu ; guerres.
export {
  atWar,
  bannerRelation,
  candidates,
  declaredWar,
  enemiesOf,
  isLeader,
  leaderOf,
  politicsOf,
  slotBanner,
  slotRelation,
  voteOpensAt,
  votesFor,
} from "./politics";
export type { Relation } from "./politics";
export { autoHelp } from "./alliance";
export { readPolitics } from "./crowd";
// Le tournoi des APEX et le Hall of Fame (ADR 0111).
export * from "./tournament-api";
// Les héros, leurs coffres et l'ambre (ADR 0135).
export * from "./heroes-api";
// Les règles que l'écran lit au lieu de les refaire (F-01).
export * from "./screen-api";
export { isCount, isRecord } from "./save-guards";
export { allianceHelpPercent, donationsPerDay } from "./cooperation";
