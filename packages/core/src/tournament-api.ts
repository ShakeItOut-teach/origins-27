/**
 * Ce que le moteur montre du tournoi des APEX (ADR 0111) : les rencontres, les unités, le
 * classement d'un monde, son Hall of Fame et sa mesure, et le Hall of Fame des saisons passées
 * donné avec la foule. Rangé à part pour que `index.ts` reste sous sa taille (règle C-03).
 */
export {
  HALL_OF_FAME_LINES,
  HALL_OF_FAME_MEMBERS,
  hallOfFame,
  readHallOfFame,
  readSpeciesName,
} from "./hall-of-fame";
export { tournamentMeeting } from "./tournament";
export { tournamentEntry } from "./tournament-entry";
export { apexUnit } from "./tournament-units";
export { apexArmy } from "./tournament-army";
export type { ApexArmy, ArmyCell } from "./tournament-army";
export { simulatedEntries, simulatedPlay } from "./tournament-simulated";
export { apexMeetings, worldTournament } from "./tournament-world";
export { readTournamentFame, tournamentFame, tournamentMeasure } from "./tournament-fame";
export type { FameApex, TournamentFame, TournamentMeasure } from "./tournament-fame";
export type {
  BannerStanding,
  TournamentStanding,
  WorldTournament,
  WorldTournamentInput,
} from "./tournament-world";
export type {
  TournamentCombat,
  TournamentEntry,
  TournamentMeeting,
  ThirdPointReason,
  TournamentUnit,
} from "./tournament";
