import { refocus } from "../game/refocus";
import { SYMBIOSOME } from "../game/tutorialMarks";

export function LensBack(props: { readonly label: string; readonly onBack: () => void }) {
  return (
    <button
      type="button"
      className="lens-back"
      aria-label={props.label}
      data-testid="lens-back"
      onClick={() => {
        props.onBack();
        refocus(SYMBIOSOME, { preventScroll: true });
      }}
    />
  );
}
