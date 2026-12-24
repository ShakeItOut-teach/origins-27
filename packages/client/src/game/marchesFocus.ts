const STAYING = ["cut-marches", "cut-you", "cut-table-back", "cut-legend-open"];

export function marchesFocus(page: Pick<Document, "querySelector">): HTMLElement | null {
  for (const id of STAYING) {
    const button = page.querySelector<HTMLElement>(`[data-testid="${id}"]`);
    if (button !== null) return button;
  }
  return null;
}
