import type { useLegend } from "../game/useLegend";

export const heldLegend = (
  open: boolean,
  toggle: () => void = () => undefined,
): ReturnType<typeof useLegend> => ({
  ...{ open, id: "aide", button: { current: null }, panel: { current: null } },
  toggle,
});
