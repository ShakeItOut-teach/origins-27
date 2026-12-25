import type { OrganelleId } from "@o27/data";
import { useSyncExternalStore } from "react";
import type { ComponentProps } from "react";
import { createPart } from "../game/lazyPart";
import type { CentrosomePanel } from "./CentrosomePanel";
import { OnDemand } from "./OnDemand";
import { SheetHelp } from "./SlideParts";

const centrosome = createPart(() =>
  import("./CentrosomePanel").then((module) => module.CentrosomePanel),
);

const spliceosome = createPart(() => import("./SplicePanel").then((module) => module.SplicePanel));

const partOf = (id: OrganelleId) => (id === "spliceosome" ? spliceosome : centrosome);

function useStatus(id: OrganelleId) {
  const { subscribe, read } = partOf(id);
  return useSyncExternalStore(subscribe, read, read).status;
}

interface Which {
  readonly id: OrganelleId;
}

export function TroopHelp({ id, ...props }: ComponentProps<typeof SheetHelp> & Which) {
  return useStatus(id) === "ready" ? <SheetHelp {...props} /> : null;
}

export function TroopPanel({ id, ...props }: ComponentProps<typeof CentrosomePanel> & Which) {
  const status = useStatus(id);
  const part = <OnDemand key={id} part={partOf(id)} props={props} />;
  if (status === "ready") return part;
  return (
    <div className="troops-wait">
      {part}
      {props.notes}
      {props.children}
    </div>
  );
}
