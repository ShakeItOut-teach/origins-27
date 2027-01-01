import { guideParts } from "../game/guideText";

export const GuideLine = ({ text }: { readonly text: string }) =>
  guideParts(text).map((part) =>
    part.strong ? <strong key={part.text}>{part.text}</strong> : part.text,
  );
