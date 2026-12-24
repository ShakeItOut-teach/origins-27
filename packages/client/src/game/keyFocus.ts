interface FocusFacts {
  readonly currentTarget: { readonly matches: (selector: string) => boolean };
}

export function onKeyFocus(seen: (() => void) | undefined): (event: FocusFacts) => void {
  return ({ currentTarget }) => {
    if (currentTarget.matches(":focus-visible")) seen?.();
  };
}
