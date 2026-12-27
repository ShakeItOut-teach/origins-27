export const frNameReports = {
  "nameReport.ask": "Signaler ce nom",
  "nameReport.wait": "Signaler ce nom…",
  "nameReport.done": "Nom signalé",
  "nameReport.gone": "Ce joueur ne porte plus ce nom.",
  "nameReport.limit": "Au plus {n} noms en {hours} heures. Réessayez plus tard.",
  "nameReport.failed": "Le signalement n’est pas parti. Réessayez dans un instant.",
} as const;

export type NameReportsTextKey = keyof typeof frNameReports;
