export function subscriber<T>(set: Set<T>): (listener: T) => () => void {
  return (listener) => {
    set.add(listener);
    return () => set.delete(listener);
  };
}
