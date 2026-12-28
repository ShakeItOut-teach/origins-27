/**
 * Les adaptateurs vers la base Supabase : chaque interface du serveur (`Repository`,
 * `WarRepository`, `PoliticsRepository`, `CommunityRepository`, `ChatRepository`) branchée sur
 * ses fonctions SQL. Ce qui revient de la base est vérifié avant d'entrer dans le jeu : une
 * réponse qui n'a pas la forme attendue est une panne (500), jamais une partie faussée.
 */
import { DAY_MS } from "@o27/core";
import { BALANCE, CHEAT, ORGANELLE_IDS } from "@o27/data";
import type { ChatMessage, ChatRepository, HiddenPlayer } from "./chat";
import { CHAT_LIMITS } from "./chat";
import type { CommunityRepository } from "./community";
import { dataOf, isCount, isRecord, mustCall, unreadable } from "./db";
import type { DbClient } from "./db";
import type { PoliticsRepository } from "./politics";
import type { Outcome, Repository, StoredPlayer } from "./service";
import type { AttackRow, WarRepository } from "./war";

export interface SupabaseRepositories {
  readonly repo: Repository;
  readonly war: WarRepository;
  readonly politics: PoliticsRepository;
  readonly community: CommunityRepository;
  readonly chat: ChatRepository;
}

const ORGANELLES: readonly string[] = ORGANELLE_IDS;

/** Un bâtiment qui manque, tel que le moteur l'a dit : un bâtiment du jeu, un niveau entier ≥ 1. */
function isNeed(value: unknown): boolean {
  return (
    isRecord(value) &&
    typeof value.organelle === "string" &&
    ORGANELLES.includes(value.organelle) &&
    typeof value.level === "number" &&
    Number.isSafeInteger(value.level) &&
    value.level >= 1
  );
}

/** Ce qui manque à un refus (ADR 0104) : absent, ou une liste d'au plus un mot par bâtiment. */
function isMissing(value: unknown): boolean {
  return (
    value === undefined ||
    (Array.isArray(value) && value.length <= ORGANELLES.length && value.every(isNeed))
  );
}

/**
 * Le résultat d'un ordre, tel que ce serveur l'a écrit. Le motif d'un refus n'est pas comparé
 * à la liste du jour : un ordre refusé hier pour un motif retiré depuis doit rester lisible. Ce
 * qui manque à un refus, renvoyé tel quel à l'écran au rejeu, est vérifié bâtiment par bâtiment.
 */
function isOutcome(value: unknown): value is Outcome {
  if (!isRecord(value)) return false;
  if (value.ok === true) {
    return (
      Array.isArray(value.events) &&
      value.events.every((event) => isRecord(event) && typeof event.type === "string")
    );
  }
  return value.ok === false && typeof value.error === "string" && isMissing(value.missing);
}

function isChatMessage(value: unknown): value is ChatMessage {
  return (
    isRecord(value) &&
    typeof value.id === "number" &&
    typeof value.slot === "number" &&
    typeof value.name === "string" &&
    typeof value.text === "string" &&
    typeof value.at === "number" &&
    typeof value.mine === "boolean" &&
    typeof value.reported === "boolean"
  );
}

function isHiddenPlayer(value: unknown): value is HiddenPlayer {
  return isRecord(value) && typeof value.slot === "number" && typeof value.name === "string";
}

function readAttack(row: unknown): AttackRow {
  if (
    !isRecord(row) ||
    typeof row.id !== "string" ||
    typeof row.attacker !== "string" ||
    typeof row.defender !== "string"
  ) {
    throw unreadable("attaques_dues");
  }
  return {
    id: row.id,
    attacker: row.attacker,
    defender: row.defender,
    resolveAt: Number(row.resolveAt),
  };
}

function readStored(row: unknown): StoredPlayer {
  if (!isRecord(row) || typeof row.version !== "number") throw unreadable("etats_joueur");
  return { state: JSON.stringify(row.etat), version: row.version };
}

/** Une place rendue par la base : un entier positif ou nul, en nombre ou en texte. */
function readPlace(value: unknown): number {
  const place = typeof value === "string" ? Number(value) : value;
  if (!isCount(place)) throw unreadable("prendre_place");
  return place;
}

/**
 * Les parties des joueurs : lire, écrire d'un seul coup avec l'ordre, prendre une place. La
 * place est prise pour le joueur de la visite, dans un monde de la taille écrite dans data : la
 * base n'en donne jamais plus, et un joueur qui a déjà la sienne la retrouve (règle B-14).
 */
