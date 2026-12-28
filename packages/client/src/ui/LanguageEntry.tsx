import type { TextKey } from "@o27/data";
import { askNote } from "../game/language";
import { otherThan } from "../game/languageOpening";
import { failedAction } from "../game/lazyPart";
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
  const action = ask?.status === "failed" ? t(`action.${failedAction(ask.tries)}`) : null;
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
            <small lang={otherThan(lang)}>{t("action.switchLanguage")}</small>
          ) : (
            <small
              className={action === null ? undefined : "is-failed"}
              data-testid="menu-lang-note"
            >
              {t(note)}
            </small>
          )}
        </span>
        {action === null ? (
          <GoMark to="swap" />
        ) : (
          <span className="settings-entry-state">{action}</span>
        )}
      </button>
      <Voice>{note !== null && [t(note), action].filter(Boolean).join(" ")}</Voice>
    </>
  );
}
