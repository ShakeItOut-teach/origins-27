import { createPlayer, summarizeAbsence } from "@o27/core";
import { describe, expect, it } from "vitest";
import { bringsCode, createApi, isLinkReturn } from "./api";
import { LINK_LIFETIME_MS, challengeOf } from "./link";
import { dropStaleLink } from "./session";

/**
 * Le lien de connexion par e-mail n'ouvre une session que sur l'appareil qui l'a demandé
 * (règle F-06, décision D4). Le faux serveur ci-dessous suit le flux PKCE de Supabase Auth :
 * il garde l'empreinte reçue avec la demande, rend un code au retour du lien, et n'échange ce
 * code contre une session que si on lui montre le secret dont l'empreinte est la sienne.
 */

const START = 1_000_000;
const state = createPlayer(5, START, START);
const absence = summarizeAbsence(state, state);
const ANON = JSON.stringify({ access: "anon", refresh: "Ranon" });

function memory(initial: Record<string, string> = {}) {
  const items = new Map(Object.entries(initial));
  return {
    items,
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => {
      items.set(key, value);
    },
  };
}

interface Call {
  readonly method: string;
  readonly path: string;
  readonly token: string | null;
  readonly body: unknown;
}

/** Ce que calcule Supabase Auth pour vérifier un secret : SHA-256, puis base64url sans « = ». */
async function serverDigest(verifier: string): Promise<string> {
  const hash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier));
  const text = String.fromCharCode(...new Uint8Array(hash));
  return btoa(text).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

/** Un faux Supabase Auth, avec la fonction du jeu derrière. */
function fakeAuth() {
  const calls: Call[] = [];
  /** Les codes rendus au retour d'un lien, avec l'empreinte reçue à la demande. */
  const flows = new Map<string, string>();
  let issued = 0;
  let emailTaken = false;
  let expired = false;
  /** Aucun compte n'a cet e-mail : Supabase refuse d'envoyer un lien d'ouverture. */
  let noAccount = false;
  /** Une autre réponse 422 de Supabase, qui ne parle pas d'un compte absent. */
  let otpRefused = false;
  /** L'e-mail confirmé du compte, tel que le serveur le rend (`GET /auth/v1/user`). */
  let accountEmail = "";

  const reply = (status: number, payload: unknown) =>
    Promise.resolve(new Response(JSON.stringify(payload), { status }));

  /** Une demande de lien : le serveur garde l'empreinte et « envoie » un code. */
  const remember = (body: unknown): string | null => {
    if (!isObject(body) || typeof body.code_challenge !== "string") return null;
    // Ce que Supabase Auth accepte (internal/api/pkce.go) : 43 à 128 caractères, sans « = ».
    if (!/^[a-zA-Z._~0-9-]{43,128}$/.test(body.code_challenge)) return null;
    if (body.code_challenge_method !== "s256") return null;
    issued += 1;
    const code = `CODE-${String(issued)}`;
    flows.set(code, body.code_challenge);
    return code;
  };

  const exchange = async (body: unknown) => {
    if (!isObject(body) || typeof body.auth_code !== "string") return reply(400, {});
    const challenge = flows.get(body.auth_code);
    if (challenge === undefined) return reply(404, { error_code: "flow_state_not_found" });
    if (expired) return reply(422, { error_code: "flow_state_expired" });
    const verifier = typeof body.code_verifier === "string" ? body.code_verifier : "";
    if ((await serverDigest(verifier)) !== challenge) {
      return reply(400, { error_code: "bad_code_verifier" });
    }
    flows.delete(body.auth_code);
    return reply(200, { access_token: "compte", refresh_token: "Rcompte" });
  };

  const fetchLike = ((input: RequestInfo | URL, init?: RequestInit) => {
    const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
    const path = url.replace("https://serveur.test", "");
    const token = new Headers(init?.headers).get("Authorization")?.replace("Bearer ", "") ?? null;
    const body: unknown = typeof init?.body === "string" ? JSON.parse(init.body) : null;
    const method = init?.method ?? "GET";
    calls.push({ method, path, token, body });
    if (path.startsWith("/auth/v1/user") && method === "PUT") {
      if (emailTaken) return reply(422, { error_code: "email_exists" });
      return remember(body) === null ? reply(400, {}) : reply(200, {});
    }
    if (path === "/auth/v1/user") return reply(200, { email: accountEmail });
    if (path.startsWith("/auth/v1/otp")) {
      // La vraie réponse de Supabase Auth, relevée sur le serveur en ligne le 14/12/2026.
      if (otpRefused) return reply(422, { code: 422, error_code: "validation_failed" });
      if (noAccount) {
        return reply(422, {
          code: 422,
          error_code: "otp_disabled",
          msg: "Signups not allowed for otp",
        });
      }
      return remember(body) === null ? reply(400, {}) : reply(200, {});
    }
    if (path === "/auth/v1/token?grant_type=pkce") return exchange(body);
    if (path.includes("grant_type=refresh_token")) {
      return reply(200, { access_token: "anon2", refresh_token: "Ranon2" });
    }
    if (path.endsWith("/reprendre")) return reply(200, { moved: true });
    return reply(200, { state, absence });
  }) as typeof fetch;

  return {
    calls,
    fetchLike,
    /** Le dernier code envoyé par e-mail, tel qu'il reviendra dans l'adresse de la page. */
    lastCode: () => `CODE-${String(issued)}`,
    /** Un code demandé par un autre appareil, celui d'un attaquant par exemple. */
    foreignCode: async () =>
      remember({
        code_challenge: await serverDigest("x".repeat(43)),
        code_challenge_method: "s256",
      }) ?? "",
    takeEmail: () => {
      emailTaken = true;
    },
    expire: () => {
      expired = true;
    },
    /** Plus aucun compte ne porte l'e-mail demandé. */
    forgetAccounts: () => {
      noAccount = true;
    },
    /** Supabase refuse la demande pour une autre raison. */
    refuseOtp: () => {
      otpRefused = true;
    },
    /** L'e-mail est confirmé : le compte le porte désormais. */
    confirmEmail: (email: string) => {
      accountEmail = email;
    },
    lookups: () => calls.filter((call) => call.path === "/auth/v1/user" && call.method === "GET"),
    exchanges: () => calls.filter((call) => call.path.includes("grant_type=pkce")),
    transfers: () => calls.filter((call) => call.path.endsWith("/reprendre")),
    linkRequests: () =>
      calls.filter((call) => call.path.startsWith("/auth/v1/otp") || call.method === "PUT"),
  };
}

