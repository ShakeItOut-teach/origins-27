import "./SignatureRing.css";
import "./SlotMarks.css";

export function SlotLevel(props: {
  readonly level: number;
  readonly prefix: "cell-core" | "slide";
  readonly testId: string;
}) {
  const { level } = props;
  if (level === 0) return null;
  return (
    <span
      key={level}
      className={`slot-mark slot-mark-level ${props.prefix}-level`}
      aria-hidden="true"
      data-testid={props.testId}
    >
      {level}
    </span>
  );
}
