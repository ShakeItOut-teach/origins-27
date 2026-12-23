import { useEffect, useState } from "react";
import { deviceShelf } from "../game/autoHarvestNotice";
import { runTabNew, tabTold } from "../game/tabsMet";
import { fillText, translate } from "../game/text";
import type { Lang } from "../game/text";
import type { Tab } from "../game/tabs";
import { LineIcon } from "./LineIcon";

export function TabNew({ lang, tab }: { readonly lang: Lang; readonly tab: Tab }) {
  const [shown, setShown] = useState(() => !tabTold(deviceShelf(), tab));
  useEffect(() => {
    if (!shown) return;
    return runTabNew(deviceShelf(), tab, () => {
      setShown(false);
    });
  }, [shown, tab]);
  if (!shown) return null;
  return (
    <p className="tabbar-new" role="status" data-testid="tab-new">
      <LineIcon name={tab} size={20} />
      {fillText(translate(lang, "tabs.new"), { tab: translate(lang, `tab.${tab}`) })}
    </p>
  );
}
