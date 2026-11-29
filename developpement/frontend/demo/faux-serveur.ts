/**
 * Faux serveur de la page de démonstration : il remplace hass.connection et
 * applique en mémoire l'essentiel des règles de P1-b (versions, droits d'un
 * enfant, limite d'en-cours, motif obligatoire), avec des refus que l'on peut
 * provoquer. Les onglets ouverts se synchronisent par BroadcastChannel, pour
 * simuler plusieurs écrans.
 */
import type { Connexion, EvenementConnexion } from "../src/api/connexion.ts";
import type {
  Changement,
  Instantane,
  Membre,
  Moi,
  Reglages,
  Statut,
  Ticket,
} from "../src/api/types.ts";
import type { Acteur } from "../src/etat/droits.ts";
import {
  acteurEffectif,
  limiteAtteinte,
  peutDeplacer,
  peutPrendre,
  peutRendre,
  peutValider,
} from "../src/etat/droits.ts";
import { depuisInstantane } from "../src/etat/tableau.ts";
import {
  CLAIRE,
  groupesDemo,
  LEA,
  membresDemo,
  projetsDemo,
  REGLAGES_DEMO,
  ticketsDemo,
} from "./donnees-demo.ts";

export type ProfilDemo = "parent" | "enfant" | "ecran" | "lecteur" | "admin";
export type ScenarioDemo =
  | ""
  | "refus"
  | "conflit"
  | "limite"
  | "deconnexion"
  | "hors-ligne"
  | "lent";

export function moiDemo(profil: ProfilDemo): Moi {
  switch (profil) {
    case "enfant":
      return { profil: "enfant", membre_id: LEA, ecran_partage: false, administration: false };
    case "ecran":
      return { profil: "ecran", membre_id: null, ecran_partage: true, administration: false };
    case "lecteur":
      return { profil: "lecteur", membre_id: null, ecran_partage: false, administration: false };
    case "admin":
      return { profil: "parent", membre_id: null, ecran_partage: false, administration: true };
    default:
      return { profil: "parent", membre_id: CLAIRE, ecran_partage: false, administration: true };
  }
}

interface ErreurDemo {
  code: string | number;
  message: string;
}

const erreur = (code: string | number, message: string): ErreurDemo => ({ code, message });

const CANAL = "kanban-familial-demo";

export class FauxServeur implements Connexion {
  private tickets: Map<string, Ticket>;
  private readonly membres: Membre[] = membresDemo();
  private readonly reglages: Reglages = { ...REGLAGES_DEMO };
  private abonnes = new Set<(m: unknown) => void>();
  private ecouteurs = new Map<EvenementConnexion, Set<() => void>>();
  private connecte = true;
  private enCours: { rejeter: (e: unknown) => void }[] = [];
  private canal: BroadcastChannel | null = null;
  /** Refus à renvoyer au prochain déplacement (scénarios refus, conflit, limite). */
  private refusSuivant: ErreurDemo | null = null;

  constructor(
    private readonly profil: ProfilDemo,
    private readonly scenario: ScenarioDemo,
  ) {
    this.tickets = new Map(ticketsDemo().map((t) => [t.id, t]));
    if (scenario === "refus") {
      this.refusSuivant = erreur("unauthorized", "Un enfant ne peut déplacer que ses propres tickets.");
    } else if (scenario === "conflit") {
      this.refusSuivant = erreur(
        "version_conflict",
        "Ce ticket a été modifié entre-temps (version 2, vous aviez la 1). Rechargez-le puis recommencez.",
      );
    } else if (scenario === "limite") {
      this.refusSuivant = erreur("limite_en_cours", "Limite atteinte : 3 tickets en cours au maximum.");
    }
    try {
      this.canal = new BroadcastChannel(CANAL);
      this.canal.onmessage = (e: MessageEvent<{ tickets: Ticket[]; supprimes: string[] }>) =>
        this.recevoirAutreEcran(e.data);
    } catch {
      this.canal = null;
    }
    if (scenario === "deconnexion" || scenario === "hors-ligne") {
      setTimeout(() => this.couper(), scenario === "hors-ligne" ? 1000 : 3000);
      if (scenario === "deconnexion") setTimeout(() => this.retablir(), 8000);
    }
  }

  // ------------------------------------------------------------------
  // Connexion simulée

  private couper(): void {
    this.connecte = false;
    for (const c of this.enCours.splice(0)) c.rejeter(erreur(3, "Connection lost"));
    this.abonnes.clear();
    this.declencher("disconnected");
  }

