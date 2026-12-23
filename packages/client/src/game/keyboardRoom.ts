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

export function keepKeyboard(event: Pick<Event, "preventDefault">): void {
  event.preventDefault();
}
