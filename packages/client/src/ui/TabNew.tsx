import { useEffect, useState } from "react";
import { deviceShelf } from "../game/shelf";
import { runTabNew, tabTold } from "../game/tabsMet";
import { fillText, translate } from "../game/text";
import type { Lang } from "../game/text";
import type { Tab } from "../game/tabs";
import { LineIcon } from "./LineIcon";
import { TAB_ICONS } from "../game/pageIcons";

export function TabNew({ lang, tab }: { readonly lang: Lang; readonly tab: Tab }) {
  const [shown, setShown] = useState(() => !tabTold(deviceShelf(), tab));
  const [said, setSaid] = useState(false);
  useEffect(() => {
    if (!shown) return;
    return runTabNew(
      deviceShelf(),
      tab,
      () => {
        setSaid(true);
      },
      () => {
        setShown(false);
      },
    );
  }, [shown, tab]);
  if (!shown) return null;
  const text = fillText(translate(lang, "tabs.new"), { tab: translate(lang, `tab.${tab}`) });
  return (
    <>
      <p className="tabbar-new" aria-hidden="true" data-testid="tab-new">
        <LineIcon name={TAB_ICONS[tab]} size={20} />
        {text}
      </p>
      <span className="voice-only" role="status">
        {said && text}
      </span>
    </>
  );
}
