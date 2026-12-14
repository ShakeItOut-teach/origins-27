/**
 * Les notes de mise à jour (ADR 0100, point 8) : la trace écrite de ce qui arrive dans le jeu,
 * datée, de la plus récente à la plus ancienne. Le texte de chacune est la clé `update.<id>`, en
 * français et en anglais. Une note dit ce que le joueur voit changer, jamais comment il a été fait.
 */

export const UPDATES = [
  { id: "stillMotion", date: "2026-12-14" },
  { id: "shorterTexts", date: "2026-12-14" },
  { id: "birthQueue", date: "2026-12-14" },
  { id: "hoursTimer", date: "2026-12-14" },
  { id: "foldHelp", date: "2026-12-14" },
  { id: "settingsHome", date: "2026-12-14" },
  { id: "harvestNeed", date: "2026-12-13" },
  { id: "storeCap", date: "2026-12-13" },
  { id: "chestFlight", date: "2026-12-13" },
  { id: "returnFights", date: "2026-12-11" },
  { id: "vesicles", date: "2026-12-11" },
  { id: "pinchZoom", date: "2026-12-09" },
  { id: "undoMinute", date: "2026-12-08" },
  { id: "mapLayers", date: "2026-12-08" },
  { id: "notifications", date: "2026-12-08" },
] as const;
export type UpdateId = (typeof UPDATES)[number]["id"];

/** La mesure (règle C-17) : la page des notes ouverte. */
export const UPDATE_GESTURES = ["updatesOpen"] as const;
