/**
 * Vues enregistrées (analyse, 3.4 et 5.6) : stockées par compte HA avec
 * frontend/get_user_data et frontend/set_user_data, repli sur localStorage.
 */
import type { Connexion, Horloge } from "../api/connexion.ts";
import { HORLOGE_REELLE } from "../api/connexion.ts";
import { codeErreur } from "../api/erreurs.ts";
import { textes } from "../textes.ts";
import type { Filtres } from "./filtres.ts";
import { lireFiltres, nettoyerFiltres, normaliserFiltres } from "./filtres.ts";
import type { EtatTableau } from "./tableau.ts";
import type { Regroupement, TypeVue, Vue } from "./vues.ts";

export const CLE_VUES = "kanban_familial_vues";
export const VERSION_VUES = 1;
export const MAX_VUES = 20;
export const NOM_MAX = 40;
/** Délai de lecture des vues : au-delà, la liste reste « non lue ». */
export const DELAI_LECTURE_VUES = 10_000;

/** Lecture des vues restée sans réponse dans le délai. */
const EXPIRATION = Symbol("expiration");

export interface VueEnregistree {
  id: string;
  nom: string;
  type: TypeVue;
  projets: string[] | null;
  membres: string[] | null;
  groupe: string | null;
  regroupement: Regroupement;
  epinglee: boolean;
  /** P3-l : autres critères (inconnus de la 1.8.1, qui les ignore) ; absent : aucun. */
  filtres?: Filtres;
}

const TYPES: readonly TypeVue[] = ["globale", "projet", "personne"];
const REGROUPEMENTS: readonly Regroupement[] = ["aucun", "projet", "personne"];

const listeIds = (v: unknown): v is string[] | null =>
  v === null || (Array.isArray(v) && v.every((x) => typeof x === "string"));

/** Une vue lue est-elle valide ? Les données illisibles sont ignorées une par une. */
export function lireVue(v: unknown): VueEnregistree | null {
  if (!v || typeof v !== "object") return null;
  const o = v as Record<string, unknown>;
  if (
    typeof o.id !== "string" ||
    !o.id ||
    typeof o.nom !== "string" ||
    o.nom.trim().length === 0 ||
    o.nom.length > NOM_MAX ||
    !TYPES.includes(o.type as TypeVue) ||
    !REGROUPEMENTS.includes(o.regroupement as Regroupement) ||
    !listeIds(o.projets) ||
    !listeIds(o.membres) ||
    !(o.groupe === null || typeof o.groupe === "string") ||
    typeof o.epinglee !== "boolean"
  ) {
    return null;
  }
  // P3-l : un filtre illisible est ignoré, jamais la vue.
  const filtres = lireFiltres(o.filtres, o.type as TypeVue);
  return {
    id: o.id,
    nom: o.nom,
    type: o.type as TypeVue,
    projets: o.projets,
    membres: o.membres,
    groupe: o.groupe,
    regroupement: o.regroupement as Regroupement,
    epinglee: o.epinglee,
    ...(filtres ? { filtres } : {}),
  };
}

/** Lit la valeur stockée ({version: 1, vues: [...]}) ; version inconnue : rien. */
export function lireDonnees(valeur: unknown): VueEnregistree[] {
  if (!valeur || typeof valeur !== "object") return [];
  const o = valeur as { version?: unknown; vues?: unknown };
  if (o.version !== VERSION_VUES || !Array.isArray(o.vues)) return [];
  const vues: VueEnregistree[] = [];
  for (const v of o.vues) {
    const lue = lireVue(v);
    if (lue && !vues.some((x) => x.id === lue.id)) vues.push(lue);
    if (vues.length >= MAX_VUES) break;
  }
  return vues;
}

export function ecrireDonnees(vues: readonly VueEnregistree[]): {
  version: number;
  vues: VueEnregistree[];
} {
  return { version: VERSION_VUES, vues: [...vues] };
}

/** Message d'erreur du nom, ou null s'il convient (CL23). */
export function verifierNouvelleVue(nom: string, vues: readonly VueEnregistree[]): string | null {
  if (vues.length >= MAX_VUES) return textes.vues.tropDeVues;
  const propre = nom.trim();
  if (!propre) return textes.vues.nomVide;
  if (propre.length > NOM_MAX) return textes.vues.nomLong;
  return null;
}

