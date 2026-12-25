import type { OrganelleId } from "@o27/data";
import type { ReactNode } from "react";
import { LevelPaths } from "../game/levelWays";
import type { LevelWays } from "../game/levelWays";
import { OrganelleOpener } from "../game/organelleOpener";

export function Ways(props: {
  readonly open: (id: OrganelleId) => void;
  readonly paths: LevelWays;
  readonly children: ReactNode;
}) {
  return (
    <OrganelleOpener.Provider value={props.open}>
      <LevelPaths.Provider value={props.paths}>{props.children}</LevelPaths.Provider>
    </OrganelleOpener.Provider>
  );
}
