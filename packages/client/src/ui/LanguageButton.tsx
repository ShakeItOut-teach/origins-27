import type { TextKey } from "@o27/data";
import { askNote } from "../game/language";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { useLanguageAsk } from "../game/useLanguageAsk";
import { Voice } from "./Voice";
import "./LanguageButton.css";

export function LanguageButton(props: { readonly lang: Lang; readonly onSwitchLang: () => void }) {
  const { lang, onSwitchLang } = props;
  const t = (key: TextKey): string => translate(lang, key);
  const ask = useLanguageAsk();
  const note = askNote(ask);
  return (
    <>
      <button
        type="button"
        className="lang"
        aria-busy={ask?.status === "waiting"}
        aria-label={t(note ?? "action.switchLanguage")}
        data-testid="lang"
        onClick={onSwitchLang}
      >
        {t("closing.otherLang")}
        {note !== null && (
          <span className="language-note" data-testid="lang-note">
            {t(note)}
          </span>
        )}
      </button>
      <Voice>{note !== null && t(note)}</Voice>
    </>
  );
}