function playersOf(db: DbClient, season: number, player: string): Repository {
  return {
    async nextSlot() {
      return readPlace(
        await mustCall(db, "prendre_place", {
          p_saison: season,
          p_joueur: player,
          p_taille: BALANCE.world.organisms,
        }),
      );
    },
    async load(id) {
      const data = dataOf(
        await db.from("etats_joueur").select("etat, version").eq("joueur", id).maybeSingle(),
      );
      return data === null ? null : readStored(data);
    },
    async loadMany(ids) {
      const data = dataOf(
        await db
          .from("etats_joueur")
          .select("joueur, etat, version")
          .in("joueur", ids)
          .limit(ids.length),
      );
      if (!Array.isArray(data)) throw unreadable("etats_joueur");
      return new Map(
        data.map((row: unknown) => {
          if (!isRecord(row) || typeof row.joueur !== "string") throw unreadable("etats_joueur");
          return [row.joueur, readStored(row)] as const;
        }),
      );
    },
    async findOutcome(id, orderId) {
      const data = dataOf(
        await db.from("ordres").select("resultat").eq("joueur", id).eq("id", orderId).maybeSingle(),
      );
      if (data === null) return null;
      if (!isRecord(data) || !isOutcome(data.resultat)) throw unreadable("ordres");
      return data.resultat;
    },
    async commit(change) {
      const written = {
        p_joueur: change.playerId,
        p_saison: season,
        p_version_attendue: change.expectedVersion,
        p_etat: JSON.parse(change.state) as unknown,
        p_ordre: change.order?.id ?? null,
        p_resultat: change.order?.outcome ?? null,
      };
      const { friendChests = 0 } = change;
      const done =
        friendChests > 0
          ? await mustCall(db, "enregistrer_coffres_ami", { ...written, p_coffres: friendChests })
          : await mustCall(db, "enregistrer", written);
      return done === true;
    },
  };
}

/**
 * La file des combats entre humains (monde partagé, étape 3). Une place et une attaque se
 * cherchent dans le monde du joueur de la visite : la base ne sort jamais de ce monde.
 */
function warOf(db: DbClient, season: number, player: string): WarRepository {
  return {
    async ownerOf(slot) {
      const owner = await mustCall(db, "place_de", {
        p_saison: season,
        p_place: slot,
        p_joueur: player,
      });
      return typeof owner === "string" ? owner : null;
    },
    async syncRaids(attacker, records) {
      await mustCall(db, "noter_attaques", {
        p_saison: season,
        p_attaquant: attacker,
        p_attaques: records,
      });
    },
    async syncEscort(record) {
      await mustCall(db, "noter_renfort", { p_aidant: record.helper, p_renfort: record });
    },
    async underAttack(playerId) {
      const found = await mustCall(db, "attaque_en_attente", {
        p_saison: season,
        p_joueur: playerId,
      });
      if (typeof found !== "boolean") throw unreadable("attaque_en_attente");
      return found;
    },
    async findAttack(id) {
      const found = await mustCall(db, "trouver_attaque", { p_attaque: id, p_joueur: player });
      if (found === null) return null;
      if (!isRecord(found)) throw unreadable("trouver_attaque");
      return { slot: Number(found.slot), resolveAt: Number(found.resolveAt) };
    },
    async dueAttacks(now, player, limit) {
      const rows = await mustCall(db, "attaques_dues", {
        p_saison: season,
        p_maintenant: now,
        p_joueur: player,
        p_limite: limit,
      });
      if (rows === null) return [];
      if (!Array.isArray(rows)) throw unreadable("attaques_dues");
      return rows.map(readAttack);
    },
    async escortsOf(attack) {
      const ids = await mustCall(db, "renforts_de", { p_attaque: attack });
      if (ids === null) return [];
      if (!Array.isArray(ids) || !ids.every((id) => typeof id === "string")) {
        throw unreadable("renforts_de");
      }
      return ids;
    },
    async betweenFriends(attack) {
      const friends = await mustCall(db, "attaque_entre_amis", { p_attaque: attack });
      if (typeof friends !== "boolean") throw unreadable("attaque_entre_amis");
      return friends;
    },
    async settle(settlement) {
      const done = await mustCall(db, "regler_attaque", {
        p_attaque: settlement.attack,
        p_ecritures: settlement.writes.map((entry) => ({
          joueur: entry.playerId,
          version: entry.expectedVersion,
          etat: JSON.parse(entry.state) as unknown,
        })),
        p_resultat: settlement.summary,
        p_detail: settlement.battle,
        // « Un seul profite » (R-142c) : la base le regarde dans la même écriture que le combat.
        p_fenetre_ms: CHEAT.windowDays * DAY_MS,
        p_pillages: CHEAT.minRaids,
        p_marque_jours: CHEAT.markDays,
      });
      return done === true;
    },
    async recordSpy(record) {
      await mustCall(db, "noter_espionnage", { p_saison: season, p_espionnage: record });
    },
  };
}

