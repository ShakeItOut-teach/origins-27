import type { TextKey } from "@o27/data";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import "./SettingsEntries.css";

interface Props {
  readonly lang: Lang;
  /** Passe le jeu dans l'autre langue. */
  readonly onSwitchLang: () => void;
  /** Ouvre « Les mots du jeu » : les vrais mots de la biologie, ou les mots simples. Absent : pas d'entrée. */
  readonly onWords: (() => void) | undefined;
}

/**
 * Dans la fiche « Ma partie » : la langue et les mots du jeu. Ils étaient en haut à droite de
 * l'écran de jeu ; le propriétaire les veut ici, avec les réglages du compte, à chercher exprès
 * (retour du 13/12/2026).
 */
export function SettingsEntries({ lang, onSwitchLang, onWords }: Props) {
  const t = (key: TextKey): string => translate(lang, key);
  return (
    <>
      <button type="button" className="menu-entry" data-testid="menu-lang" onClick={onSwitchLang}>
        <span className="settings-entries-text">
          {t("menu.language")}
          {/* Écrit dans l'autre langue : un lecteur d'écran le lit avec le bon accent. */}
          <small lang={lang === "fr" ? "en" : "fr"}>{t("action.switchLanguage")}</small>
        </span>
        <span aria-hidden="true">⇄</span>
      </button>
      {onWords !== undefined && (
        <button type="button" className="menu-entry" data-testid="menu-words" onClick={onWords}>
          {t("menu.words")}
          <span aria-hidden="true">→</span>
        </button>
      )}
    </>
  );
}