  private retablir(): void {
    this.connecte = true;
    this.declencher("ready");
  }

  private declencher(evenement: EvenementConnexion): void {
    for (const rappel of [...(this.ecouteurs.get(evenement) ?? [])]) rappel();
  }

  addEventListener(evenement: EvenementConnexion, rappel: () => void): void {
    if (!this.ecouteurs.has(evenement)) this.ecouteurs.set(evenement, new Set());
    this.ecouteurs.get(evenement)?.add(rappel);
  }

  removeEventListener(evenement: EvenementConnexion, rappel: () => void): void {
    this.ecouteurs.get(evenement)?.delete(rappel);
  }

  async subscribeMessage<T>(rappel: (message: T) => void, message: object): Promise<() => Promise<void>> {
    const type = (message as { type: string }).type;
    if (!this.connecte) throw erreur(3, "Connection lost");
    if (type !== "kanban_familial/subscribe") throw erreur("unknown_command", "Commande inconnue.");
    const abonne = rappel as (m: unknown) => void;
    this.abonnes.add(abonne);
    // Résultat, puis premier événement (ordre du cœur de HA).
    queueMicrotask(() => abonne({ type: "instantane", ...this.instantane() }));
    return async () => {
      this.abonnes.delete(abonne);
    };
  }

  async sendMessagePromise<T>(message: object): Promise<T> {
    if (!this.connecte) throw erreur(3, "Connection lost");
    const m = message as Record<string, unknown>;
    const delai = this.scenario === "lent" ? 2000 : 150;
    return new Promise<T>((resoudre, rejeter) => {
      const entree = { rejeter };
      this.enCours.push(entree);
      setTimeout(() => {
        const i = this.enCours.indexOf(entree);
        if (i === -1) return; // rejetée par une coupure
        this.enCours.splice(i, 1);
        try {
          resoudre(this.traiter(m) as T);
        } catch (e) {
          rejeter(e);
        }
      }, delai);
    });
  }

  // ------------------------------------------------------------------
  // Données

  private instantane(): Instantane {
    return {
      protocole: 1,
      moi: moiDemo(this.profil),
      reglages: this.reglages,
      membres: this.membres,
      groupes: groupesDemo(this.membres),
      projets: projetsDemo(),
      tickets: [...this.tickets.values()].filter((t) => !t.archive_le),
    };
  }

  private publier(tickets: Ticket[], action: "modifie" | "archive" = "modifie"): void {
    const changements: Changement[] = tickets.map((t) => ({
      collection: "ticket",
      action,
      id: t.id,
      objet: t,
    }));
    for (const abonne of this.abonnes) {
      abonne({ type: "changements", origine: null, changements });
    }
    this.canal?.postMessage({ tickets, supprimes: [] });
  }

  private recevoirAutreEcran(donnees: { tickets: Ticket[] }): void {
    const appliques: Ticket[] = [];
    for (const t of donnees.tickets) {
      const connu = this.tickets.get(t.id);
      if (!connu || connu.version < t.version) {
        this.tickets.set(t.id, t);
        appliques.push(t);
      }
    }
    if (!appliques.length) return;
    for (const abonne of this.abonnes) {
      abonne({
        type: "changements",
        origine: null,
        changements: appliques.map((t) => ({
          collection: "ticket",
          action: t.archive_le ? "archive" : "modifie",
          id: t.id,
          objet: t,
        })),
      });
    }
  }

  private acteur(m: Record<string, unknown>): Acteur {
    const moi = moiDemo(this.profil);
    const auNomDe = typeof m.au_nom_de === "string" ? m.au_nom_de : null;
    if (auNomDe) {
      if (moi.profil !== "ecran") {
        throw erreur("unauthorized", "Seul un écran partagé peut agir au nom d'un enfant.");
      }
      const membre = this.membres.find((x) => x.id === auNomDe);
      if (!membre) throw erreur("not_found", `membre introuvable : ${auNomDe}`);
      if (membre.role !== "enfant") throw erreur("unauthorized", "On n'agit qu'au nom d'un enfant.");
    } else if (moi.profil === "ecran") {
      throw erreur("unauthorized", "Écran partagé : choisissez d'abord l'enfant.");
    }
    return acteurEffectif(moi, auNomDe);
  }