/** Une page du jeu ouverte sur l'appareil, à telle heure, à telle adresse. */
function openPage(
  server: ReturnType<typeof fakeAuth>,
  storage: ReturnType<typeof memory>,
  options: { now?: number; search?: string; hash?: string } = {},
) {
  return createApi({
    former: false,
    url: "https://serveur.test",
    key: "k",
    fetch: server.fetchLike,
    storage,
    now: () => options.now ?? START,
    address: { search: options.search ?? "", hash: options.hash ?? "" },
  });
}

describe("un lien qui n'a pas été demandé sur cet appareil", () => {
  it("un code venu d'ailleurs : rien n'est adopté, la partie ne part pas", async () => {
    const server = fakeAuth();
    const storage = memory({ "o27.session.v1": ANON });
    const code = await server.foreignCode();
    const api = openPage(server, storage, { search: `?code=${code}` });

    expect(await api.link).toBe("notHere");
    await api.fetchState();
    expect(storage.getItem("o27.session.v1")).toBe(ANON);
    expect(storage.getItem("o27.session.precedente")).toBeNull();
    expect(server.exchanges()).toEqual([]);
    expect(server.transfers()).toEqual([]);
  });

  it("une session posée dans l'adresse (#access_token=) n'est jamais adoptée", async () => {
    const server = fakeAuth();
    const storage = memory({ "o27.session.v1": ANON });
    const api = openPage(server, storage, { hash: "#access_token=pirate&refresh_token=Rpirate" });

    expect(await api.link).toBe("notHere");
    await api.fetchState();
    expect(storage.getItem("o27.session.v1")).toBe(ANON);
    expect(storage.getItem("o27.session.precedente")).toBeNull();
    expect(server.calls.some((call) => call.token === "pirate")).toBe(false);
    expect(server.transfers()).toEqual([]);
  });

  it("même quand cet appareil attend un lien, une session forgée dans l'adresse est ignorée", async () => {
    const server = fakeAuth();
    const storage = memory({ "o27.session.v1": ANON });
    expect(
      await openPage(server, storage).account.recover("ada@exemple.test", "https://jeu.test"),
    ).toBe("sent");

    const api = openPage(server, storage, { hash: "#access_token=pirate&refresh_token=Rpirate" });
    expect(await api.link).toBe("notHere");
    await api.fetchState();
    expect(storage.getItem("o27.session.v1")).toBe(ANON);
    expect(storage.getItem("o27.session.precedente")).toBeNull();
    expect(server.transfers()).toEqual([]);

    // La vraie demande, elle, reste valable.
    const back = openPage(server, storage, { search: `?code=${server.lastCode()}` });
    expect(await back.link).toBe("opened");
  });

  it("un code venu d'ailleurs, même quand cet appareil attend un lien : refusé par le serveur", async () => {
    const server = fakeAuth();
    const storage = memory({ "o27.session.v1": ANON });
    await openPage(server, storage).account.recover("ada@exemple.test", "https://jeu.test");
    const mine = server.lastCode();
    const code = await server.foreignCode();

    const api = openPage(server, storage, { search: `?code=${code}` });
    expect(await api.link).toBe("notHere");
    await api.fetchState();
    expect(storage.getItem("o27.session.v1")).toBe(ANON);
    expect(server.transfers()).toEqual([]);

    // Un faux lien n'annule pas la vraie demande : son secret reste, le vrai lien s'ouvre.
    const real = openPage(server, storage, { search: `?code=${mine}` });
    expect(await real.link).toBe("opened");
  });

  it("le retour d'une erreur de Supabase dit seulement que le lien n'a pas servi", async () => {
    const server = fakeAuth();
    const storage = memory({ "o27.session.v1": ANON });
    const expired = "?error=access_denied&error_code=otp_expired&error_description=x";
    expect(await openPage(server, storage, { search: expired }).link).toBe("expired");
    const denied = "#error=access_denied&error_code=flow_state_not_found";
    expect(await openPage(server, storage, { hash: denied }).link).toBe("notHere");
    expect(await openPage(server, storage).link).toBe("none");
    expect(storage.getItem("o27.session.v1")).toBe(ANON);
  });
});

