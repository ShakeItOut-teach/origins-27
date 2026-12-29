import { PLAYER_NAME, PLAYER_NAME_REQUEST_MAX } from "@o27/data";
import { useEffect, useEffectEvent, useId, useLayoutEffect, useRef } from "react";
import type { CSSProperties } from "react";
import { useBackKey } from "../game/useBackKey";
import { keepKeyboard } from "../game/keyboardRoom";
import {
  blamesName,
  isUnfinished,
  nameLength,
  nameText,
  nextChange,
  refusalText,
  typedProblem,
} from "../game/naming";
import type { NameRefusal } from "../game/naming";
import { countOf } from "../game/text";
import type { Lang } from "../game/text";
import { useKeyboardRoom } from "../game/useKeyboardRoom";
import type { Naming } from "../game/useNaming";
import { LineIcon } from "./LineIcon";
import "./NameForm.css";

type Writing = NonNullable<Naming["writing"]>;

function useEscape(onEscape: () => void) {
  const form = useRef<HTMLFormElement>(null);
  const leave = useEffectEvent(onEscape);
  useEffect(() => {
    const held = form.current;
    if (held === null) return;
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key !== "Escape" || event.isComposing) return;
      event.stopPropagation();
      leave();
    };
    const sheet = held.closest<HTMLElement>('[role="dialog"]') ?? held;
    sheet.addEventListener("keydown", onKeyDown, true);
    return () => {
      sheet.removeEventListener("keydown", onKeyDown, true);
    };
  }, []);
  return form;
}

function Said(props: {
  readonly lang: Lang;
  readonly id: string;
  readonly refusal: NameRefusal | null;
  readonly isWrong: boolean;
  readonly left: number;
}) {
  const { lang, id, refusal, isWrong, left } = props;
  return (
    <p
      className={`name-said${isWrong ? " is-wrong" : ""}`}
      id={id}
      role="status"
      data-testid="name-said"
    >
      {isWrong && <LineIcon name="warning" size={20} />}
      <span>
        {refusal === null ? nameText(lang, "name.hint") : refusalText(lang, refusal, left)}
      </span>
    </p>
  );
}

export function NameForm(props: {
  readonly lang: Lang;
  readonly naming: Naming;
  readonly writing: Writing;
  readonly now: number;
}) {
  const { lang, naming, writing, now } = props;
  const { isSending, leave, send } = naming;
  const refusal = writing.refusal ?? typedProblem(writing.typed);
  const isWrong = refusal !== null && (writing.refusal !== null || !isUnfinished(refusal));
  const id = useId();
  const field = useRef<HTMLInputElement>(null);
  const keyboard = useKeyboardRoom();
  const cancel = (): void => {
    if (!isSending) leave();
  };
  const form = useEscape(cancel);
  useBackKey(leave);
  useLayoutEffect(() => {
    field.current?.focus({ preventScroll: true });
    field.current?.select();
  }, []);
  return (
    <form
      ref={form}
      className={`name-form${keyboard > 0 ? " is-lifted" : ""}`}
      style={{ "--keyboard": `${String(keyboard)}px` } as CSSProperties}
      noValidate
      data-testid="name-form"
      onSubmit={(event) => {
        event.preventDefault();
        send();
      }}
    >
      <label className="name-label" htmlFor={id}>
        {nameText(lang, "name.label")}
      </label>
      <div className="name-field">
        <input
          ref={field}
          id={id}
          className="field name-input"
          type="text"
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          enterKeyHint="done"
          maxLength={PLAYER_NAME_REQUEST_MAX}
          readOnly={isSending}
          aria-invalid={isWrong && blamesName(refusal)}
          aria-describedby={`${id}-said`}
          value={writing.typed}
          data-testid="name-input"
          onChange={(event) => {
            naming.type(event.target.value);
          }}
        />
        <span className="name-count" aria-hidden="true" data-testid="name-count">
          {countOf(lang, nameLength(writing.typed), PLAYER_NAME.maxLength)}
        </span>
      </div>
      <Said
        {...{ lang, refusal, isWrong }}
        id={`${id}-said`}
        left={nextChange(naming.view, now) ?? 0}
      />
      <div className="name-actions">
        <button
          type="button"
          className="button button-quiet"
          disabled={isSending}
          data-testid="name-cancel"
          onMouseDown={keepKeyboard}
          onClick={cancel}
        >
          {nameText(lang, "name.cancel")}
        </button>
        <button
          type="submit"
          className="button"
          aria-disabled={isSending}
          data-testid="name-choose"
          onMouseDown={keepKeyboard}
        >
          {nameText(lang, isSending ? "name.choose.wait" : "name.choose")}
        </button>
      </div>
    </form>
  );
}
