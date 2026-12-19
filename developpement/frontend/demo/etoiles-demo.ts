/**
 * P3-b : moteur d'étoiles **simplifié, propre à la démonstration** (le vrai
 * est custom_components/kanban_familial/etoiles.py). Il tient les comptes en
 * mémoire et suit les règles principales : une étoile par coup de main fini
 * par un enfant, un crédit par ticket et par enfant, un retrait jamais sous
 * zéro, la réservation, le débit et le remboursement d'une envie, et la
 * correction par un parent.
 */
import type {
  Changement,
  CompteEtoiles,
  LimiteEnvies,
  Membre,
  MouvementEtoiles,
  Reglages,
  Ticket,
  TypeMouvement,
  CauseMouvement,
} from "../src/api/types.ts";
import { CLAIRE, INES, LEA } from "./donnees-demo.ts";

const JOUR = 86_400_000;

/** Lundi suivant, 0 h (heure locale du navigateur). */
function lundiSuivant(maintenant = new Date()): Date {
  const d = new Date(maintenant);
  d.setHours(0, 0, 0, 0);
  const ecart = (8 - d.getDay()) % 7 || 7;
  return new Date(d.getTime() + ecart * JOUR);
}

function iso(d: Date): string {
  return d.toISOString();
}

/** P3-k : prochain minuit (heure locale du navigateur). */
function minuitSuivant(maintenant = new Date()): Date {
  const d = new Date(maintenant);
  d.setHours(24, 0, 0, 0);
  return d;
}

interface Compte {
  disponible: number;
  reserve: number;
  semaine: number;
}

export class MoteurEtoiles {
  private comptes = new Map<string, Compte>();
  private journal: MouvementEtoiles[] = [];
  /** Crédit par paire « ticket:enfant » (somme des gains et retraits). */
  private credits = new Map<string, number>();
  private numero = 0;
  /** P3-k : limite effective d'un enfant, et ticket d'une demande (donnés par le faux serveur). */
  limiteDe: (id: string) => LimiteEnvies = () => "aucune";
  ticketDe: (id: string) => Ticket | undefined = () => undefined;

  /**
   * P3-k : envies demandées aujourd'hui, comme etoiles.envies_du_jour : une
   * demande remboursée ne compte plus si son ticket est supprimé, ou archivé
   * dans Idées.
   */
  enviesDuJour(id: string): number {
    const debut = new Date();
    debut.setHours(0, 0, 0, 0);
    const rendues = new Set(
      this.journal.filter((m) => m.membre === id && m.type === "remboursement").map((m) => m.ticket_id),
    );
    return this.journal.filter((m) => {
      if (m.membre !== id || m.type !== "reservation" || new Date(m.le) < debut) return false;
      if (!m.ticket_id || !rendues.has(m.ticket_id)) return true;
      const t = this.ticketDe(m.ticket_id);
      return t !== undefined && !(t.archive_le && t.statut === "idee");
    }).length;
  }

  /** P3-k : limite atteinte (« limite_envies »). */
  limiteAtteinte(id: string): boolean {
    const limite = this.limiteDe(id);
    return limite !== "aucune" && this.enviesDuJour(id) >= limite;
  }

  /** P3-k, page de démonstration : demandes déjà faites aujourd'hui (sans effet sur le solde). */
  demandesDuJour(id: string, n: number): void {
    for (let i = 0; i < n; i += 1) this.mouvement(id, "reservation", 0, 0, null, "envie", id);
  }

  /** P3-f : titres et motifs du journal passés par la traduction de la démonstration. */
  traduire(enAnglais: <T>(v: T) => T): void {
    this.journal = enAnglais(this.journal);
  }

