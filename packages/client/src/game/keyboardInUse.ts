export function startsAtKeyboard(): boolean {
  const { matchMedia } = globalThis as { matchMedia?: (query: string) => MediaQueryList };
  return typeof matchMedia === "function" && !matchMedia("(pointer: coarse)").matches;
}

export function watchKeyboard(page: EventTarget, tell: (inUse: boolean) => void): () => void {
  const pressed = (): void => {
    tell(true);
  };
  const pointed = (): void => {
    tell(false);
  };
  page.addEventListener("keydown", pressed, true);
  page.addEventListener("pointerdown", pointed, true);
  return () => {
    page.removeEventListener("keydown", pressed, { capture: true });
    page.removeEventListener("pointerdown", pointed, { capture: true });
  };
}
