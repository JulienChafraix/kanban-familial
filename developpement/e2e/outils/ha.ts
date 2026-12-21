/**
 * Mise en route d'une Home Assistant jetable, sans interface (lot P4,
 * analyse 3.2.2), et outils pour lui parler (REST et WebSocket).
 *
 * Le globalSetup de Playwright (ce fichier, export par défaut) :
 * 1. passe l'assistant de démarrage par l'API (compte de Claire, admin) ;
 * 2. crée les comptes de Marc (non admin), de la tablette et d'un invité ;
 * 3. obtient les jetons de chaque compte (flux de connexion) et un jeton
 *    longue durée pour Claire ;
 * 4. les écrit dans .auth/comptes.json (ignoré par git, jamais commité).
 *
 * Une seconde commande sur la même instance (captures du guide) reprend ces
 * comptes, avec des jetons rafraîchis.
 *
 * Aucune dépendance : fetch et WebSocket de Node 26. Les mots de passe sont
 * tirés au hasard à chaque exécution ; rien ne sort du runner. Dans GitHub
 * Actions, chaque secret est masqué dans le journal dès sa création. Après
 * les tests, e2e.yml révoque tous les jetons (outils/revoquer.ts) et purge
 * les traces qui en contiennent (outils/purge_secrets.py).
 */
import { randomBytes } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

export const HA_URL = (process.env.HA_URL ?? "http://localhost:8123").replace(/\/$/, "");
export const CLIENT_ID = `${HA_URL}/`;
const REDIRECT_URI = `${HA_URL}/?auth_callback=1`;
const ICI = dirname(fileURLToPath(import.meta.url));
export const FICHIER_COMPTES = join(ICI, "..", ".auth", "comptes.json");

export type NomCompte = "claire" | "marc" | "tablette" | "invite";

export interface Jetons {
  access_token: string;
  refresh_token: string;
  expires_in: number;
  token_type: string;
}

export interface Compte {
  nom: string;
  identifiant: string;
  utilisateur_id: string;
  jetons: Jetons;
  /** Jetons d'accès remplacés par un rafraîchissement (purge des traces). */
  anciens_jetons?: string[];
  /**
   * Mot de passe (vidéos seulement : Claire, pour connecter l'app Companion
   * de l'émulateur Android). Purgé des artefacts comme les jetons.
   */
  mot_de_passe?: string;
}

export interface Comptes {
  comptes: Record<NomCompte, Compte>;
  /** Jeton longue durée de Claire (préparation des données, vérifications). */
  longue_duree: string;
  version_ha: string;
}

// Lot P4-c : les comptes portent leur nom dans la langue de la HA (les
// modes opératoires en anglais montrent la liste des comptes).
const ANGLAIS = process.env.HA_LANGUE === "en";
const NOMS: Record<Exclude<NomCompte, "claire">, { nom: string; identifiant: string }> = {
  marc: { nom: "Marc", identifiant: "marc" },
  tablette: { nom: ANGLAIS ? "Tablet" : "Tablette", identifiant: "tablette" },
  invite: { nom: ANGLAIS ? "Guest" : "Invité", identifiant: "invite" },
};

/** Masque des valeurs dans le journal de GitHub Actions (sans effet ailleurs). */
export function masquer(...valeurs: string[]): void {
  if (process.env.GITHUB_ACTIONS !== "true") return;
  for (const valeur of valeurs) console.log(`::add-mask::${valeur}`);
}

function motDePasse(): string {
  const mdp = randomBytes(18).toString("base64url");
  masquer(mdp);
  return mdp;
}

async function json<T>(reponse: Response, quoi: string): Promise<T> {
  const texte = await reponse.text();
  if (!reponse.ok) throw new Error(`${quoi} : HTTP ${reponse.status} ${texte.slice(0, 300)}`);
  return (texte ? JSON.parse(texte) : null) as T;
}

/** Appel REST de HA, avec un jeton (Bearer) si fourni. */
export async function rest<T = unknown>(
  chemin: string,
  options: { methode?: string; jeton?: string; corps?: unknown } = {},
): Promise<T> {
  const reponse = await fetch(`${HA_URL}${chemin}`, {
    method: options.methode ?? (options.corps === undefined ? "GET" : "POST"),
    headers: {
      ...(options.jeton ? { Authorization: `Bearer ${options.jeton}` } : {}),
      ...(options.corps === undefined ? {} : { "Content-Type": "application/json" }),
    },
    body: options.corps === undefined ? undefined : JSON.stringify(options.corps),
  });
  return json<T>(reponse, `${options.methode ?? "GET"} ${chemin}`);
}

