import { LineIcon } from "./LineIcon";

export function HelpFold(props: {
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
      <LineIcon name="unfold" size={20} />
    </button>
  );
}