describe("le lien demandé par cet appareil", () => {
  it("ouvre la session du compte et y amène la partie d'avant", async () => {
    const server = fakeAuth();
    const storage = memory({ "o27.session.v1": ANON });
    await openPage(server, storage).account.recover("ada@exemple.test", "https://jeu.test");

    const api = openPage(server, storage, { search: `?code=${server.lastCode()}` });
    expect(await api.link).toBe("opened");
    expect(storage.getItem("o27.session.v1")).toBe('{"access":"compte","refresh":"Rcompte"}');
    await api.fetchState();
    const transfer = server.transfers()[0];
    expect(transfer?.token).toBe("compte");
    expect(transfer?.body).toEqual({ ancien: "anon2" });
    expect(storage.getItem("o27.session.precedente")).toBe("");
  });

  it("le secret ne sert qu'une fois : le même lien rouvert n'est plus échangé", async () => {
    const server = fakeAuth();
    const storage = memory({ "o27.session.v1": ANON });
    await openPage(server, storage).account.recover("ada@exemple.test", "https://jeu.test");
    const code = server.lastCode();
    expect(await openPage(server, storage, { search: `?code=${code}` }).link).toBe("opened");

    expect(await openPage(server, storage, { search: `?code=${code}` }).link).toBe("notHere");
    expect(server.exchanges()).toHaveLength(1);
  });

  it("le secret a une durée de vie : passé ce délai, rien n'est envoyé", async () => {
    const server = fakeAuth();
    const storage = memory({ "o27.session.v1": ANON });
    await openPage(server, storage).account.recover("ada@exemple.test", "https://jeu.test");

    const late = START + LINK_LIFETIME_MS + 1;
    const api = openPage(server, storage, { now: late, search: `?code=${server.lastCode()}` });
    expect(await api.link).toBe("expired");
    expect(server.exchanges()).toEqual([]);
    expect(storage.getItem("o27.session.v1")).toBe(ANON);
  });

  it("un code périmé côté serveur : « expiré », rien n'est adopté", async () => {
    const server = fakeAuth();
    const storage = memory({ "o27.session.v1": ANON });
    await openPage(server, storage).account.recover("ada@exemple.test", "https://jeu.test");
    server.expire();

    const api = openPage(server, storage, { search: `?code=${server.lastCode()}` });
    expect(await api.link).toBe("expired");
    expect(storage.getItem("o27.session.v1")).toBe(ANON);
  });

  it("une panne du serveur pendant l'échange : « échec », rien n'est adopté, on peut réessayer", async () => {
    const server = fakeAuth();
    const storage = memory({ "o27.session.v1": ANON });
    await openPage(server, storage).account.recover("ada@exemple.test", "https://jeu.test");
    const broken = ((input: RequestInfo | URL, init?: RequestInit) =>
      typeof input === "string" && input.includes("grant_type=pkce")
        ? Promise.resolve(new Response("{}", { status: 503 }))
        : server.fetchLike(input, init)) as typeof fetch;
    const code = server.lastCode();
    const api = createApi({
      former: false,
      url: "https://serveur.test",
      key: "k",
      fetch: broken,
      storage,
      now: () => START,
      address: { search: `?code=${code}`, hash: "" },
    });
    expect(await api.link).toBe("failed");
    expect(storage.getItem("o27.session.v1")).toBe(ANON);
    expect(await openPage(server, storage, { search: `?code=${code}` }).link).toBe("opened");
  });
});

