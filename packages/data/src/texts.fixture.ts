import { enArrivalFilm, frArrivalFilm } from "./arrival-film";
import { enCentrosomePage, frCentrosomePage } from "./centrosome-page";
import { enFriendsPage, frFriendsPage } from "./friends-page";
import { enGuard, frGuard } from "./guard";
import { enGuidePage, frGuidePage } from "./guide-page";
import { enHeroNews, frHeroNews } from "./hero-news";
import { enLegal, frLegal } from "./i18n/legal";
import { enScience, frScience } from "./i18n/science";
import { en, enAddress, enLink, fr, frAddress, frLink } from "./index";
import { enMarchesPage, frMarchesPage } from "./marches-page";
import { enNameReports, frNameReports } from "./name-reports";
import { enProfileName, frProfileName } from "./profile-name";
import { enUpdates, enUpdatesScience, frUpdates, frUpdatesScience } from "./updates";

export const TEXT_SETS: readonly (readonly [
  string,
  Readonly<Record<string, string | undefined>>,
])[] = [
  ["fr", fr],
  ["en", en],
  ["frLink", frLink],
  ["enLink", enLink],
  ["frAddress", frAddress],
  ["enAddress", enAddress],
  ["frLegal", frLegal],
  ["enLegal", enLegal],
  ["frCentrosomePage", frCentrosomePage],
  ["enCentrosomePage", enCentrosomePage],
  ["frGuidePage", frGuidePage],
  ["enGuidePage", enGuidePage],
  ["frHeroNews", frHeroNews],
  ["enHeroNews", enHeroNews],
  ["frArrivalFilm", frArrivalFilm],
  ["enArrivalFilm", enArrivalFilm],
  ["frFriendsPage", frFriendsPage],
  ["enFriendsPage", enFriendsPage],
  ["frProfileName", frProfileName],
  ["enProfileName", enProfileName],
  ["frNameReports", frNameReports],
  ["enNameReports", enNameReports],
  ["frMarchesPage", frMarchesPage],
  ["enMarchesPage", enMarchesPage],
  ["frGuard", frGuard],
  ["enGuard", enGuard],
  ["frScience", frScience],
  ["enScience", enScience],
  ["frUpdates", frUpdates],
  ["enUpdates", enUpdates],
  ["frUpdatesScience", frUpdatesScience],
  ["enUpdatesScience", enUpdatesScience],
];
