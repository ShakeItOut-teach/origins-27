import { useEffect } from "react";

type Listener = () => void;

let asked = false;
const requests = new Set<Listener>();

export function requestChests(): void {
  asked = true;
  for (const listener of [...requests]) listener();
}

export function takeChestsRequest(): boolean {
  const taken = asked;
  asked = false;
  return taken;
}

export function useChestsRequest(shown: () => void): void {
  useEffect(() => {
    const take = (): void => {
      if (takeChestsRequest()) shown();
    };
    take();
    requests.add(take);
    return () => {
      requests.delete(take);
    };
  }, [shown]);
}