/** Statut HTTP seul (pour vérifier qu'une ressource existe). */
export async function statut(chemin: string, jeton?: string): Promise<number> {
  const reponse = await fetch(`${HA_URL}${chemin}`, {
    headers: jeton ? { Authorization: `Bearer ${jeton}` } : {},
  });
  await reponse.arrayBuffer();
  return reponse.status;
}

async function jetonsDepuisCode(code: string): Promise<Jetons> {
  const reponse = await fetch(`${HA_URL}/auth/token`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "authorization_code", code, client_id: CLIENT_ID }),
  });
  const jetons = await json<Jetons>(reponse, "POST /auth/token");
  masquer(jetons.access_token, jetons.refresh_token);
  return jetons;
}

/** Connexion par le flux de connexion de HA (fournisseur homeassistant). */
export async function connecter(identifiant: string, mdp: string): Promise<Jetons> {
  const flux = await rest<{ flow_id: string }>("/auth/login_flow", {
    corps: { client_id: CLIENT_ID, handler: ["homeassistant", null], redirect_uri: REDIRECT_URI },
  });
  const fin = await rest<{ type: string; result?: string }>(`/auth/login_flow/${flux.flow_id}`, {
    corps: { client_id: CLIENT_ID, username: identifiant, password: mdp },
  });
  if (fin.type !== "create_entry" || !fin.result) {
    throw new Error(`connexion de ${identifiant} refusée : ${JSON.stringify(fin)}`);
  }
  return jetonsDepuisCode(fin.result);
}

interface ErreurWS {
  code: string;
  message: string;
}

/** Client WebSocket minimal de HA (une connexion authentifiée). */
export class ClientHA {
  private suivant = 1;
  private readonly attentes = new Map<
    number,
    { ok: (v: unknown) => void; ko: (e: ErreurWS) => void }
  >();
  private readonly ecouteurs = new Map<number, (evenement: unknown) => void>();
  private readonly ws: WebSocket;

  private constructor(ws: WebSocket) {
    this.ws = ws;
    ws.addEventListener("message", (e) => {
      const message = JSON.parse(String(e.data)) as {
        id?: number;
        type: string;
        success?: boolean;
        result?: unknown;
        error?: ErreurWS;
        event?: unknown;
      };
      if (message.type === "event" && message.id !== undefined) {
        this.ecouteurs.get(message.id)?.(message.event);
        return;
      }
      if (message.type !== "result" || message.id === undefined) return;
      const attente = this.attentes.get(message.id);
      if (!attente) return;
      this.attentes.delete(message.id);
      if (message.success) attente.ok(message.result);
      else attente.ko(message.error ?? { code: "inconnu", message: "" });
    });
  }

  static async ouvrir(jeton: string): Promise<ClientHA> {
    const ws = new WebSocket(`${HA_URL.replace(/^http/, "ws")}/api/websocket`);
    await new Promise<void>((resolve, reject) => {
      const delai = setTimeout(() => reject(new Error("WebSocket : délai dépassé")), 15000);
      ws.addEventListener("error", () => reject(new Error("WebSocket : erreur")));
      ws.addEventListener("message", function auth(e) {
        const message = JSON.parse(String(e.data)) as { type: string };
        if (message.type === "auth_required") {
          ws.send(JSON.stringify({ type: "auth", access_token: jeton }));
        } else if (message.type === "auth_ok") {
          clearTimeout(delai);
          ws.removeEventListener("message", auth);
          resolve();
        } else if (message.type === "auth_invalid") {
          clearTimeout(delai);
          reject(new Error("WebSocket : jeton refusé"));
        }
      });
    });
    return new ClientHA(ws);
  }

  /** Envoie une commande ; rejette avec {code, message} en cas d'erreur. */
  envoyer<T = unknown>(type: string, champs: Record<string, unknown> = {}): Promise<T> {
    const id = this.suivant++;
    return new Promise<T>((ok, ko) => {
      this.attentes.set(id, { ok: ok as (v: unknown) => void, ko });
      this.ws.send(JSON.stringify({ id, type, ...champs }));
    });
  }

