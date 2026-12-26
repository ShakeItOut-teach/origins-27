import type { ComponentProps } from "react";
import { createPart } from "../game/lazyPart";
import type { InvitedBy as InvitedByNow } from "./InvitedBy";
import { OnDemand } from "./OnDemand";

const invitedBy = createPart(() => import("./InvitedBy").then((module) => module.InvitedBy));

export function InvitedBy(props: ComponentProps<typeof InvitedByNow>) {
  return <OnDemand part={invitedBy} props={props} still={() => null} />;
}
