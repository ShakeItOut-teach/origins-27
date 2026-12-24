import type { TextKey } from "@o27/data";

export function FoldButton(props: {
  readonly t: (key: TextKey) => string;
  readonly name: string;
  readonly open: boolean;
  readonly answer: string;
  readonly testId: string;
  readonly onToggle: () => void;
}) {
  return (
    <button
      type="button"
      className="help-question"
      aria-expanded={props.open}
      aria-controls={props.open ? props.answer : undefined}
      data-testid={props.testId}
      onClick={props.onToggle}
    >
      <span>{props.name}</span>
      <span className="help-chevron" aria-hidden="true">
        {props.t(props.open ? "help.signOpen" : "help.signClosed")}
      </span>
    </button>
  );
}
