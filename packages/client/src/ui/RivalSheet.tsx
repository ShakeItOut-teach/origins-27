import {
  MICRO,
  attacksToday,
  humanTarget,
  versusBlock,
  isAlly,
  isNewcomer,
  protectedUntil,
  partySize,
  raidOffer,
  receptorLevel,
  rivalStats,
  seasonDay,
  spiedLevel,
  spiesAt,
  spyCapacity,
  spyReveal,
  sortieAt,
} from "@o27/core";
import type { HumanIntel, PlayerState, Rival } from "@o27/core";
import { BALANCE, RESOURCE_IDS, STRONG_AGAINST, TROOP_IDS } from "@o27/data";
import type { Order, TextKey } from "@o27/data";
import { useContext, useId, useState } from "react";
import { raidBlocked } from "../game/blocked";
import { placeLine } from "../game/coords";
import { guardText } from "../game/cutText";
import { SheetLead } from "../game/sheetLead";
import { rivalFight } from "../game/targetForecast";
import { weakenedKey } from "../game/rivalGuard";
import { fillText, formatAmount, formatDuration, translate } from "../game/text";
import type { Lang } from "../game/text";
import { bannerTag } from "../game/banner";
import { Dialog } from "./Dialog";
import { GlyphClose } from "./GlyphClose";
import { EnergyIcon, ResourceIcon, TroopIcon } from "./icons";
import { MarchNow } from "./MarchNow";
import { RelationMark } from "./RelationMark";
import { PartyRows, useParty } from "./PartyPicker";
import { TargetForecast } from "./TargetForecast";
import { HumanReport } from "./RivalReport";
import { relationOf, versusText } from "../game/rivalView";

interface Props {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly onOrder: (order: Order) => boolean;
}

interface SheetProps extends Props {
  readonly rival: Rival;
  readonly onClose: () => void;
}