  constructor() {
    // Comptes de départ de la maquette VueEnfants (5 étoiles réservées pour le film).
    this.comptes.set(LEA, { disponible: 9, reserve: 5, semaine: 4 });
    this.comptes.set(INES, { disponible: 4, reserve: 0, semaine: 3 });
    const passe = (jours: number) => iso(new Date(Date.now() - jours * JOUR));
    const m = (
      membre: string,
      type: TypeMouvement,
      montant: number,
      reserve: number,
      titre: string | null,
      cause: CauseMouvement,
      le: string,
      champs: Partial<MouvementEtoiles> = {},
    ): MouvementEtoiles => ({
      id: `depart-${(this.numero += 1)}`,
      membre,
      type,
      montant,
      reserve,
      ticket_id: null,
      titre,
      cause,
      motif: null,
      par: membre,
      plancher: false,
      le,
      ...champs,
    });
    this.journal = [
      m(LEA, "gain", 1, 0, "Nourrir le chat", "fait", passe(6)),
      m(LEA, "correction", 2, 0, null, "correction", passe(5), { motif: "anniversaire", par: CLAIRE }),
      m(LEA, "gain", 1, 0, "Trier les jouets", "fait", passe(2)),
      m(LEA, "retrait", 0, 0, "Mettre la table", "sortie_fait", passe(1.5), { plancher: true }),
      m(LEA, "reservation", -5, 5, "Choisir le film du vendredi", "envie", passe(1)),
      m(INES, "gain", 1, 0, "Mettre la table", "fait", passe(1)),
    ];
  }

  private compte(id: string): Compte {
    let c = this.comptes.get(id);
    if (!c) {
      c = { disponible: 0, reserve: 0, semaine: 0 };
      this.comptes.set(id, c);
    }
    return c;
  }

  compteDe(id: string): CompteEtoiles {
    const c = this.compte(id);
    return {
      membre_id: id,
      ...c,
      semaine_fin: iso(lundiSuivant()),
      envies_jour: { faites: this.enviesDuJour(id), limite: this.limiteDe(id), fin: iso(minuitSuivant()) },
    };
  }

  /** Le membre a des mouvements (un enfant passé parent garde son compte). */
  aDesMouvements(id: string): boolean {
    return this.journal.some((m) => m.membre === id);
  }

  /** Comptes visibles : un enfant le sien, un lecteur aucun, sinon tous les comptes. */
  comptesVisibles(membres: Membre[], profil: string, moi: string | null): Record<string, CompteEtoiles> {
    if (profil === "lecteur") return {};
    const ids = membres.filter((m) => m.role === "enfant" || this.aDesMouvements(m.id)).map((m) => m.id);
    const visibles = profil === "enfant" ? ids.filter((id) => id === moi) : ids;
    return Object.fromEntries(visibles.map((id) => [id, this.compteDe(id)]));
  }

  private mouvement(
    membre: string,
    type: TypeMouvement,
    montant: number,
    reserve: number,
    t: Ticket | null,
    cause: CauseMouvement,
    par: string | null,
    champs: Partial<MouvementEtoiles> = {},
  ): MouvementEtoiles {
    const c = this.compte(membre);
    c.disponible += montant;
    c.reserve += reserve;
    if (type === "gain" || type === "retrait") c.semaine = Math.max(0, c.semaine + montant);
    const m: MouvementEtoiles = {
      id: `demo-etoile-${(this.numero += 1)}`,
      membre,
      type,
      montant,
      reserve,
      ticket_id: t?.id ?? null,
      titre: t?.titre ?? null,
      cause,
      motif: null,
      par,
      plancher: false,
      le: iso(new Date()),
      ...champs,
    };
    this.journal.push(m);
    return m;
  }

  /** Changements « etoiles » d'une publication (un par enfant touché). */
  private changements(mouvements: MouvementEtoiles[]): Changement[] {
    const parMembre = new Map<string, MouvementEtoiles[]>();
    for (const m of mouvements) parMembre.set(m.membre, [...(parMembre.get(m.membre) ?? []), m]);
    return [...parMembre].map(([id, mvts]) => ({
      collection: "etoiles",
      action: "modifie",
      id,
      objet: this.compteDe(id),
      mouvements: mvts,
    }));
  }

  private due(t: Ticket, id: string, membres: Membre[], reglages: Reglages): boolean {
    const m = membres.find((x) => x.id === id);
    return (
      reglages.etoiles_actives &&
      t.statut === "fait" &&
      !t.archive_le &&
      t.nature === "coup_de_main" &&
      !t.envie &&
      t.assignes.includes(id) &&
      m?.role === "enfant" &&
      !m.archive
    );
  }

