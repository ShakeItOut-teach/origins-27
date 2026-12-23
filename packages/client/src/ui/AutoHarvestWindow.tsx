import { useState } from "react";
import { closeNotice, noticeDevice } from "../game/autoHarvestNotice";
import type { Lang } from "../game/text";
import { AutoHarvestNotice } from "./AutoHarvestNotice";

export function AutoHarvestWindow(props: { readonly lang: Lang; readonly onClose: () => void }) {
  const [understood, setUnderstood] = useState(false);
  return (
    <AutoHarvestNotice
      lang={props.lang}
      onUnderstood={setUnderstood}
      onClose={() => {
        props.onClose();
        closeNotice(understood, noticeDevice());
      }}
    />
  );
}
