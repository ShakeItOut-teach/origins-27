export interface EmphasisPart {
  readonly text: string;
  readonly strong: boolean;
}

export function emphasisParts(text: string): EmphasisPart[] {
  const parts: EmphasisPart[] = [];
  let rest = text;
  for (let match = /\*([^*]+)\*/u.exec(rest); match !== null; match = /\*([^*]+)\*/u.exec(rest)) {
    if (match.index > 0) parts.push({ text: rest.slice(0, match.index), strong: false });
    parts.push({ text: match[1] ?? "", strong: true });
    rest = rest.slice(match.index + match[0].length);
  }
  if (rest !== "") parts.push({ text: rest, strong: false });
  return parts;
}
