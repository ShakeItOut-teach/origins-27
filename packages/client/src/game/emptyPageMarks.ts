import type { Gesture } from "@o27/data";
import {
  EMPTY_PAGE_MARKS_KEY,
  EMPTY_PAGE_MARKS_MAX,
  RELOADED_MARK,
  SHOWN_MARK,
} from "./emptyPageKeys";
import { noteGesture } from "./gestures";
import { readText, writeText } from "./shelf";
import type { Shelf } from "./shelf";

const GESTURE_OF: readonly (readonly [string, Gesture])[] = [
  [RELOADED_MARK, "emptyReload"],
  [SHOWN_MARK, "emptyShown"],
];

export function noteEmptyPages(shelf: Shelf | null): void {
  const marks = (readText(shelf, EMPTY_PAGE_MARKS_KEY) ?? "").slice(-EMPTY_PAGE_MARKS_MAX);
  if (marks === "" || !writeText(shelf, EMPTY_PAGE_MARKS_KEY, "")) return;
  for (const [mark, gesture] of GESTURE_OF) noteGesture(gesture, marks.split(mark).length - 1);
}
