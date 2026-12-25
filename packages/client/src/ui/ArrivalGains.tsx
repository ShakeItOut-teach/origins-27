import type { PlayerState } from "@o27/core";
import { useArrived } from "../game/pageFrame";
import type { Lang } from "../game/text";
import { FurtherNote } from "./FurtherNote";
import { GainList } from "./GainList";

export function ArrivalGains(props: { readonly state: PlayerState; readonly lang: Lang }) {
  const id = useArrived();
  if (id === null) return null;
  return (
    <>
      <GainList {...props} id={id} />
      <FurtherNote {...props} id={id} />
    </>
  );
}