describe("lier son e-mail, puis ouvrir le lien trop tard", () => {
  // Le lien « lier mon e-mail » lie l'adresse dès qu'il est ouvert ; seul l'échange qui suit
  // a une courte durée de vie. L'écran ne doit pas dire « expiré » quand l'e-mail est lié.
  async function linkThenExpire(options: { confirmed: string | null; recover?: boolean }) {
    const server = fakeAuth();
    const storage = memory({ "o27.session.v1": ANON });
    const first = openPage(server, storage);
    const sent =
      options.recover === true
        ? await first.account.recover("Ada@Exemple.test", "https://jeu.test")
        : await first.account.linkEmail("Ada@Exemple.test", "https://jeu.test");
    expect(sent).toBe("sent");
    server.expire();
    if (options.confirmed !== null) server.confirmEmail(options.confirmed);
    const back = openPage(server, storage, { search: `?code=${server.lastCode()}` });
    return { server, storage, arrival: await back.link, api: back };
  }

  it("le compte de l'appareil porte maintenant l'e-mail demandé : « lié »", async () => {
    const { server, storage, arrival, api } = await linkThenExpire({
      confirmed: "ada@exemple.test",
    });
    expect(arrival).toBe("linked");
    // Seule la session déjà présente sur l'appareil est lue ; aucune n'est adoptée.
    expect(server.lookups().map((call) => call.token)).toEqual(["anon"]);
    expect(storage.getItem("o27.session.v1")).toBe(ANON);
    expect(storage.getItem("o27.session.precedente")).toBeNull();
    await api.fetchState();
    expect(server.transfers()).toEqual([]);
  });

  it("le compte de l'appareil n'a pas cet e-mail : « expiré »", async () => {
    const { arrival, storage } = await linkThenExpire({ confirmed: null });
    expect(arrival).toBe("expired");
    expect(storage.getItem("o27.session.v1")).toBe(ANON);
    const other = await linkThenExpire({ confirmed: "bob@exemple.test" });
    expect(other.arrival).toBe("expired");
  });

  it("retrouver sa partie, puis trop tard : « expiré », jamais « lié »", async () => {
    const { arrival, storage } = await linkThenExpire({
      confirmed: "ada@exemple.test",
      recover: true,
    });
    expect(arrival).toBe("expired");
    expect(storage.getItem("o27.session.v1")).toBe(ANON);
  });

  it("un code venu d'ailleurs reste « pas demandé ici », même si le compte a cet e-mail", async () => {
    const server = fakeAuth();
    const storage = memory({ "o27.session.v1": ANON });
    await openPage(server, storage).account.linkEmail("ada@exemple.test", "https://jeu.test");
    server.confirmEmail("ada@exemple.test");
    const code = await server.foreignCode();

    const api = openPage(server, storage, { search: `?code=${code}` });
    expect(await api.link).toBe("notHere");
    expect(storage.getItem("o27.session.v1")).toBe(ANON);
    await api.fetchState();
    expect(server.transfers()).toEqual([]);
  });

  it("le secret ne garde pas l'e-mail en clair", async () => {
    const server = fakeAuth();
    const storage = memory({ "o27.session.v1": ANON });
    await openPage(server, storage).account.linkEmail("ada@exemple.test", "https://jeu.test");
    expect(storage.getItem("o27.lien.v1")).not.toContain("ada");
  });
});

