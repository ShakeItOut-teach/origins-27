import type { FriendNewsRead, FriendsPageRead } from "@o27/data/friends-page";

const PAST_NEWS = 5;

export function shownNews(page: Pick<FriendsPageRead, "news">): readonly FriendNewsRead[] {
  const latest = [...page.news].sort((a, b) => b.id - a.id);
  const fresh = latest.filter(({ seen }) => !seen);
  const past = latest.filter(({ seen }) => seen).slice(0, PAST_NEWS);
  return [...fresh, ...past].sort((a, b) => b.id - a.id);
}

export const freshNews = (page: Pick<FriendsPageRead, "news">): number =>
  page.news.filter(({ seen }) => !seen).length;
