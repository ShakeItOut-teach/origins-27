export { handleOrder, handleState } from "./service";
export type {
  Commit,
  OrderReply,
  Outcome,
  Repository,
  ServerDeps,
  StateReply,
  StoredPlayer,
} from "./service";
export { createMemoryRepository } from "./memory";
export {
  createMemoryCommunity,
  dayOf,
  describeOrder,
  describeReturn,
  describeTake,
  describeVisit,
  handleFeedback,
} from "./community";
export type {
  CommunityRepository,
  FeedbackDeps,
  FeedbackRecord,
  FeedbackReply,
  OrderRecord,
  TakeRecord,
  VisitRecord,
} from "./community";
// Le monde partagé : la vitrine d'un joueur, et la relecture des vitrines venues de la base.
export { humanCard, readCrowd } from "@o27/core";
// Les combats entre humains : la file des attaques, des renforts et des espionnages.
export { afterCommit, contextFor, settleDue } from "./war";
export type {
  AttackRow,
  EscortRecord,
  RaidRecord,
  Settlement,
  SpyRecord,
  WarRepository,
} from "./war";
export { createMemoryWar } from "./memory";
export type { MemoryWar } from "./memory";
// La politique des bannières (chef, guerres) et la discussion d'alliance.
export { recordPolitics } from "./politics";
export type { PoliticsRepository } from "./politics";
export { CHAT_LIMITS, cleanMessage, createMemoryChat, handleChat } from "./chat";
export type { ChatMessage, ChatReply, ChatRepository } from "./chat";
// La porte d'entrée du jeu, que la fonction Supabase branche sur la vraie base.
export { createGame } from "./router";
export type { GameDeps } from "./router";
// La fonction `pousser` : les notifications dues, envoyées aux téléphones (QV-20, ADR 0083).
export { createPusher } from "./notify";
export type { PusherDeps, PushRequest } from "./notify";
export type { PushCrypto } from "./push";
export type { GameRequest, GameResponse } from "./http";
export type { AuthClient, DbClient, DbQuery, DbResult } from "./db";
export { createSupabaseRepositories } from "./repositories";
export type { SupabaseRepositories } from "./repositories";
