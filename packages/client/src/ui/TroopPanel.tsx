import { useSyncExternalStore } from "react";
import type { ComponentProps } from "react";
import { createPart } from "../game/lazyPart";
import type { CentrosomePanel } from "./CentrosomePanel";
import { OnDemand } from "./OnDemand";
import { SheetHelp } from "./SlideParts";

const centrosome = createPart(() =>
  import("./CentrosomePanel").then((module) => module.CentrosomePanel),
);

const usePart = () => useSyncExternalStore(centrosome.subscribe, centrosome.read, centrosome.read);

export function TroopHelp(props: ComponentProps<typeof SheetHelp>) {
  return usePart().status === "ready" ? <SheetHelp {...props} /> : null;
}

export function TroopPanel(props: ComponentProps<typeof CentrosomePanel>) {
  const { status } = usePart();
  const part = <OnDemand part={centrosome} props={props} />;
  if (status === "ready") return part;
  return (
    <div className="troops-wait">
      {part}
      {props.offer}
      {props.children}
    </div>
  );
}
