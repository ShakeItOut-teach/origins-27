import { zoneNameKey } from "@o27/data";
import type { CheatAccountRead } from "@o27/data";
import { guardScreenText } from "./guardText";
import type { GuardKey } from "./guardText";
import { formatCount, localeOf } from "./text";
import type { Lang } from "./text";

export function cheatText(key: GuardKey, value: number, lang: Lang): string {
  return guardScreenText(lang, key).replace("{n}", formatCount(value, lang));
}

export function cheatDate(at: number, lang: Lang): string {
  return new Date(at).toLocaleString(localeOf(lang), {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function cheatName(account: CheatAccountRead, lang: Lang): string {
  return account.nom ?? guardScreenText(lang, "cheat.noName");
}

export function cheatFacts(account: CheatAccountRead, lang: Lang, tellFriend = false): string {
  const facts: (string | null)[] = [
    account.palier === null ? null : cheatText("cheat.tier", account.palier, lang),
    account.zone === null ? null : guardScreenText(lang, zoneNameKey(account.zone)),
    account.place === null ? null : cheatText("cheat.place", account.place, lang),
    account.monde === null ? null : cheatText("cheat.world", account.monde, lang),
    guardScreenText(lang, account.visiteur ? "cheat.visitor" : "cheat.email"),
    tellFriend && account.ami === true ? guardScreenText(lang, "cheat.friend") : null,
  ];
  return facts.filter((fact) => fact !== null).join(" · ");
}

export function cheatRole(account: CheatAccountRead, lang: Lang): string | null {
  if (account.role === null) return null;
  const key = account.role === "profite" ? "cheat.profits" : "cheat.raided";
  return cheatText(key, account.pillages, lang);
}