export function RivalSheet({ state, rival, lang, onClose, onOrder }: SheetProps) {
  const t = (key: TextKey): string => translate(lang, key);
  const lead = useContext(SheetLead);
  const titleId = useId();
  const offer = raidOffer(state, rival, state.now);
  const level = spiedLevel(state, rival.id);
  const reveal = spyReveal(level);
  const myLevel = receptorLevel(state);
  const spies = spiesAt(state, state.now).spies;
  const full = rivalStats(rival, seasonDay(state, state.now));
  const [tried, setTried] = useState(false);
  const closedFor = (state.placeReadyAt[rival.id] ?? 0) - state.now;
  const mine = sortieAt(state, "raid", rival.id);
  const weakness = TROOP_IDS.find((id) => STRONG_AGAINST[id] === rival.kind) ?? "hunter";
  const pick = useParty(state, "rival");
  const { party } = pick;
  const revealAt = BALANCE.rivals.spy.reveal;
  const fight = rivalFight(state, rival);

  const spy = (): void => {
    setTried(true);
    onOrder({ type: "spyRival", rival: rival.id });
  };
  const ally = isAlly(state, rival);
  const peaceful = ally;
  const target = rival.human ? humanTarget(state, rival) : null;
  const intel: HumanIntel | undefined = rival.human ? state.intel[rival.id] : undefined;
  const humanBlock =
    target === null ? null : versusText(t, lang, state, target.shield, versusBlock(state, target));
  const blocked = raidBlocked(
    state,
    { rival: rival.id, ally, humanBlock, closedFor, energy: offer.energy },
    lang,
  );

  return (
    <Dialog
      veilClassName={lead === null ? "veil veil-bottom" : "veil veil-bottom sheet-side"}
      className="sheet sheet-tall"
      testId="rival-sheet"
      close={{ label: t("action.close"), onClose }}
      titleId={titleId}
    >
      <div className="sheet-head sheet-head-plain">
        <div>
          <h2 id={titleId}>
            {state.alliance !== null && rival.banner !== null && (
              <small className="banner-tag">{bannerTag(lang, rival.banner)} </small>
            )}
            <RelationMark relation={relationOf(state, rival.id)} lang={lang} />
            {rival.name}
          </h2>
        </div>
        <GlyphClose label={t("action.close")} onClose={onClose} />
      </div>
      {lead}

      <div className="costs">
        {!rival.human && (
          <span className="cost">
            {t("label.guard")} {guardText(fight.guard, lang)}
          </span>
        )}
        <span className="cost cost-time">{formatDuration(offer.durationMs, lang)}</span>
        <span className={`cost${state.energy < offer.energy ? " is-missing" : ""}`}>
          <EnergyIcon />
          {offer.energy}
        </span>
      </div>

      {state.tier >= BALANCE.ocean.tier && (
        <p className="sheet-role" data-testid="rival-zone">
          {placeLine(lang, rival, rival.zone)}
        </p>
      )}

      {ally && (
        <p className="sheet-level" data-testid="rival-ally">
          <span className="badge">{t("label.ally")}</span>
        </p>
      )}
      {rival.human && (
        <>
          <p className="sheet-level" data-testid="rival-human">
            <span className="human-tag">{t("label.human")}</span>
          </p>
          {!ally && (
            <p className="sheet-role" data-testid="rival-versus">
              {t("versus.rules")}{" "}
              {target !== null &&
                fillText(t("versus.today"), {
                  n: String(attacksToday(state, target.slot)),
                  max: String(BALANCE.rivals.versus.perTargetPerDay),
                })}
            </p>
          )}
        </>
      )}
      {offer.weakened && !peaceful && (
        <p className="sheet-building is-warning" data-testid="rival-weakened">
          {t(weakenedKey(state))}
        </p>
      )}

      {!peaceful && level > 0 && rival.human && intel !== undefined && (
        <HumanReport state={state} lang={lang} intel={intel} />
      )}
      {!peaceful && level > 0 && !rival.human && (
        <div className="spy-report" data-testid="rival-report" data-level={level}>
          <p className="sheet-kicker">{fillText(t("spy.level"), { n: String(level) })}</p>
          {reveal.total && (
            <p className="sheet-role" data-testid="rival-total">
              {fillText(t("spy.total"), {
                n: formatAmount((full.sugar + full.bricks + full.proteins) * MICRO, lang),
              })}
            </p>
          )}
          {reveal.available && (
            <p className="costs" data-testid="rival-loot">
              <span className="cost">{t("label.loot")}</span>
              {RESOURCE_IDS.map((id) => (
                <span key={id} className="cost cost-gain">
                  <ResourceIcon id={id} />
                  {formatAmount(offer[id] * MICRO, lang)}
                </span>
              ))}
            </p>
          )}
          {reveal.troopsMargin !== null && (
            <>
              <p className="sheet-role" data-testid="rival-troops">
                {reveal.troopsMargin === 0
                  ? fillText(t("spy.troopsExact"), { n: String(full.attack) })
                  : fillText(t("spy.troops"), {
                      a: String(Math.floor((full.attack * (100 - reveal.troopsMargin)) / 100)),
                      b: String(Math.ceil((full.attack * (100 + reveal.troopsMargin)) / 100)),
                    })}
              </p>
              <p className="sheet-role weakness">
                {t("label.weaknessIs")} <TroopIcon id={weakness} />
                <strong>{t(`troop.${weakness}.name`)}</strong>
              </p>
            </>
          )}
          {level < revealAt.everything && <p className="account-note">{t("spy.better")}</p>}
        </div>
      )}
      {!peaceful && tried && level === 0 && myLevel > 0 && (
        <p className="sheet-building is-warning" data-testid="rival-spy-failed">
          {t("spy.failed")}
        </p>
      )}
      {!peaceful &&
        (myLevel === 0 ? (
          <p className="sheet-role" data-testid="rival-spy-locked">
            {t("spy.needReceptors")}
          </p>
        ) : (
          level < myLevel && (
            <button
              type="button"
              className="button button-quiet"
              disabled={spies <= 0}
              data-testid="rival-spy"
              onClick={spy}
            >
              {fillText(t("action.spyProbe"), {
                n: String(spies),
                max: String(spyCapacity(state)),
              })}
            </button>
          )
        ))}

      {mine !== null ? (
        <MarchNow {...{ state, lang, onOrder }} sortie={mine} name="rival" />
      ) : (
        <>
          {blocked === null && (
            <>
              <PartyRows {...pick} state={state} lang={lang} />
              <TargetForecast
                state={state}
                lang={lang}
                fight={fight}
                pick={pick}
                testId="rival-chance"
                onSpy={myLevel > 0 && spies > 0 && level < myLevel ? spy : undefined}
              />
            </>
          )}
          {blocked !== null && (
            <p className="sheet-building" data-testid="rival-status">
              {blocked}
            </p>
          )}
          {blocked === null &&
            (isNewcomer(state) || protectedUntil(state, state.now) > state.now) && (
              <p className="sheet-building is-warning" data-testid="shield-drop">
                {t("label.shieldDrop")}
              </p>
            )}
          <button
            type="button"
            className="button"
            disabled={blocked !== null || partySize(party) === 0}
            data-testid="rival-raid"
            onClick={() => {
              if (pick.sent(onOrder({ type: "sendRaid", rival: rival.id, party }))) onClose();
            }}
          >
            {t("action.raid")}
          </button>
        </>
      )}
    </Dialog>
  );
}
