const KEYBOARD_MIN = 120;

export interface VisibleArea {
  readonly page: number;
  readonly height: number;
  readonly top: number;
  readonly scale: number;
}

export function keyboardRoom({ page, height, top, scale }: VisibleArea): number {
  if (scale > 1.01 || page - height < KEYBOARD_MIN) return 0;
  return Math.max(0, Math.round(page - height - top));
}

interface Press {
  readonly currentTarget: {
    readonly ownerDocument: { readonly activeElement: Pick<Element, "tagName"> | null };
  };
  readonly preventDefault: () => void;
}

export function keepKeyboard(event: Press): void {
  if (event.currentTarget.ownerDocument.activeElement?.tagName === "INPUT") event.preventDefault();
}
