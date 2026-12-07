import type { DeviceKind } from "@o27/data";
import { soundSettings } from "../game/soundSettings";
import type { GameStore } from "../game/store";
import { useSound } from "../sound/useSound";

/** Le son du jeu (ADR 0071) : rien à voir, il écoute la partie et la fait entendre. */
export function SoundDirector({
  store,
  device,
}: {
  readonly store: GameStore;
  readonly device: DeviceKind;
}) {
  useSound({ store, settings: soundSettings(), device });
  return null;
}
