import { useBrowserBar } from "../game/browserBar";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import "./CrashScreen.css";

export function BootWait({ lang }: { readonly lang: Lang }) {
  useBrowserBar("--panel");
  return (
    <main className="crash crash-wait" aria-busy="true" data-testid="boot-wait">
      <p className="crash-text" role="status">
        {translate(lang, "late.wait")}
      </p>
    </main>
  );
}
