const FOCUS_TRIES = 60;
const MODAL = '[aria-modal="true"]';

export function refocus(
  target: string | HTMLElement,
  options?: FocusOptions,
  tries = FOCUS_TRIES,
): void {
  requestAnimationFrame(() => {
    if (document.querySelector(MODAL) !== null) {
      refocus(target, options, tries);
      return;
    }
    const found = typeof target === "string" ? document.querySelector(target) : target;
    if (found instanceof HTMLElement) found.focus(options);
    else if (tries > 1) refocus(target, options, tries - 1);
  });
}