  /** Abonnement : chaque événement reçu est passé à ``surEvenement``. */
  async abonner(
    type: string,
    surEvenement: (evenement: unknown) => void,
    champs: Record<string, unknown> = {},
  ): Promise<void> {
    const id = this.suivant;
    this.ecouteurs.set(id, surEvenement);
    await this.envoyer(type, champs);
  }

  fermer(): void {
    this.ws.close();
  }
}

/** Lit les comptes écrits par le globalSetup. */
export function lireComptes(): Comptes {
  return JSON.parse(readFileSync(FICHIER_COMPTES, "utf-8")) as Comptes;
}

/** Ouvre un client WebSocket avec le jeton longue durée de Claire. */
export async function clientClaire(): Promise<ClientHA> {
  return ClientHA.ouvrir(lireComptes().longue_duree);
}

/** Attend qu'une condition asynchrone soit vraie (sondage). */
export async function attendre<T>(
  quoi: string,
  lire: () => Promise<T>,
  ok: (valeur: T) => boolean,
  delai = 20000,
): Promise<T> {
  const fin = Date.now() + delai;
  let derniere: T | undefined;
  while (Date.now() < fin) {
    try {
      derniere = await lire();
      if (ok(derniere)) return derniere;
    } catch {
      // Pas encore prêt : on réessaie.
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error(`${quoi} : délai dépassé (dernière valeur ${JSON.stringify(derniere)})`);
}

/** Nouveaux jetons d'accès pour les comptes déjà créés (jeton de rafraîchissement). */
async function rafraichirComptes(): Promise<void> {
  const contenu = lireComptes();
  for (const compte of Object.values(contenu.comptes)) {
    const reponse = await fetch(`${HA_URL}/auth/token`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        grant_type: "refresh_token",
        refresh_token: compte.jetons.refresh_token,
        client_id: CLIENT_ID,
      }),
    });
    const frais = await json<Omit<Jetons, "refresh_token">>(reponse, "POST /auth/token (rafraîchissement)");
    masquer(frais.access_token);
    // L'ancien jeton d'accès peut être dans les traces du parcours : on le
    // garde pour la purge.
    compte.anciens_jetons = [...(compte.anciens_jetons ?? []), compte.jetons.access_token];
    compte.jetons = { ...compte.jetons, ...frais };
  }
  writeFileSync(FICHIER_COMPTES, JSON.stringify(contenu, null, 2), { mode: 0o600 });
}

