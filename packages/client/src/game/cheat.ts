/**
 * L'onglet « Triche » vu du client, pour un gardien (tâche R-142c2 ; spécification R-142, partie
 * 6) : les signalements que le chemin `triche` envoie, relus par le schéma de `data`, et ce que
 * l'écran en dit. Rien n'est cru sur parole : une réponse qui n'a pas la forme du schéma n'est
 * pas montrée. Un champ inconnu, qu'un serveur plus récent ajoute, est écarté sans cacher l'onglet.
 */
import { CheatViewReadSchema, zoneNameKey } from "@o27/data";
import type { CheatAccountRead, CheatJudgment, CheatViewRead, TextKey } from "@o27/data";
import { formatCount, translate } from "./text";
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

/** Un texte à trou `{n}`, rempli d'un nombre écrit dans la langue du joueur. */
export function cheatText(key: TextKey, value: number, lang: Lang): string {
  return translate(lang, key).replace("{n}", formatCount(value, lang));
}

/** Le jour et l'heure d'un signalement, dans la langue du joueur. */
export function cheatDate(at: number, lang: Lang): string {
  return new Date(at).toLocaleString(lang === "fr" ? "fr-FR" : "en-GB", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/** Le nom d'un compte, ou « Sans nom » s'il n'en a pas. */
export function cheatName(account: CheatAccountRead, lang: Lang): string {
  return account.nom ?? translate(lang, "cheat.noName");
}

/**
 * Ce que le gardien sait d'un compte, sur une ligne : palier, zone, place, monde, puis visiteur
 * ou lié à un e-mail (oui ou non, jamais l'e-mail). Un fait que le serveur n'a pas est sauté.
 */
export function cheatFacts(account: CheatAccountRead, lang: Lang): string {
  const facts: (string | null)[] = [
    account.palier === null ? null : cheatText("cheat.tier", account.palier, lang),
    account.zone === null ? null : translate(lang, zoneNameKey(account.zone)),
    account.place === null ? null : cheatText("cheat.place", account.place, lang),
    account.monde === null ? null : cheatText("cheat.world", account.monde, lang),
    translate(lang, account.visiteur ? "cheat.visitor" : "cheat.email"),
  ];
  return facts.filter((fact) => fact !== null).join(" · ");
}

/** Dans un pillage : qui profite, qui est pillé, et combien de fois ; rien hors pillage. */
export function cheatRole(account: CheatAccountRead, lang: Lang): string | null {
  if (account.role === null) return null;
  const key = account.role === "profite" ? "cheat.profits" : "cheat.raided";
  return cheatText(key, account.pillages, lang);
}

/** Le point rouge de l'entrée « Triche » : combien, et ce que dit le nom du bouton. */
export interface CheatWaiting {
  readonly count: number;
  readonly name: string;
}

/** Rien tant que la vue n'est pas là, ni quand il ne reste rien à regarder. */
export function cheatWaiting(view: CheatViewRead | null, lang: Lang): CheatWaiting | undefined {
  const count = view === null ? 0 : cheatCount(view);
  return count > 0 ? { count, name: cheatText("cheat.entry", count, lang) } : undefined;
}
