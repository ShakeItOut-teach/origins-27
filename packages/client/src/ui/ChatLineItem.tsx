/**
 * Un message de la discussion du banc et ce qu'on peut en faire : répondre en le citant,
 * signaler ou masquer son auteur (QV-14), retirer le sien peu après l'avoir écrit (QV-15). Et la
 * liste des joueurs masqués, qui se défait d'un geste.
 */
import { CHAT_COMFORT } from "@o27/data";
import type { TextKey } from "@o27/data";
import type { ChatLine, ChatRequest, HiddenLine } from "../game/chat";
import { takeBackLeft } from "../game/chat";
import { formatAway, translate } from "../game/text";
import type { Lang } from "../game/text";
import "./ChatLine.css";

interface LineProps {
  readonly line: ChatLine;
  readonly lang: Lang;
  readonly now: number;
  /** La liste des masqués est pleine : « Masquer » s'éteint et dit pourquoi (F-03). */
  readonly full: boolean;
  readonly onAsk: (request: ChatRequest) => void;
  readonly onQuote: (line: ChatLine) => void;
}

export function ChatLineItem({ line, lang, now, full, onAsk, onQuote }: LineProps) {
  const t = (key: TextKey): string => translate(lang, key);
  const left = takeBackLeft(line, now);
  return (
    <li className={`chat-line${line.mine ? " is-mine" : ""}`} data-testid="chat-line">
      <div className="chat-head">
        <strong>{line.mine ? t("chat.you") : line.name}</strong>
        <span>{t("reports.ago").replace("{t}", formatAway(now - line.at, lang))}</span>
      </div>
      <p className="chat-text">{line.text}</p>
      {/* Les secondes de « Retirer » changent sans cesse : la liste les annoncerait chaque seconde (F-11). */}
      <div className="chat-actions" aria-live="off" data-testid="chat-actions">
        {!line.mine && (
          <button
            type="button"
            className="link-button"
            data-testid="chat-reply"
            onClick={() => {
              onQuote(line);
            }}
          >
            {t("chat.reply")}
          </button>
        )}
        {left !== null && (
          <button
            type="button"
            className="link-button"
            data-testid="chat-take-back"
            onClick={() => {
              onAsk({ retirer: line.id });
            }}
          >
            {t("chat.takeBack").replace("{s}", String(left))}
          </button>
        )}
        {!line.mine && (
          <button
            type="button"
            className="link-button"
            data-testid="chat-hide"
            disabled={full}
            onClick={() => {
              onAsk({ masquer: line.id });
            }}
          >
            {t("chat.hide")}
          </button>
        )}
        {!line.mine && full && (
          <small className="chat-count" data-testid="chat-hide-why">
            {t("chat.hideFullShort").replace("{n}", String(CHAT_COMFORT.hideMax))}
          </small>
        )}
        {!line.mine &&
          (line.reported ? (
            <small className="chat-count">{t("chat.reported")}</small>
          ) : (
            <button
              type="button"
              className="link-button"
              data-testid="chat-report"
              onClick={() => {
                onAsk({ signaler: line.id });
              }}
            >
              {t("chat.report")}
            </button>
          ))}
      </div>
    </li>
  );
}

interface HiddenProps {
  readonly hidden: readonly HiddenLine[];
  readonly lang: Lang;
  readonly onAsk: (request: ChatRequest) => void;
}

/** Les joueurs masqués, chacun avec « Ne plus masquer » ; la limite dit comment en masquer un autre. */
export function HiddenList({ hidden, lang, onAsk }: HiddenProps) {
  const t = (key: TextKey): string => translate(lang, key);
  if (hidden.length === 0) return null;
  return (
    <details className="chat-hidden" data-testid="chat-hidden">
      <summary>
        {t("chat.hidden")} · {hidden.length}
      </summary>
      <ul>
        {hidden.map((player) => (
          <li key={player.slot}>
            <span>{player.name}</span>
            <button
              type="button"
              className="link-button"
              data-testid="chat-unhide"
              onClick={() => {
                onAsk({ demasquer: player.slot });
              }}
            >
              {t("chat.unhide")}
            </button>
          </li>
        ))}
      </ul>
      {hidden.length >= CHAT_COMFORT.hideMax && (
        <p className="sheet-building is-warning" data-testid="chat-hide-full">
          {t("chat.hideFull").replace("{n}", String(CHAT_COMFORT.hideMax))}
        </p>
      )}
    </details>
  );
}
