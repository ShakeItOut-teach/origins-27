import { describe, expect, it, vi } from "vitest";
import { canShare, copyLink, shareLink } from "./shareLink";

const URL = "https://origins27.com/?ami=K7PM2Q";
const data = { url: URL, text: "Rejoignez-moi." };
const copies = () => vi.fn(() => Promise.resolve());

describe("partager et copier le lien", () => {
  it("copie le lien ; un refus ou un appareil sans presse-papiers se dit", async () => {
    const writeText = copies();
    expect(await copyLink({ clipboard: { writeText } }, URL)).toBe("copied");
    expect(writeText).toHaveBeenCalledWith(URL);
    const refuses = { writeText: () => Promise.reject(new Error("non")) };
    expect(await copyLink({ clipboard: refuses }, URL)).toBe("refused");
    expect(await copyLink({}, URL)).toBe("refused");
  });

  it("partage par le téléphone, avec le texte et le lien", async () => {
    const share = copies();
    expect(canShare({ share })).toBe(true);
    expect(await shareLink({ share }, data)).toBe("shared");
    expect(share).toHaveBeenCalledWith(data);
  });

  it("fenêtre de partage refermée : rien n'est copié dans le dos du joueur", async () => {
    const writeText = copies();
    const share = () => Promise.reject(new DOMException("fermé", "AbortError"));
    expect(await shareLink({ share, clipboard: { writeText } }, data)).toBe("closed");
    expect(writeText).not.toHaveBeenCalled();
  });

  it("partage en panne ou absent : le lien est copié à la place", async () => {
    const writeText = copies();
    const share = () => Promise.reject(new Error("panne"));
    expect(await shareLink({ share, clipboard: { writeText } }, data)).toBe("copied");
    expect(canShare({})).toBe(false);
    expect(await shareLink({ clipboard: { writeText } }, data)).toBe("copied");
    expect(writeText).toHaveBeenCalledTimes(2);
  });
});
