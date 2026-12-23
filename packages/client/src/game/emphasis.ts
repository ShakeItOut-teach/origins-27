const EMPHASIS = /\*([^*]+)\*/u;

export interface EmphasisPart {
  readonly text: string;
  readonly strong: boolean;
}

export function emphasisParts(text: string): EmphasisPart[] {
  return text
    .split(EMPHASIS)
    .map((part, index) => ({ text: part, strong: index % 2 === 1 }))
    .filter((part) => part.text !== "");
}
