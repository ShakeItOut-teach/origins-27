import type { TextKey } from "@o27/data";
import { useSyncExternalStore } from "react";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import type { Installer } from "../game/visit";
import { PassageEntry } from "./PassageEntry";
import "./InstallEntry.css";

export function InstallEntry(props: {
  readonly installer: Installer;
  readonly lang: Lang;
  readonly onHow: () => void;
}) {
  const { installer, lang, onHow } = props;
  const install = useSyncExternalStore(installer.subscribe, installer.mode, installer.mode);
  const t = (key: TextKey): string => translate(lang, key);
  if (installer.passage !== null)
    return <PassageEntry {...{ lang, door: installer.passage, onHow }} />;
  if (install === "done") {
    return (
      <p className="account-note" data-testid="install-done">
        {t("install.done")}
      </p>
    );
  }
  return (
    <div className="install-entry" data-testid="menu-install">
      <strong>{t("menu.install")}</strong>
      <span>{t("install.text")}</span>
      {install === "button" && (
        <button
          type="button"
          className="button button-small"
          data-testid="install-button"
          onClick={installer.install}
        >
          {t("install.button")}
        </button>
      )}
      {install === "ios" && <span data-testid="install-ios">{t("install.ios")}</span>}
      {install === "menu" && <span data-testid="install-menu">{t("install.menu")}</span>}
    </div>
  );
}
