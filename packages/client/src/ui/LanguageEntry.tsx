import type { TextKey } from "@o27/data";
import { askNote } from "../game/language";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { useLanguageAsk } from "../game/useLanguageAsk";
import { GoMark } from "./GoMark";
import { Voice } from "./Voice";
import "./SettingsEntries.css";

export function LanguageEntry(props: { readonly lang: Lang; readonly onSwitchLang: () => void }) {
  const { lang, onSwitchLang } = props;
  const t = (key: TextKey): string => translate(lang, key);
  const ask = useLanguageAsk();
  const note = askNote(ask);
  return (
    <>
      <button
        type="button"
        className="menu-entry"
        aria-busy={ask?.status === "waiting"}
        data-testid="menu-lang"
        onClick={onSwitchLang}
      >
        <span className="settings-entry-text">
          {t("menu.language")}
          {note === null ? (
            <small lang={lang === "fr" ? "en" : "fr"}>{t("action.switchLanguage")}</small>
          ) : (
            <small data-testid="menu-lang-note">{t(note)}</small>
          )}
        </span>
        <GoMark to="swap" />
      </button>
      <Voice>{note !== null && t(note)}</Voice>
    </>
  );
}
