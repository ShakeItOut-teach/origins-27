import type { TextKey } from "@o27/data";
import { useEffect, useId, useState, useSyncExternalStore } from "react";
import type { ComponentProps, ComponentType, ReactNode } from "react";
import { failedAction, retryWhenOnline } from "../game/lazyPart";
import type { Part, PartGap } from "../game/lazyPart";
import { useAnnounce } from "../game/screenBusy";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { CrashScreen } from "./CrashScreen";
import { Dialog } from "./Dialog";
import type { DialogClose } from "./Dialog";
import { ErrorBoundary } from "./ErrorBoundary";
import { GlyphClose } from "./GlyphClose";
import { Voice } from "./Voice";
import "./OnDemand.css";

interface Failure {
  readonly title: TextKey;
  readonly text: TextKey;
}

const PART_FAILED: Failure = { title: "part.failed.title", text: "part.failed.text" };

interface Props<P> {
  /** Le morceau qui porte l'écran. */
  readonly part: Part<ComponentType<P>>;
  /** Ce que l'écran reçoit, une fois arrivé. */
  readonly props: P;
  readonly sheet?: boolean;
  readonly showWait?: boolean;
  readonly isHeld?: boolean;
  readonly onDismiss?: () => void;
  readonly failure?: Failure | undefined;
  /** Pour une fiche : à qui la panne rend le focus en se fermant (F-12). */
  readonly returnFocus?: (() => HTMLElement | null) | undefined;
  /**
   * Ce qui tient la place de l'écran pendant l'attente, quand le morceau n'est pas venu, et
   * quand l'écran a levé une erreur : la planche fixe de la cellule, par exemple.
   */
  readonly still?: (gap: PartGap) => ReactNode;
}

const reload = (): void => {
  window.location.reload();
};

function GapMessage(props: {
  readonly titleId: string;
  readonly title: string;
  readonly text: string;
  readonly children: ReactNode;
}) {
  return (
    <>
      <h2 id={props.titleId} className="on-demand-title">
        {props.title}
      </h2>
      <p className="on-demand-text">{props.text}</p>
      {props.children}
    </>
  );
}

function GapButton(props: {
  readonly testId: string;
  readonly label: string;
  readonly onAct: () => void;
}) {
  return (
    <button type="button" className="button" data-testid={props.testId} onClick={props.onAct}>
      {props.label}
    </button>
  );
}

function FailedMessage(props: {
  readonly titleId: string;
  readonly lang: Lang;
  readonly tries: number;
  readonly failure: Failure;
  readonly onRetry: () => void;
}) {
  const t = (key: TextKey): string => translate(props.lang, key);
  const action = failedAction(props.tries);
  return (
    <GapMessage titleId={props.titleId} title={t(props.failure.title)} text={t(props.failure.text)}>
      <GapButton
        testId={`on-demand-${action}`}
        label={t(`action.${action}`)}
        onAct={action === "retry" ? props.onRetry : reload}
      />
    </GapMessage>
  );
}

function InTurn(props: { readonly isHeld: boolean; readonly children: ReactNode }) {
  const [phase] = useAnnounce("due", props.isHeld);
  return phase === "shown" ? props.children : null;
}

const inTurn = (isHeld: boolean | undefined, gap: ReactNode): ReactNode =>
  isHeld === undefined ? gap : <InTurn isHeld={isHeld}>{gap}</InTurn>;

interface Front extends Pick<ComponentProps<typeof Dialog>, "veilClassName" | "returnFocus"> {
  readonly close: DialogClose;
}

function waitView(lang: Lang, sheet: boolean, front: Front | null): ReactNode {
  const text = translate(lang, "part.wait");
  if (front !== null) {
    return (
      <Dialog key="wait" {...front} className="sheet" testId="on-demand-wait">
        {(id) => (
          <div className="sheet-head sheet-head-plain">
            <h2 id={id}>{text}</h2>
            <GlyphClose {...front.close} />
          </div>
        )}
      </Dialog>
    );
  }
  if (sheet) return <span hidden data-sheet-wait="" />;
  return (
    <>
      <p className="on-demand-wait" data-testid="on-demand-wait">
        {text}
      </p>
      <Voice>{text}</Voice>
    </>
  );
}

function crashView(lang: Lang, front: Front | null): ReactNode {
  if (front === null) return <CrashScreen lang={lang} inline />;
  return (
    <Dialog {...front} className="sheet on-demand-failed" testId="crash">
      {(id) => (
        <GapMessage
          titleId={id}
          title={translate(lang, "crash.title")}
          text={translate(lang, "crash.text")}
        >
          <GapButton
            testId="crash-reload"
            label={translate(lang, "action.reload")}
            onAct={reload}
          />
        </GapMessage>
      )}
    </Dialog>
  );
}

/**
 * Un écran chargé à la demande (règle F-15) : on voit qu'on l'attend, puis l'écran ; s'il ne
 * vient pas, on le dit et on propose de réessayer, puis de recharger (règle F-05).
 */
export function OnDemand<P extends { readonly lang: Lang }>({
  part,
  props,
  sheet = false,
  showWait = false,
  isHeld,
  onDismiss,
  failure = PART_FAILED,
  returnFocus,
  still,
}: Props<P>) {
  // Le même état au rendu sur le serveur (un essai) : on y voit l'attente.
  const state = useSyncExternalStore(part.subscribe, part.read, part.read);
  const titleId = useId();
  const [closed, setClosed] = useState(false);
  useEffect(() => {
    void part.start();
    return retryWhenOnline(part, window);
  }, [part]);

  const hidden = "hidden" in props && props.hidden === true;
  const t = (key: TextKey): string => translate(props.lang, key);
  const front = {
    veilClassName: "veil veil-bottom on-demand-veil",
    close: {
      label: t("action.close"),
      onClose:
        onDismiss ??
        (() => {
          setClosed(true);
        }),
    },
    returnFocus,
  };
  if (state.status === "ready") {
    const View = state.value;
    // Une erreur de rendu de l'écran reste chez lui : le reste du jeu continue (règle F-05).
    const crashed =
      still?.({ kind: "crashed" }) ??
      crashView(props.lang, sheet && onDismiss !== undefined ? front : null);
    return (
      <ErrorBoundary fallback={hidden ? null : crashed}>
        <View {...props} />
      </ErrorBoundary>
    );
  }
  if (hidden || closed) return null;
  if (still !== undefined) {
    return still(
      state.status === "waiting"
        ? { kind: "waiting" }
        : {
            kind: "missing",
            tries: state.tries,
            retry: () => {
              void part.start();
            },
          },
    );
  }
  if (state.status === "waiting") return waitView(props.lang, sheet, showWait ? front : null);

  const body = (id: string) => (
    <FailedMessage
      titleId={id}
      lang={props.lang}
      tries={state.tries}
      failure={failure}
      onRetry={() => {
        void part.start();
      }}
    />
  );
  if (sheet) {
    return inTurn(
      isHeld,
      <Dialog key="failed" {...front} className="sheet on-demand-failed" testId="on-demand-failed">
        {body}
      </Dialog>,
    );
  }
  return (
    <section
      className="on-demand-failed"
      role="alert"
      aria-labelledby={titleId}
      data-testid="on-demand-failed"
    >
      {body(titleId)}
    </section>
  );
}
