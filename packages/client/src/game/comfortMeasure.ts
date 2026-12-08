/** Les noms des gestes du confort de jeu (ADR 0082), pour l'écran des statistiques du gardien. */
import type { ComfortGesture, TextKey } from "@o27/data";

export const COMFORT_GESTURE_NAMES: Readonly<Record<ComfortGesture, TextKey>> = {
  queueIdleSeen: "gesture.queueIdleSeen",
  queueIdleFix: "gesture.queueIdleFix",
  keyTab: "gesture.keyTab",
  keyGo: "gesture.keyGo",
  harvestGroupOpen: "gesture.harvestGroupOpen",
  reportsFoe: "gesture.reportsFoe",
  lossFix: "gesture.lossFix",
  troopKept: "gesture.troopKept",
  again: "gesture.again",
  chestAll: "gesture.chestAll",
  questKept: "gesture.questKept",
  undo: "gesture.undo",
  chatHide: "gesture.chatHide",
  chatQuote: "gesture.chatQuote",
  chatTakeBack: "gesture.chatTakeBack",
  museumFilter: "gesture.museumFilter",
  tutoSkipAll: "gesture.tutoSkipAll",
  mapFilter: "gesture.mapFilter",
  mutationShare: "gesture.mutationShare",
  notifyOpen: "gesture.notifyOpen",
};
