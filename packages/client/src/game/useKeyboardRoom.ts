import { useEffect, useState } from "react";
import { keyboardRoom } from "./keyboardRoom";

export function useKeyboardRoom(): number {
  const [room, setRoom] = useState(0);
  useEffect(() => {
    const view = window.visualViewport;
    if (view === null) return;
    const measure = (): void => {
      setRoom(
        keyboardRoom({
          page: window.innerHeight,
          height: view.height,
          top: view.offsetTop,
          scale: view.scale,
        }),
      );
    };
    view.addEventListener("resize", measure);
    view.addEventListener("scroll", measure);
    return () => {
      view.removeEventListener("resize", measure);
      view.removeEventListener("scroll", measure);
    };
  }, []);
  return room;
}
