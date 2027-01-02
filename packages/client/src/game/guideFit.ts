const TIGHT = "is-tight";
const LINES = 2;

export const fitLine =
  () =>
  (line: HTMLElement | null): void => {
    if (line === null) return;
    line.classList.remove(TIGHT);
    const room = (LINES + 0.5) * parseFloat(getComputedStyle(line).lineHeight);
    line.classList.toggle(TIGHT, line.offsetHeight > room);
  };