describe("ce que l'appareil garde d'une demande de lien (C-09)", () => {
  async function asked(purpose: "link" | "recover") {
    const server = fakeAuth();
    const storage = memory({ "o27.session.v1": ANON });
    const api = openPage(server, storage);
    if (purpose === "link") await api.account.linkEmail("ada@exemple.test", "https://jeu.test");
    else await api.account.recover("ada@exemple.test", "https://jeu.test");
    return { server, storage };
  }

  it("« retrouver ma partie » ne garde aucune empreinte de l'e-mail ; « lier » la garde", async () => {
    const recover = await asked("recover");
    expect(recover.storage.getItem("o27.lien.v1")).not.toContain("emailHash");
    const link = await asked("link");
    expect(link.storage.getItem("o27.lien.v1")).toContain("emailHash");
  });

  it("supprimer son compte efface la demande de lien", async () => {
    const { server, storage } = await asked("link");
    expect(await openPage(server, storage).community.deleteAccount()).toBe(true);
    expect(storage.getItem("o27.lien.v1") ?? "").toBe("");
  });

  it("commencer une nouvelle partie efface la demande de lien", async () => {
    const { server, storage } = await asked("link");
    openPage(server, storage).session.startOver();
    expect(storage.getItem("o27.lien.v1") ?? "").toBe("");
  });

  it("un secret périmé est effacé au retour d'un lien", async () => {
    const { server, storage } = await asked("link");
    const late = START + LINK_LIFETIME_MS + 1;
    const api = openPage(server, storage, { now: late, search: `?code=${server.lastCode()}` });
    expect(await api.link).toBe("expired");
    expect(storage.getItem("o27.lien.v1") ?? "").toBe("");
  });

  it("un secret périmé est effacé au chargement suivant, même sans lien", async () => {
    const { server, storage } = await asked("link");
    const late = START + LINK_LIFETIME_MS + 1;
    await openPage(server, storage, { now: late }).fetchState();
    expect(storage.getItem("o27.lien.v1") ?? "").toBe("");
  });

  it("un stockage refusé n'empêche pas le jeu de s'ouvrir : l'échec est dit", () => {
    const refused = {
      getItem: (): string | null => {
        throw new Error("stockage bloqué");
      },
      setItem: () => {
        throw new Error("stockage bloqué");
      },
    };
    expect(dropStaleLink(refused, START)).toBe(false);
    expect(dropStaleLink(memory({ "o27.lien.v1": "{abîmé" }), START)).toBe(true);
  });

  it("un secret encore valable reste au chargement suivant", async () => {
    const { server, storage } = await asked("link");
    await openPage(server, storage, { now: START + 1000 }).fetchState();
    expect(storage.getItem("o27.lien.v1")).toContain("verifier");
  });
});

