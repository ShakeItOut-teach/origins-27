import { useSyncExternalStore } from "react";
import type { TextKey } from "@o27/data";
import { MUSIC_LICENCE_URL, MUSIC_SOURCE_URL } from "../game/config";
import { fillText } from "../game/researchTree";
import { soundSettings } from "../game/soundSettings";
import type { SoundSettings } from "../game/soundSettings";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import "./SoundPanel.css";

/** Un curseur de volume, de 0 à 100 %, par pas de 5. */
function VolumeRow({
  id,
  label,
  value,
  lang,
  onChange,
}: {
  readonly id: string;
  readonly label: TextKey;
  readonly value: number;
  readonly lang: Lang;
  readonly onChange: (value: number) => void;
}) {
  const percent = Math.round(value * 100);
  return (
    <div className="sound-panel-row">
      <label htmlFor={id}>{translate(lang, label)}</label>
      <input
        id={id}
        className="sound-panel-range"
        type="range"
        min={0}
        max={100}
        step={5}
        value={percent}
        data-testid={id}
        onChange={(event) => {
          onChange(Number(event.target.value) / 100);
        }}
      />
      <span className="sound-panel-value">
        {fillText(translate(lang, "sound.volume"), { n: percent })}
      </span>
    </div>
  );
}

/** Le crédit de la musique : l'auteur, la licence, ce qui a changé. C'est la condition de la
 * licence CC BY (ADR 0076). */
export function SoundCredit({ lang }: { readonly lang: Lang }) {
  return (
    <>
      <p className="sound-panel-note" data-testid="sound-credit">
        {translate(lang, "sound.credit")}
      </p>
      <div className="sound-panel-links">
        <a
          className="link-button"
          href={MUSIC_SOURCE_URL}
          target="_blank"
          rel="noopener noreferrer"
        >
          {translate(lang, "sound.creditSource")} <span aria-hidden="true">→</span>
        </a>
        <a
          className="link-button"
          href={MUSIC_LICENCE_URL}
          target="_blank"
          rel="noopener noreferrer"
        >
          {translate(lang, "sound.creditLicence")} <span aria-hidden="true">→</span>
        </a>
      </div>
    </>
  );
}

/** La fiche « Son » (ADR 0071) : couper le son, le volume de la musique, celui des effets. */
export function SoundPanel({ lang }: { readonly lang: Lang }) {
  const store = soundSettings();
  const settings = useSyncExternalStore(store.subscribe, store.get);
  const change = (next: Partial<SoundSettings>): void => {
    store.set({ ...settings, ...next });
  };
  return (
    <div className="sound-panel" data-testid="sound-panel">
      <div className="sound-panel-row">
        <span id="sound-toggle-label">{translate(lang, "sound.toggle")}</span>
        {/* Un nom fixe, « Son » : aria-pressed dit s'il est activé (règle F-11). */}
        <button
          type="button"
          className="button button-small sound-panel-toggle"
          aria-pressed={settings.on}
          aria-labelledby="sound-toggle-label"
          data-testid="sound-toggle"
          onClick={() => {
            change({ on: !settings.on });
          }}
        >
          {translate(lang, settings.on ? "sound.on" : "sound.off")}
        </button>
        <span />
      </div>
      <VolumeRow
        id="sound-music"
        label="sound.music"
        value={settings.music}
        lang={lang}
        onChange={(music) => {
          change({ music });
        }}
      />
      <VolumeRow
        id="sound-effects"
        label="sound.effects"
        value={settings.effects}
        lang={lang}
        onChange={(effects) => {
          change({ effects });
        }}
      />
      <p className="sound-panel-note">{translate(lang, "sound.note")}</p>
      <SoundCredit lang={lang} />
    </div>
  );
}
