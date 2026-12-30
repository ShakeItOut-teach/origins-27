import { useState } from "react";
import { tidyAddress } from "../game/backKey";
import { SPEEDS } from "../game/speed";
import type { Speed } from "../game/speed";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { useBackKey } from "../game/useBackKey";

interface Props {
  readonly speed: Exclude<Speed, 1>;
  readonly lang: Lang;
}

/** Le rappel de l'essai accéléré, et de quoi changer de vitesse, recommencer ou en sortir. */
export function SpeedBadge({ speed, lang }: Props) {
  const [open, setOpen] = useState(false);
  useBackKey(() => {
    setOpen(false);
  }, Number(open));
  const reopen = (search: string) => (): void => {
    tidyAddress(search);
    window.location.reload();
  };
  const n = (text: string, value: number): string => text.replace("{n}", String(value));
  return (
    <div className="speed-badge" data-testid="speed-badge">
      <button
        type="button"
        className="speed-pill"
        aria-expanded={open}
        aria-label={n(translate(lang, "speed.title"), speed)}
        onClick={() => {
          setOpen(!open);
        }}
      >
        ×{speed}
      </button>
      {open && (
        <div className="speed-menu">
          <strong>{n(translate(lang, "speed.title"), speed)}</strong>
          <p>{n(translate(lang, "speed.note"), speed)}</p>
          {SPEEDS.filter((other) => other !== speed).map((other) => (
            <button
              key={other}
              type="button"
              className="speed-action"
              data-testid={`speed-${String(other)}`}
              onClick={reopen(`?vitesse=${String(other)}`)}
            >
              {n(translate(lang, "speed.switch"), other)}
            </button>
          ))}
          <button
            type="button"
            className="speed-action"
            data-testid="speed-restart"
            onClick={reopen(`?vitesse=${String(speed)}&recommencer=1`)}
          >
            {translate(lang, "speed.restart")}
          </button>
          <button
            type="button"
            className="speed-action"
            data-testid="speed-leave"
            onClick={reopen("?vitesse=1")}
          >
            {translate(lang, "speed.leave")}
          </button>
        </div>
      )}
    </div>
  );
}
