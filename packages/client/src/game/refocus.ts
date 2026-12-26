const FOCUS_TRIES = 60;
const MODAL = '[aria-modal="true"]';

export function refocus(
  target: string | HTMLElement,
  options?: FocusOptions,
  tries = FOCUS_TRIES,
): void {
  requestAnimationFrame(() => {
    const found = typeof target === "string" ? document.querySelector(target) : target;
    const windows = [...document.querySelectorAll(MODAL)];
    if (!windows.every((modal) => modal.contains(found))) {
      refocus(target, options, tries);
      return;
    }
    if (found instanceof HTMLElement) found.focus(options);
    else if (tries > 1) refocus(target, options, tries - 1);
  });
}