describe("les deux demandes de lien passent par le flux protégé", () => {
  it("lier son e-mail, retrouver sa partie, ouvrir une partie déjà liée : tous ouvrent ici", async () => {
    const server = fakeAuth();
    const ask = [
      (api: ReturnType<typeof openPage>) =>
        api.account.linkEmail("ada@exemple.test", "https://jeu.test"),
      (api: ReturnType<typeof openPage>) =>
        api.account.recover("ada@exemple.test", "https://jeu.test"),
      (api: ReturnType<typeof openPage>) => {
        server.takeEmail();
        return api.account.linkEmail("ada@exemple.test", "https://jeu.test");
      },
    ];
    for (const request of ask) {
      const storage = memory({ "o27.session.v1": ANON });
      expect(await request(openPage(server, storage))).toBe("sent");
      const back = openPage(server, storage, { search: `?code=${server.lastCode()}` });
      expect(await back.link).toBe("opened");
    }
    const requests = server
      .linkRequests()
      .filter((call) => call.method === "PUT" || call.path.startsWith("/auth/v1/otp"));
    expect(requests.map((call) => call.path.replace(/\?.*$/, ""))).toEqual([
      "/auth/v1/user",
      "/auth/v1/otp",
      "/auth/v1/user",
      "/auth/v1/otp",
    ]);
    for (const call of requests.filter((each) => each.path.startsWith("/auth/v1/otp"))) {
      expect(call.body).toMatchObject({ create_user: false, code_challenge_method: "s256" });
    }
  });

  it("sans pouvoir garder son secret, l'appareil n'envoie aucune demande", async () => {
    const server = fakeAuth();
    const storage = {
      getItem: () => ANON,
      setItem: (key: string) => {
        if (key === "o27.lien.v1") throw new Error("stockage plein");
      },
    };
    const api = createApi({
      former: false,
      url: "https://serveur.test",
      key: "k",
      fetch: server.fetchLike,
      storage,
      now: () => START,
    });
    await expect(api.account.recover("ada@exemple.test", "https://jeu.test")).rejects.toThrow();
    expect(server.linkRequests()).toEqual([]);
  });
});

describe("le secret et son empreinte", () => {
  it("l'empreinte est le SHA-256 du secret, en base64url sans remplissage (RFC 7636, annexe B)", async () => {
    expect(await challengeOf("dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk")).toBe(
      "E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM",
    );
  });

  it("l'adresse dit si elle revient d'un lien, et si elle porte un code", () => {
    const code = { search: "?code=CODE-1", hash: "" };
    expect([isLinkReturn(code), bringsCode(code)]).toEqual([true, true]);
    const forged = { search: "", hash: "#access_token=pirate&refresh_token=Rpirate" };
    expect([isLinkReturn(forged), bringsCode(forged)]).toEqual([true, false]);
    const failed = { search: "?error_code=otp_expired", hash: "" };
    expect([isLinkReturn(failed), bringsCode(failed)]).toEqual([true, false]);
    const plain = { search: "?s=discord", hash: "" };
    expect([isLinkReturn(plain), bringsCode(plain)]).toEqual([false, false]);
  });

  it("un secret abîmé sur l'appareil vaut « aucune demande »", async () => {
    const server = fakeAuth();
    const storage = memory({ "o27.session.v1": ANON, "o27.lien.v1": "{abîmé" });
    const api = openPage(server, storage, { search: "?code=CODE-1" });
    expect(await api.link).toBe("notHere");
    expect(server.exchanges()).toEqual([]);
  });
});

describe("retrouver sa partie avec un e-mail lié à aucune partie", () => {
  it("le joueur apprend qu'aucune partie n'est liée à cette adresse, pas « réessayez plus tard »", async () => {
    const server = fakeAuth();
    server.forgetAccounts();
    const api = openPage(server, memory({ "o27.session.v1": ANON }));
    expect(await api.account.recover("ada@exemple.test", "https://jeu.test")).toBe("unlinked");
  });

  it("un autre refus du service reste une panne, pas « aucune partie liée »", async () => {
    const server = fakeAuth();
    server.refuseOtp();
    const api = openPage(server, memory({ "o27.session.v1": ANON }));
    expect(await api.account.recover("ada@exemple.test", "https://jeu.test")).toBe("failed");
  });

  it("quand l'adresse a une partie, le lien part comme avant", async () => {
    const server = fakeAuth();
    const api = openPage(server, memory({ "o27.session.v1": ANON }));
    expect(await api.account.recover("ada@exemple.test", "https://jeu.test")).toBe("sent");
  });
});