/**
 * La politique des bannières : votes et guerres. La foule en mémoire est oubliée aussitôt, pour
 * que chacun voie le nouveau chef ou la nouvelle guerre à sa prochaine visite.
 */
function politicsOf(db: DbClient, season: number, forgetCrowd: () => void): PoliticsRepository {
  const war = async (player: string, banner: string, atWar: boolean): Promise<void> => {
    await mustCall(db, "declarer_guerre", {
      p_saison: season,
      p_joueur: player,
      p_ennemie: banner,
      p_guerre: atWar,
    });
    forgetCrowd();
  };
  return {
    async vote(player, slot) {
      await mustCall(db, "voter_chef", { p_saison: season, p_joueur: player, p_place: slot });
      forgetCrowd();
    },
    declareWar: (player, banner) => war(player, banner, true),
    makePeace: (player, banner) => war(player, banner, false),
  };
}

/** La discussion du banc. */
function chatOf(db: DbClient, season: number): ChatRepository {
  return {
    async read(player) {
      const data = await mustCall(db, "lire_messages", {
        p_saison: season,
        p_joueur: player,
        p_palier: CHAT_LIMITS.tier,
        p_jours: CHAT_LIMITS.keepDays,
      });
      if (data === null) return null;
      if (!Array.isArray(data) || !data.every(isChatMessage)) throw unreadable("lire_messages");
      return data;
    },
    async write(player, text) {
      const data = await mustCall(db, "ecrire_message", {
        p_saison: season,
        p_joueur: player,
        p_texte: text,
        p_palier: CHAT_LIMITS.tier,
        p_par_minute: CHAT_LIMITS.perMinute,
        p_jours: CHAT_LIMITS.keepDays,
      });
      return data === "ok" ? "done" : data === "trop" ? "tooMany" : "noBench";
    },
    async report(player, id) {
      const data = await mustCall(db, "signaler_message", {
        p_saison: season,
        p_joueur: player,
        p_message: id,
        p_masquer_apres: CHAT_LIMITS.hideAfterReports,
      });
      return data === true;
    },
    async hidden(player) {
      const data = await mustCall(db, "lire_masques", {
        p_saison: season,
        p_joueur: player,
        p_max: CHAT_LIMITS.hideMax,
      });
      if (!Array.isArray(data) || !data.every(isHiddenPlayer)) throw unreadable("lire_masques");
      return data;
    },
    async hide(player, id) {
      const data = await mustCall(db, "masquer_joueur", {
        p_saison: season,
        p_joueur: player,
        p_message: id,
        p_max: CHAT_LIMITS.hideMax,
      });
      return data === "ok" ? "done" : data === "plein" ? "full" : "no";
    },
    async unhide(player, slot) {
      const data = await mustCall(db, "demasquer_joueur", {
        p_saison: season,
        p_joueur: player,
        p_place: slot,
      });
      return data === true;
    },
    async takeBack(player, id) {
      const data = await mustCall(db, "retirer_message", {
        p_saison: season,
        p_joueur: player,
        p_message: id,
        p_secondes: CHAT_LIMITS.takeBackSeconds,
      });
      return data === true;
    },
  };
}

/** Les avis des joueurs. */
function communityOf(db: DbClient): CommunityRepository {
  return {
    async addFeedback(record, limit) {
      const kept = await mustCall(db, "donner_avis", {
        p_joueur: record.playerId,
        p_jour: record.day,
        p_jour_saison: record.seasonDay,
        p_palier: record.tier,
        p_note: record.rating,
        p_texte: record.text,
        p_langue: record.lang,
        p_limite: limit,
      });
      return kept === true;
    },
  };
}

/** Toutes les interfaces du serveur, branchées sur la base, pour une saison et une visite. */
export function createSupabaseRepositories(
  db: DbClient,
  season: number,
  player: string,
  forgetCrowd: () => void,
): SupabaseRepositories {
  return {
    repo: playersOf(db, season, player),
    war: warOf(db, season, player),
    politics: politicsOf(db, season, forgetCrowd),
    community: communityOf(db),
    chat: chatOf(db, season),
  };
}
