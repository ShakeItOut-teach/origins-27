export type FocusedButton = Pick<
  HTMLElement,
  "focus" | "blur" | "addEventListener" | "removeEventListener"
>;

export function focusUntilTouched(button: FocusedButton): () => void {
  const release = (): void => {
    button.blur();
  };
  button.addEventListener("pointerdown", release, { once: true });
  button.focus();
  return () => {
    button.removeEventListener("pointerdown", release);
  };
}
