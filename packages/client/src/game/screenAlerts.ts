/**
 * Les alertes de l'écran, rangées dans le repère « Alertes » de la barre du haut (ADR 0085,
 * ADR 0128) : ce qui menace la cellule en ce moment, dans l'ordre où le joueur les lit.
 * L'attaque qui approche n'y est plus : elle a sa bande, sous les compteurs (ADR 0102).
 */

export type ScreenAlert = "crisis" | "anoxia" | "leviathan";

/** Les alertes en cours. Une crise finie n'en est plus une. */
export function screenAlerts(now: {
  readonly crisis: { readonly phase: "warning" | "on" | "done" } | null;
  readonly anoxia: object | null;
  readonly threat: object | null;
}): ScreenAlert[] {
  const alerts: ScreenAlert[] = [];
  if (now.crisis !== null && now.crisis.phase !== "done") alerts.push("crisis");
  if (now.anoxia !== null) alerts.push("anoxia");
  if (now.threat !== null) alerts.push("leviathan");
  return alerts;
}
