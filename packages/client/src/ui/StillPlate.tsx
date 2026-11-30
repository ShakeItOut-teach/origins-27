import "./StillPlate.css";

interface Props {
  /**
   * La cellule reste touchable : un toucher récolte, comme sur la planche vivante. Sans
   * libellé, la planche n'est qu'une image (la carte).
   */
  readonly tap?: { readonly label: string; readonly onTap: () => void };
  /** Pourquoi la planche ne bouge pas, quand ce n'est pas une simple attente. */
  readonly caption?: string;
  /** Le libellé du bouton « Recharger », quand la planche vivante a levé une erreur. */
  readonly reload?: string;
}

/**
 * La planche fixe de la cellule (`public/planches/cellule.svg`) : elle tient la place de la
 * planche vivante pendant que PixiJS arrive, ou quand il ne peut pas dessiner. La cellule
 * n'est jamais cachée (règle F-14), et le jeu reste jouable autour.
 */
export function StillPlate({ tap, caption, reload }: Props) {
  const image = (
    <img
      className="still-plate-image"
      src="/planches/cellule.svg"
      alt=""
      width="640"
      height="640"
    />
  );
  return (
    <div className="still-plate" data-testid="still-plate">
      {tap === undefined ? (
        image
      ) : (
        <button
          type="button"
          className="still-plate-touch"
          aria-label={tap.label}
          data-testid="cell"
          onClick={tap.onTap}
        >
          {image}
        </button>
      )}
      {(caption !== undefined || reload !== undefined) && (
        <div className="still-plate-legend">
          {caption !== undefined && <p className="still-plate-caption">{caption}</p>}
          {reload !== undefined && (
            <button
              type="button"
              className="button button-small"
              data-testid="crash-reload"
              onClick={() => {
                window.location.reload();
              }}
            >
              {reload}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
