import { useSyncExternalStore } from "react";
import type { ComponentProps } from "react";
import { createPart } from "../game/lazyPart";
import type { CentrosomePanel } from "./CentrosomePanel";
import { OnDemand } from "./OnDemand";

const centrosome = createPart(() =>
  import("./CentrosomePanel").then((module) => module.CentrosomePanel),
);

export function TroopPanel(props: ComponentProps<typeof CentrosomePanel>) {
  const { status } = useSyncExternalStore(centrosome.subscribe, centrosome.read, centrosome.read);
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
