/** Les alliances sur l'écran du gardien : discussion, votes, guerres. Que des totaux. */
import { isRecord, num } from "./read";

export interface AllianceStats {
  readonly messages: number;
  readonly reported: number;
  readonly hidden: number;
  readonly voters: number;
  readonly leaders: number;
  readonly wars: number;
}

export function readAlliances(value: unknown): AllianceStats | null {
  if (!isRecord(value)) return null;
  return {
    messages: num(value.messages7j),
    reported: num(value.signales),
    hidden: num(value.masques),
    voters: num(value.votants),
    leaders: num(value.chefs),
    wars: num(value.guerres),
  };
}
