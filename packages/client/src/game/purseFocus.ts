const STAYING = ['[data-testid="hero-purse"]', ".counter-button"];

export function purseFocus(page: Pick<Document, "querySelector">): HTMLElement | null {
  for (const selector of STAYING) {
    const button = page.querySelector<HTMLElement>(selector);
    if (button !== null) return button;
  }
  return null;
}