function nouvelId(): string {
  try {
    if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
      return crypto.randomUUID();
    }
  } catch {
    // repli ci-dessous
  }
  return `vue-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export function creerVue(nom: string, vue: Vue): VueEnregistree {
  const filtres = normaliserFiltres(vue.filtres ?? {});
  return {
    id: nouvelId(),
    nom: nom.trim(),
    type: vue.type,
    projets: vue.projets ? [...vue.projets] : null,
    membres: vue.membres ? [...vue.membres] : null,
    groupe: vue.groupe,
    regroupement: vue.regroupement,
    epinglee: false,
    ...(filtres ? { filtres } : {}),
  };
}

/**
 * P2-a : une vue qui vise un membre ou un groupe archivé est masquée du menu ;
 * elle revient quand il est réactivé.
 */
export function vueVisible(v: VueEnregistree, etat: EtatTableau): boolean {
  if (v.membres?.some((id) => etat.membres.get(id)?.archive)) return false;
  if (v.filtres?.groupes?.some((id) => etat.groupes.get(id)?.archive)) return false;
  return !(v.groupe && etat.groupes.get(v.groupe)?.archive);
}

/** Vue à ouvrir : les références disparues sont retirées ; vide = tous. */
export function ouvrirVue(v: VueEnregistree, etat: EtatTableau): Vue {
  const projets = v.projets?.filter((id) => etat.projets.has(id)) ?? null;
  const membres = v.membres?.filter((id) => etat.membres.has(id)) ?? null;
  const groupe = v.groupe && etat.groupes.has(v.groupe) ? v.groupe : null;
  const vue: Vue = {
    type: v.type,
    projets: projets && projets.length ? projets : null,
    membres: membres && membres.length ? membres : null,
    groupe,
    regroupement: v.regroupement,
    recherche: "",
    ...(v.filtres ? { filtres: v.filtres } : {}),
  };
  return nettoyerFiltres(vue, etat);
}

/**
 * Lecture et écriture des vues : user_data de HA, ou localStorage en repli
 * quand HA ne connaît pas la commande (unknown_command). Une erreur
 * passagère (coupure, erreur du serveur) ne bascule pas en local : la liste
 * reste « non lue » et aucune écriture ne part, pour ne pas écraser les vues
 * du serveur avec une liste incomplète. Une lecture restée sans réponse au
 * bout de DELAI_LECTURE_VUES est traitée de même : les écritures n'attendent
 * pas sans fin, et la réponse tardive est ignorée.
 */
export class StockageVues {
  private _local = false;
  private _charge = false;

  constructor(
    private readonly connexion: Connexion | null,
    private readonly stockageLocal: Pick<Storage, "getItem" | "setItem"> | null,
    private readonly horloge: Horloge = HORLOGE_REELLE,
    private readonly delai: number = DELAI_LECTURE_VUES,
  ) {}

  /** Vrai si les vues passent par localStorage (user_data indisponible). */
  get local(): boolean {
    return this._local;
  }

  /** Vrai une fois la liste lue (serveur ou localStorage). */
  get charge(): boolean {
    return this._charge;
  }

  /** Liste lue, ou null si la lecture a échoué de façon passagère. */
  async charger(): Promise<VueEnregistree[] | null> {
    if (this.connexion) {
      let poignee: unknown = null;
      try {
        const expiration = new Promise<typeof EXPIRATION>((resoudre) => {
          poignee = this.horloge.setTimeout(() => resoudre(EXPIRATION), this.delai);
        });
        const r = await Promise.race([
          this.connexion.sendMessagePromise<{ value?: unknown }>({
            type: "frontend/get_user_data",
            key: CLE_VUES,
          }),
          expiration,
        ]);
        if (r === EXPIRATION) {
          console.warn("Kanban familial : vues non lues (délai dépassé)");
          return null;
        }
        this._local = false;
        this._charge = true;
        return lireDonnees(r?.value);
      } catch (erreur) {
        if (codeErreur(erreur) !== "unknown_command") {
          console.warn("Kanban familial : vues non lues", erreur);
          return null;
        }
        console.warn("Kanban familial : vues lues dans localStorage", erreur);
      } finally {
        if (poignee !== null) this.horloge.clearTimeout(poignee);
      }
    }
    this._local = true;
    this._charge = true;
    return this._chargerLocal();
  }

  /** Renvoie faux si l'écriture a échoué (« Vue non enregistrée. »). */
  async enregistrer(vues: readonly VueEnregistree[]): Promise<boolean> {
    if (!this._charge) return false;
    const valeur = ecrireDonnees(vues);
    if (!this._local && this.connexion) {
      try {
        await this.connexion.sendMessagePromise({
          type: "frontend/set_user_data",
          key: CLE_VUES,
          value: valeur,
        });
        return true;
      } catch (erreur) {
        console.warn("Kanban familial : vues non enregistrées", erreur);
        return false;
      }
    }
    try {
      if (!this.stockageLocal) return false;
      this.stockageLocal.setItem(CLE_VUES, JSON.stringify(valeur));
      return true;
    } catch {
      return false;
    }
  }

  private _chargerLocal(): VueEnregistree[] {
    try {
      const brut = this.stockageLocal?.getItem(CLE_VUES);
      return brut ? lireDonnees(JSON.parse(brut)) : [];
    } catch {
      return [];
    }
  }
}
