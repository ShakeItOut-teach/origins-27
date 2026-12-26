import type { TextKey } from "@o27/data";
import { fillText, translate } from "../game/text";
import type { Lang } from "../game/text";
import { useSettled } from "../game/useSettled";
import { Dialog } from "./Dialog";
import { NoteHead } from "./NoteHead";

export function FriendRaidedSheet(props: {
  readonly lang: Lang;
  readonly name: string | null;
  readonly onOpen: () => void;
  readonly onClose: () => void;
}) {
  const { lang } = props;
  const ready = useSettled("friend-raided");
  const onOpen = (): void => {
    if (ready()) props.onOpen();
  };
  const onClose = (): void => {
    if (ready()) props.onClose();
  };
  const t = (key: TextKey): string => translate(lang, key);
  const name = props.name ?? t("friends.raided.someone");
  return (
    <Dialog
      veilClassName="veil"
      className="note"
      testId="friend-raided"
      close={{ label: t("action.close"), onClose }}
      described
    >
      {(titleId, textId) => (
        <>
          <NoteHead closeLabel={t("action.close")} onClose={onClose}>
            <h2 id={titleId}>{t("friends.raided.title")}</h2>
          </NoteHead>
          <p id={textId}>{fillText(t("friends.raided.text"), { name })}</p>
          <button
            type="button"
            className="button"
            data-testid="friend-raided-open"
            data-enter=""
            onClick={onOpen}
          >
            {t("friends.raided.open")}
          </button>
        </>
      )}
    </Dialog>
  );
}
