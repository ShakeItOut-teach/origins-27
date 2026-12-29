import { CHEAT, FRIENDS, ORDER_RECEIPTS, PLAYER_NAME, VISITORS } from "@o27/data";
import { enLegal, frLegal } from "@o27/data/legal";
import { NAME_REPORTS } from "@o27/data/name-reports";
import { RHYTHM } from "@o27/data/rhythm";
import type { LegalTextKey } from "@o27/data/legal";
import { DISCORD_URL } from "../game/config";
import { fillText, translate } from "../game/text";
import type { Lang } from "../game/text";
import { GoMark } from "./GoMark";
import { SoundCredit } from "./SoundPanel";
import "./LegalPanel.css";

const HOLES = {
  days: CHEAT.markDays,
  newsDays: FRIENDS.newsKeepDays,
  askDays: FRIENDS.askDays,
  visitorDays: VISITORS.keepDays,
  nameDays: PLAYER_NAME.formerDays,
  nameVisitorDays: PLAYER_NAME.visitorDays,
  reportDays: NAME_REPORTS.keepDays,
  rhythmDays: RHYTHM.keepDays,
  actionDays: ORDER_RECEIPTS.keepDays,
};
const PARTS = ["game", "fair", "age", "data", "names", "mark", "where", "rights"] as const;

/** Les règles du jeu et ce que nous gardons des joueurs, en mots simples. */
export function LegalPanel({ lang }: { readonly lang: Lang }) {
  const texts: Readonly<Record<LegalTextKey, string>> = lang === "fr" ? frLegal : enLegal;
  return (
    <div className="legal-panel" data-testid="legal">
      {PARTS.map((part) => (
        <section key={part}>
          <h3 className="sheet-title">{texts[`legal.${part}.title`]}</h3>
          <p>{fillText(texts[`legal.${part}.text`], HOLES)}</p>
        </section>
      ))}
      <section>
        <h3 className="sheet-title">{translate(lang, "sound.music")}</h3>
        <SoundCredit lang={lang} />
      </section>
      <a className="link-button" href={DISCORD_URL} target="_blank" rel="noopener noreferrer">
        {texts["legal.discord"]}
        <GoMark />
      </a>
    </div>
  );
}
