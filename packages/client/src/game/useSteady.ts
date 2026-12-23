import { useRef } from "react";

interface Kept<T> {
  readonly value: T;
  readonly marks: readonly unknown[];
}

export function sameMarks(one: readonly unknown[], other: readonly unknown[]): boolean {
  return one.length === other.length && one.every((mark, index) => Object.is(mark, other[index]));
}

export function useSteady<T>(value: T, marks: readonly unknown[]): T {
  const kept = useRef<Kept<T>>({ value, marks });
  if (!sameMarks(kept.current.marks, marks)) kept.current = { value, marks };
  return kept.current.value;
}
