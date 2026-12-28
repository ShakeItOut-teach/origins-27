export interface Said {
  readonly hello: boolean;
  readonly emoji: boolean;
}

const HELLO: ReadonlySet<string> = new Set([
  ...["bonjour", "bonsoir", "salut", "coucou", "hello", "hey", "hi"],
  ...["yo", "slt", "bjr", "bsr", "cc", "wesh", "hola", "helo"],
]);

const EMOJI =
  /(?![©®™])\p{Extended_Pictographic}|\p{Regional_Indicator}|(?<!\S)(?:[:;]-?[)D(Pp]|<3)(?!\S)/u;

const plain = (word: string): string =>
  word
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/(.)\1{2,}/gu, "$1");

const QUOTE = /^(?:(?:« .+? : .+? »|".+?: .+?")(?: |$))+/u;

const greets = (word: string): boolean => {
  const simple = plain(word);
  return HELLO.has(simple) || HELLO.has(simple.replace(/(.)\1/gu, "$1"));
};

export function saidIn(text: string): Said {
  const own = text.replace(QUOTE, "");
  const words = own.match(/\p{L}[\p{L}\p{M}]*/gu) ?? [];
  return { hello: words.some(greets), emoji: EMOJI.test(own) };
}
