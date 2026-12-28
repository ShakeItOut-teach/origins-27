export interface Said {
  readonly hello: boolean;
  readonly emoji: boolean;
}

const HELLO: ReadonlySet<string> = new Set([
  ...["bonjour", "bonsoir", "salut", "coucou", "hello", "hey", "hi"],
  ...["yo", "slt", "bjr", "bsr", "cc", "wesh", "hola"],
]);

const EMOJI =
  /(?![©®™])\p{Extended_Pictographic}|\p{Regional_Indicator}|(?<!\S)(?:[:;]-?[)D(P]|<3)(?!\S)/u;

const plain = (word: string): string =>
  word
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/(.)\1{2,}/gu, "$1");

export function saidIn(text: string): Said {
  const words = text.match(/\p{L}[\p{L}\p{M}]*/gu) ?? [];
  return { hello: words.some((word) => HELLO.has(plain(word))), emoji: EMOJI.test(text) };
}
