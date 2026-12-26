export interface SharePlace {
  readonly share?: (data: ShareData) => Promise<void>;
  readonly clipboard?: Pick<Clipboard, "writeText">;
}

export const canShare = (place: SharePlace): boolean => typeof place.share === "function";

export async function copyLink(place: SharePlace, url: string): Promise<"copied" | "refused"> {
  try {
    if (place.clipboard === undefined) return "refused";
    await place.clipboard.writeText(url);
    return "copied";
  } catch {
    return "refused";
  }
}

export async function shareLink(
  place: SharePlace,
  data: { readonly url: string; readonly text: string },
): Promise<"shared" | "closed" | "copied" | "refused"> {
  try {
    if (place.share === undefined) return await copyLink(place, data.url);
    await place.share({ url: data.url, text: data.text });
    return "shared";
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") return "closed";
    return copyLink(place, data.url);
  }
}
