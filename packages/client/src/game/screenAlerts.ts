/**
 * Les alertes de l'écran, rangées dans le repère « Alertes » de la colonne de gauche
 * (ADR 0085) : ce qui menace la cellule en ce moment, dans l'ordre où le joueur les lit.
 */

export type ScreenAlert = "attack" | "crisis" | "anoxia" | "leviathan";

/** Les alertes en cours. Une crise finie n'en est plus une. */
export function screenAlerts(now: {
  readonly warning: number | null;
  readonly crisis: { readonly phase: "warning" | "on" | "done" } | null;
  readonly anoxia: object | null;
  readonly threat: object | null;
}): ScreenAlert[] {
  const alerts: ScreenAlert[] = [];
  if (now.warning !== null) alerts.push("attack");
  if (now.crisis !== null && now.crisis.phase !== "done") alerts.push("crisis");
  if (now.anoxia !== null) alerts.push("anoxia");
  if (now.threat !== null) alerts.push("leviathan");
  return alerts;
}
