import { Component } from "react";
import type { ReactNode } from "react";
import { recordCrash } from "../game/crash";
import type { CrashCode } from "../game/crash";

interface Props {
  /** Ce qui s'affiche à la place des enfants quand l'un d'eux a levé une erreur. */
  readonly fallback: ReactNode;
  /** Le code noté quand une erreur est rattrapée ; par défaut, `rendu_casse`. */
  readonly code?: CrashCode;
  readonly children?: ReactNode;
}

interface State {
  readonly failed: boolean;
}

/**
 * La barrière d'erreur (règle F-05) : une exception pendant le rendu d'un enfant ne démonte
 * plus toute l'application. Elle est notée par un code stable, jamais par son message (règle
 * C-05), et `fallback` prend la place des enfants. React n'offre ce rattrapage qu'à une classe.
 */
export class ErrorBoundary extends Component<Props, State> {
  override state: State = { failed: false };

  static getDerivedStateFromError(): State {
    return { failed: true };
  }

  override componentDidCatch(): void {
    recordCrash(this.props.code ?? "rendu_casse");
  }

  override render(): ReactNode {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}
