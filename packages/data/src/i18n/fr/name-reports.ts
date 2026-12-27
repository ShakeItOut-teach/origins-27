export const frNameReports = {
  "nameReport.ask": "Signaler ce nom",
  "nameReport.wait": "Signaler ce nom…",
  "nameReport.done": "Nom signalé",
  "nameReport.gone": "Ce joueur ne porte plus ce nom.",
  "nameReport.limit": "{n} noms signalés aujourd’hui, pas plus. Réessayez demain.",
  "nameReport.failed": "Le signalement n’est pas parti. Réessayez dans un instant.",
} as const;

export type NameReportsTextKey = keyof typeof frNameReports;
