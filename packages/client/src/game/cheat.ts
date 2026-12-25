import { CheatViewReadSchema } from "@o27/data";
import type { CheatJudgment, CheatViewRead } from "@o27/data";
import { fillText, formatCount, translate } from "./text";
import type { Lang } from "./text";

/**
 * Lire (`{}`), écarter un signalement (« Pas de triche ») ou le juger compte par compte
 * (« Triche », R-142d2), puis lire.
 */
export type CheatRequest = Readonly<
  { ecarter: number } | { juger: CheatJudgment } | Record<string, never>
>;

/**
 * La vue à jour ; `refused` quand le serveur refuse le choix de « Triche » (`400`, un
 * signalement qui a changé entre-temps), que l'écran dit (règle F-05) ; `null` sinon.
 */
export type CheatAnswer = CheatViewRead | "refused" | null;

export function readCheat(payload: unknown): CheatViewRead | null {
  const parsed = CheatViewReadSchema.safeParse(payload);
  return parsed.success ? parsed.data : null;
}

/**
 * Demande la vue de la triche. `null` pour un compte qui n'est pas gardien (`403`), une panne ou
 * une réponse tordue : l'écran garde alors ce qu'il montrait.
 */
export async function askCheat(
  call: (path: string, body: unknown) => Promise<Response>,
  request: CheatRequest,
): Promise<CheatAnswer> {
  try {
    const response = await call("triche", request);
    if (response.status === 400 && "juger" in request) return "refused";
    return response.ok ? readCheat(await response.json()) : null;
  } catch {
    return null;
  }
}

/** Ce que dit le serveur d'un bouton de l'onglet : fait, refusé, ou pas de réponse. */
export type CheatOutcome = "done" | "refused" | "failed";

export function cheatOutcome(answer: CheatAnswer): CheatOutcome {
  if (answer === null) return "failed";
  return answer === "refused" ? "refused" : "done";
}

/** La vue qu'apporte une réponse ; `null` quand il n'y en a pas (panne, refus). */
export function cheatViewOf(answer: CheatAnswer): CheatViewRead | null {
  return answer === "refused" ? null : answer;
}

/** Le point rouge de l'onglet : combien de signalements restent à regarder. */
export function cheatCount(view: CheatViewRead): number {
  return view.signalements.length;
}

/** Le point rouge de l'entrée « Triche » : combien, et ce que dit le nom du bouton. */
export interface CheatWaiting {
  readonly count: number;
  readonly name: string;
}

/** Rien tant que la vue n'est pas là, ni quand il ne reste rien à regarder. */
export function cheatWaiting(view: CheatViewRead | null, lang: Lang): CheatWaiting | undefined {
  const count = view === null ? 0 : cheatCount(view);
  if (count === 0) return undefined;
  const name = fillText(translate(lang, "cheat.entry"), { n: formatCount(count, lang) });
  return { count, name };
}