/** globalSetup : assistant de démarrage, comptes et jetons. */
export default async function miseEnRoute(): Promise<void> {
  await attendre("HA démarrée", () => statut("/api/onboarding"), (s) => s === 200, 180000);
  const etapes = await rest<{ step: string; done: boolean }[]>("/api/onboarding");
  if (etapes.every((e) => e.done)) {
    // Seconde commande sur la même instance (captures du guide, après le
    // parcours) : on reprend les comptes déjà créés, jetons rafraîchis.
    if (existsSync(FICHIER_COMPTES)) {
      await rafraichirComptes();
      return;
    }
    throw new Error("L'assistant de démarrage est déjà passé : il faut une HA neuve.");
  }

  // 1. Compte de Claire : administrateur, avec sa personne (person.claire).
  const mdpClaire = motDePasse();
  const { auth_code } = await rest<{ auth_code: string }>("/api/onboarding/users", {
    corps: {
      client_id: CLIENT_ID,
      name: "Claire",
      username: "claire",
      password: mdpClaire,
      // Lot P4-b : la langue de la vidéo (HA_LANGUE), le français sinon.
      language: process.env.HA_LANGUE ?? "fr",
    },
  });
  const jetonsClaire = await jetonsDepuisCode(auth_code);
  const bearer = jetonsClaire.access_token;
  await rest("/api/onboarding/core_config", { jeton: bearer, corps: {} });
  await rest("/api/onboarding/analytics", { jeton: bearer, corps: {} });
  await rest("/api/onboarding/integration", {
    jeton: bearer,
    corps: { client_id: CLIENT_ID, redirect_uri: REDIRECT_URI },
  });

  // 2. Les autres comptes, non administrateurs.
  const ws = await ClientHA.ouvrir(bearer);
  const longue_duree = await ws.envoyer<string>("auth/long_lived_access_token", {
    client_name: "Bout en bout",
    lifespan: 1,
  });
  masquer(longue_duree);
  const moi = await ws.envoyer<{ id: string }>("auth/current_user");
  const comptes: Partial<Record<NomCompte, Compte>> = {
    claire: {
      nom: "Claire",
      identifiant: "claire",
      utilisateur_id: moi.id,
      jetons: jetonsClaire,
      // Lot P4-b (complément du 11/12/2026) : l'app de l'émulateur se
      // connecte avec le compte de Claire.
      ...(process.env.VIDEO_LANGUE ? { mot_de_passe: mdpClaire } : {}),
    },
  };
  for (const [cle, { nom, identifiant }] of Object.entries(NOMS) as [
    Exclude<NomCompte, "claire">,
    { nom: string; identifiant: string },
  ][]) {
    const mdp = motDePasse();
    const { user } = await ws.envoyer<{ user: { id: string } }>("config/auth/create", {
      name: nom,
      group_ids: ["system-users"],
      local_only: false,
    });
    await ws.envoyer("config/auth_provider/homeassistant/create", {
      user_id: user.id,
      username: identifiant,
      password: mdp,
    });
    comptes[cle] = { nom, identifiant, utilisateur_id: user.id, jetons: await connecter(identifiant, mdp) };
  }
  const config = await ws.envoyer<{ version: string }>("get_config");
  ws.fermer();

  mkdirSync(dirname(FICHIER_COMPTES), { recursive: true });
  const contenu: Comptes = {
    comptes: comptes as Record<NomCompte, Compte>,
    longue_duree,
    version_ha: config.version,
  };
  writeFileSync(FICHIER_COMPTES, JSON.stringify(contenu, null, 2), { mode: 0o600 });
}

/** Options du serveur MCP de HA (libellés anglais de son écran entre parenthèses). */
export interface OptionsMcp {
  /** « Expose all AI tools » */
  all_llm_apis: boolean;
  /** « AI tools » */
  llm_hass_api: string[];
  /** « Require an administrator account » */
  require_admin: boolean;
  /** « Read-only » */
  read_only: boolean;
}

/**
 * Lot P3-n : ajoute le serveur MCP de HA (intégration « Model Context
 * Protocol ») s'il n'existe pas, puis règle ses options par l'API, avec le
 * jeton longue durée de Claire (administratrice). Par défaut : le seul
 * Kanban, sans exiger d'administrateur (pour Marc), en lecture et écriture.
 */
export async function brancherServeurMcp(options: Partial<OptionsMcp> = {}): Promise<string> {
  const { longue_duree } = lireComptes();
  const jeton = longue_duree;
  let entrees = await rest<{ entry_id: string; state: string }[]>(
    "/api/config/config_entries/entry?domain=mcp_server",
    { jeton },
  );
  if (!entrees.length) {
    const flux = await rest<{ flow_id: string; type: string }>("/api/config/config_entries/flow", {
      jeton,
      corps: { handler: "mcp_server" },
    });
    if (flux.type === "form") await rest(`/api/config/config_entries/flow/${flux.flow_id}`, { jeton, corps: {} });
    entrees = await attendre(
      "serveur MCP chargé",
      () => rest<{ entry_id: string; state: string }[]>("/api/config/config_entries/entry?domain=mcp_server", { jeton }),
      (l) => l.length === 1 && l[0].state === "loaded",
    );
  }
  const entree = entrees[0].entry_id;
  const flux = await rest<{ flow_id: string }>("/api/config/config_entries/options/flow", {
    jeton,
    corps: { handler: entree },
  });
  await rest(`/api/config/config_entries/options/flow/${flux.flow_id}`, {
    jeton,
    corps: {
      all_llm_apis: false,
      llm_hass_api: ["kanban_familial"],
      require_admin: false,
      read_only: false,
      ...options,
    },
  });
  await attendre(
    "serveur MCP rechargé",
    () => rest<{ entry_id: string; state: string }[]>("/api/config/config_entries/entry?domain=mcp_server", { jeton }),
    (l) => l.length === 1 && l[0].state === "loaded",
  );
  return entree;
}