  private cible(m: Record<string, unknown>): Ticket {
    const t = this.tickets.get(String(m.ticket_id));
    if (!t || t.archive_le) throw erreur("not_found", `ticket introuvable : ${String(m.ticket_id)}`);
    if (m.version !== t.version) {
      throw erreur(
        "version_conflict",
        `Ce ticket a été modifié entre-temps (version ${t.version}, vous aviez la ${String(m.version)}). Rechargez-le puis recommencez.`,
      );
    }
    return t;
  }

  private finDeColonne(statut: Statut, sauf: string): number {
    const ordres = [...this.tickets.values()]
      .filter((t) => t.statut === statut && t.id !== sauf && !t.archive_le)
      .map((t) => t.ordre);
    return ordres.length ? Math.max(...ordres) + 1 : 1;
  }

  private ecrire(avant: Ticket, champs: Partial<Ticket>): Ticket {
    const apres: Ticket = {
      ...avant,
      ...champs,
      version: avant.version + 1,
      maj_le: new Date().toISOString(),
    };
    this.tickets.set(apres.id, apres);
    return apres;
  }

  private traiter(m: Record<string, unknown>): unknown {
    const type = String(m.type);
    if (type === "frontend/get_user_data") {
      const brut = localStorage.getItem(`kanban-demo-${this.profil}-${String(m.key)}`);
      return { value: brut ? JSON.parse(brut) : null };
    }
    if (type === "frontend/set_user_data") {
      localStorage.setItem(`kanban-demo-${this.profil}-${String(m.key)}`, JSON.stringify(m.value));
      return null;
    }
    if (type === "kanban_familial/tableau") return this.instantane();
    const etat = depuisInstantane(this.instantane());
    const acteur = this.acteur(m);
    const t = this.cible(m);
    switch (type) {
      case "kanban_familial/ticket/deplacer": {
        if (this.refusSuivant) {
          const e = this.refusSuivant;
          this.refusSuivant = null;
          throw e;
        }
        const statut = m.statut as Statut;
        if (!peutDeplacer(acteur, t, statut)) {
          throw erreur("unauthorized", "Un enfant ne peut déplacer que ses propres tickets.");
        }
        if (limiteAtteinte(acteur, t, statut, etat)) {
          throw erreur(
            "limite_en_cours",
            `Limite atteinte : ${this.reglages.limite_en_cours} tickets en cours au maximum.`,
          );
        }
        const attente = (m.attente as Ticket["attente"]) ?? null;
        if (statut === "en_attente" && t.statut !== "en_attente" && !attente?.motif) {
          throw erreur("invalid_format", "attente : un motif est obligatoire pour le statut en_attente");
        }
        const changement = statut !== t.statut;
        const nouveau = this.ecrire(t, {
          statut,
          ordre: typeof m.ordre === "number" ? m.ordre : changement ? this.finDeColonne(statut, t.id) : t.ordre,
          attente: statut === "en_attente" ? (changement ? attente : t.attente) : null,
          fait_le: statut === "fait" ? (changement ? new Date().toISOString() : t.fait_le) : null,
        });
        this.publier([nouveau]);
        return { ticket: nouveau };
      }
      case "kanban_familial/ticket/prendre": {
        if (!peutPrendre(acteur, t, etat)) throw erreur("conflict", "Ce ticket a déjà été pris.");
        const nouveau = this.ecrire(t, { assignes: [acteur.membreId as string], pris_par: acteur.membreId });
        this.publier([nouveau]);
        return { ticket: nouveau };
      }
      case "kanban_familial/ticket/rendre": {
        if (!peutRendre(acteur, t)) {
          throw erreur("conflict", "Seul un ticket encore à faire peut être rendu : il est déjà commencé.");
        }
        const nouveau = this.ecrire(t, { assignes: [], pris_par: null });
        this.publier([nouveau]);
        return { ticket: nouveau };
      }
      case "kanban_familial/ticket/valider": {
        if (!peutValider(acteur, t)) throw erreur("unauthorized", "Seul un parent valide une idée.");
        const nouveau = this.ecrire(t, { statut: "a_faire", ordre: this.finDeColonne("a_faire", t.id) });
        this.publier([nouveau]);
        return { ticket: nouveau };
      }
      case "kanban_familial/ticket/ecarter": {
        if (!peutValider(acteur, t)) throw erreur("unauthorized", "Seul un parent écarte une idée.");
        const nouveau = this.ecrire(t, { archive_le: new Date().toISOString() });
        this.publier([nouveau], "archive");
        return { ticket: nouveau };
      }
      default:
        throw erreur("unknown_command", `Commande inconnue : ${type}`);
    }
  }
}
