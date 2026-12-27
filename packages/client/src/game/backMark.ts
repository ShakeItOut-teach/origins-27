export const BACK_MARK = "o27-back";

export function leaveHeldPage(history: Pick<History, "state" | "back">): void {
  if (history.state === BACK_MARK) history.back();
}