  /**
   * Écriture d'un ticket : débit d'une envie qui quitte Idées, puis gains et
   * retraits par enfant (crédit par paire, retrait au plancher).
   */
  apresEcriture(
    avant: Ticket,
    apres: Ticket,
    membres: Membre[],
    reglages: Reglages,
    par: string | null,
    /** P3-g : enfants soumis dont l'étoile attend la vérification d'un parent (aucun gain). */
    retenus: ReadonlySet<string> = new Set(),
  ): Changement[] {
    const mvts: MouvementEtoiles[] = [];
    if (avant.statut === "idee" && apres.statut !== "idee" && apres.envie?.etat === "reservee") {
      mvts.push(this.mouvement(apres.envie.membre, "debit", 0, -apres.envie.prix, apres, "validee", par));
      apres.envie = { ...apres.envie, etat: "debitee" };
      apres.nature = "obligatoire";
    }
    const enfants = new Set([...avant.assignes, ...apres.assignes]);
    for (const id of enfants) {
      const avantDue = this.due(avant, id, membres, reglages);
      const apresDue = this.due(apres, id, membres, reglages);
      if (avantDue === apresDue) continue;
      const cle = `${apres.id}:${id}`;
      const credit = this.credits.get(cle) ?? 0;
      const cause: CauseMouvement =
        avant.statut !== apres.statut ? (apresDue ? "fait" : "sortie_fait") : avant.nature !== apres.nature ? "nature" : "assignes";
      if (apresDue && retenus.has(id)) continue;
      if (apresDue && credit < 1) {
        mvts.push(this.mouvement(id, "gain", 1, 0, apres, cause, par));
        this.credits.set(cle, credit + 1);
      } else if (!apresDue && credit >= 1) {
        const plancher = this.compte(id).disponible < 1;
        mvts.push(this.mouvement(id, "retrait", plancher ? 0 : -1, 0, apres, cause, par, { plancher }));
        if (!plancher) this.credits.set(cle, credit - 1);
      }
    }
    return this.changements(mvts);
  }

  /**
   * P3-g : « Valider » d'un parent : l'étoile retenue arrive (une seule par
   * ticket et par enfant, comme un passage en Fait).
   */
  crediter(
    t: Ticket,
    enfants: readonly string[],
    membres: Membre[],
    reglages: Reglages,
    par: string | null,
  ): { changements: Changement[]; gagnants: string[] } {
    const mvts: MouvementEtoiles[] = [];
    for (const id of enfants) {
      const cle = `${t.id}:${id}`;
      const credit = this.credits.get(cle) ?? 0;
      if (!this.due(t, id, membres, reglages) || credit >= 1) continue;
      mvts.push(this.mouvement(id, "gain", 1, 0, t, "fait", par));
      this.credits.set(cle, credit + 1);
    }
    return { changements: this.changements(mvts), gagnants: mvts.map((m) => m.membre) };
  }

  /** Écart, archivage ou suppression d'une envie réservée : remboursement. */
  rembourser(t: Ticket, cause: CauseMouvement, par: string | null): Changement[] {
    if (t.envie?.etat !== "reservee") return [];
    const m = this.mouvement(t.envie.membre, "remboursement", t.envie.prix, -t.envie.prix, t, cause, par);
    t.envie = { ...t.envie, etat: "remboursee" };
    return this.changements([m]);
  }

  /** Étoiles qui manquent pour une envie (0 : assez). */
  manque(membre: string, prix: number): number {
    return Math.max(0, prix - Math.max(0, this.compte(membre).disponible));
  }

  reserver(t: Ticket, prix: number, par: string): Changement[] {
    return this.changements([this.mouvement(t.envie?.membre ?? par, "reservation", -prix, prix, t, "envie", par)]);
  }

  corriger(membre: string, montant: number, motif: string | null, par: string | null): Changement[] {
    return this.changements([
      this.mouvement(membre, "correction", montant, 0, null, "correction", par, { motif }),
    ]);
  }

  journalDe(membre: string | null, limite: number): MouvementEtoiles[] {
    return this.journal
      .filter((m) => !membre || m.membre === membre)
      .slice()
      .reverse()
      .slice(0, limite);
  }
}
