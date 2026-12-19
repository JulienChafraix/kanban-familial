/**
 * Faux serveur de la page de démonstration : il remplace hass.connection et
 * applique en mémoire l'essentiel des règles de P1-b, P1-d et P2-a (versions,
 * droits d'un enfant, limite d'en-cours, motif obligatoire, natures, refus
 * des suppressions, écrans partagés, archivage des membres et des groupes),
 * avec des refus que l'on peut provoquer.
 * Les onglets ouverts se synchronisent par BroadcastChannel, pour simuler
 * plusieurs écrans (tickets seulement).
 *
 * P3-a : les cinq commandes recurrence/* et la génération des cartes, avec
 * le moteur simplifié de recurrence-demo.ts (propre à la démonstration).
 *
 * P3-b : envie/proposer, etoiles/corriger, etoiles/journal et
 * ticket/assigner ; comptes et journal des étoiles avec le moteur simplifié
 * de etoiles-demo.ts (propre à la démonstration) ; boîte à idées fermée.
 *
 * P3-e : les sept commandes modele/*, avec le doublon Q1, l'échéance et les
 * messages du serveur (modeles.py), pour un parent seulement.
 */
import { enAnglais } from "./donnees-anglais.ts";
import type { Connexion, EvenementConnexion } from "../src/api/connexion.ts";
import type {
  Changement,
  Collection,
  EnvieProposee,
  Groupe,
  Instantane,
  LimiteEnvies,
  Membre,
  Modele,
  Moi,
  Nature,
  Projet,
  Recurrence,
  Reglages,
  Statut,
  Ticket,
  UtilisateurHA,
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
import { estPictoValide } from "../src/etat/picto.ts";
import { depuisInstantane } from "../src/etat/tableau.ts";
import { dateLocaleISO, heureLocale } from "../src/etat/temps.ts";
import {
  ajouterJours,
  apercuDe,
  dateSuivante,
  finAtteinte,
  premiereDate,
  quiDe,
  recurrencesDemo,
} from "./recurrence-demo.ts";
import { MoteurEtoiles } from "./etoiles-demo.ts";
import {
  CLAIRE,
  COMPTE_TABLETTE,
  comptesDemo,
  destinatairesDemo,
  groupesLibresDemo,
  groupesDemo,
  LEA,
  membresDemo,
  enviesDemo,
  modelesDemo,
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
  | "lent"
  | "erreur-fiche"
  /** P3-c : mesure manuelle de la mémoire (un changement toutes les 2 s, une coupure par minute). */
  | "endurance";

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
  champs?: string[];
  /** P3-b : etoiles_insuffisantes. */
  manque?: number;
}

const erreur = (code: string | number, message: string, champs?: string[]): ErreurDemo =>
  champs ? { code, message, champs } : { code, message };

const CANAL = "kanban-familial-demo";
const MSG_PARENT = "Gestion réservée aux parents.";

function slug(texte: string, pris: Iterable<string>): string {
  const base =
    texte
      .normalize("NFD")
      .replace(/\p{M}/gu, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "_")
      .replace(/^_|_$/g, "") || "element";
  const deja = new Set(pris);
  let candidat = base;
  for (let n = 2; deja.has(candidat); n += 1) candidat = `${base}_${n}`;
  return candidat;
}

export class FauxServeur implements Connexion {
  private tickets: Map<string, Ticket>;
  private membres: Membre[] = membresDemo();
  private groupesLibres: Groupe[] = groupesLibresDemo();
  private projets: Projet[] = projetsDemo();
  private reglages: Reglages = { ...REGLAGES_DEMO };
  private ecrans: string[] = [COMPTE_TABLETTE];
  /** Noms changés des groupes par défaut (seul champ modifiable). */
  private nomsGroupes: Record<string, string> = {};
  private abonnes = new Set<(m: unknown) => void>();
  private ecouteurs = new Map<EvenementConnexion, Set<() => void>>();
  private connecte = true;
  private enCours: { rejeter: (e: unknown) => void }[] = [];
  private canal: BroadcastChannel | null = null;
  /** Refus à renvoyer au prochain déplacement (scénarios refus, conflit, limite). */
  private refusSuivant: ErreurDemo | null = null;
  /** Refus à renvoyer au prochain enregistrement de fiche (scénario erreur-fiche). */
  private refusFiche: ErreurDemo | null = null;
  private numero = 0;
  /** P2-b : nombre de messages de test envoyés. */
  private tests = 0;
  /** P3-a : règles des tâches récurrentes. */
  private recurrences = new Map<string, Recurrence>();
  /** P3-b : comptes et journal des étoiles (moteur simplifié). */
  private etoiles = new MoteurEtoiles();
  /** P3-e : modèles de tâches. */
  private modeles = new Map<string, Modele>(modelesDemo().map((m) => [m.id, m]));
  /** P3-h : envies proposées par les parents. */
  private envies = new Map<string, EnvieProposee>(enviesDemo().map((e) => [e.id, e]));

  /**
   * @param anglais P3-f : données de la famille en anglais (titres,
   *   projets, groupes… ; demo/donnees-anglais.ts), pour la démonstration
   *   et les captures en anglais.
   */
  constructor(
    private readonly profil: ProfilDemo,
    private readonly scenario: ScenarioDemo,
    private readonly anglais = false,
  ) {
    const traduire = <T>(v: T): T => (anglais ? enAnglais(v) : v);
    this.tickets = new Map(traduire(ticketsDemo()).map((t) => [t.id, t]));
    const { regles, tickets } = traduire(recurrencesDemo());
    for (const r of regles) this.recurrences.set(r.id, r);
    for (const t of tickets) this.tickets.set(t.id, t);
    if (anglais) {
      this.membres = enAnglais(this.membres);
      this.projets = enAnglais(this.projets);
      this.groupesLibres = enAnglais(this.groupesLibres);
      this.nomsGroupes = { enfants: "Kids", tout_le_monde: "Everyone" };
      this.modeles = new Map([...this.modeles].map(([id, m]) => [id, enAnglais(m)]));
      this.envies = new Map([...this.envies].map(([id, e]) => [id, enAnglais(e)]));
      this.etoiles.traduire(enAnglais);
    }
    this.etoiles.limiteDe = (id) => this.limiteEnvies(id);
    this.etoiles.ticketDe = (id) => this.tickets.get(id);
    if (scenario === "refus") {
      this.refusSuivant = erreur("unauthorized", "Un enfant ne peut déplacer que ses propres tickets.");
    } else if (scenario === "conflit") {
      this.refusSuivant = erreur(
        "version_conflict",
        "Ce ticket a été modifié entre-temps (version 2, vous aviez la 1). Rechargez-le puis recommencez.",
      );
    } else if (scenario === "limite") {
      this.refusSuivant = erreur("limite_en_cours", "Limite atteinte : 3 tickets en cours au maximum.");
    } else if (scenario === "erreur-fiche") {
      this.refusFiche = erreur("invalid_format", "attente.motif : texte obligatoire", ["attente.motif"]);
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
    if (scenario === "endurance") this.endurance();
  }

  /**
   * P3-c, scénario endurance (analyse 6.3, mesure manuelle) : toutes les 2 s,
   * un ticket change de titre (sans grossir : un compteur borné) ; chaque
   * minute, la connexion se coupe 2 s, puis revient. On regarde 30 minutes
   * le moniteur de performance d'Edge : la courbe doit rester plate.
   */
  private endurance(): void {
    const titres = new Map([...this.tickets.values()].map((t) => [t.id, t.titre]));
    let n = 0;
    setInterval(() => {
      if (!this.connecte) return;
      const ids = [...this.tickets.keys()];
      const t = this.tickets.get(ids[n % ids.length]);
      n += 1;
      if (!t) return;
      const titre = `${titres.get(t.id) ?? t.titre} · ${n % 100}`;
      this.publierChangements([{ collection: "ticket", action: "modifie", id: t.id, objet: this.ecrire(t, { titre }) }]);
    }, 2000);
    setInterval(() => {
      this.couper();
      setTimeout(() => this.retablir(), 2000);
    }, 60_000);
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

  /** Membres calculés : sans les archivés (P2-a), comme le serveur. */
  private groupes(): Groupe[] {
    const actifs = this.membres.filter((m) => !m.archive);
    const parDefaut = groupesDemo(actifs).map((g) => ({ ...g, nom: this.nomsGroupes[g.id] ?? g.nom }));
    const libres = this.groupesLibres.map((g) => ({
      ...g,
      membres: g.membres.filter((id) => actifs.some((m) => m.id === id)),
    }));
    return [...parDefaut, ...libres];
  }

  private moi(): Moi {
    const moi = moiDemo(this.profil);
    // La tablette retirée des écrans redevient lectrice.
    if (moi.profil === "ecran" && !this.ecrans.includes(COMPTE_TABLETTE)) {
      return moiDemo("lecteur");
    }
    return moi;
  }

  private instantane(): Instantane {
    const moi = this.moi();
    return {
      protocole: 1,
      moi,
      etoiles: this.etoiles.comptesVisibles(this.membres, moi.profil, moi.membre_id),
      reglages: this.reglages,
      membres: this.membres.map((x) => this.membreVisible(x)),
      groupes: this.groupes(),
      projets: this.projets,
      tickets: [...this.tickets.values()].filter((t) => !t.archive_le),
      recurrences: [...this.recurrences.values()],
      // P3-e : les modèles ne vont qu'aux parents.
      ...(moi.profil === "parent" ? { modeles: [...this.modeles.values()] } : {}),
      // P3-h : toutes aux parents, les actives à l'écran, celles qui le visent à un enfant.
      envies_proposees: [...this.envies.values()].filter((e) => this.envieVisible(e, moi.profil, moi.membre_id)),
    };
  }

  private envieVisible(e: EnvieProposee, profil: string, membre: string | null): boolean {
    if (profil === "parent") return true;
    if (profil === "ecran") return !e.archive;
    if (profil === "enfant" && membre) return !e.archive && (e.pour === "tous" || e.enfants.includes(membre));
    return false;
  }

  /** P3-k : la limite propre d'un enfant ne va qu'aux parents (une copie, comme le serveur). */
  private membreVisible(membre: Membre): Membre {
    if (this.moi().profil === "parent") return membre;
    const { limite_envies_jour: _limite, ...visible } = membre;
    return visible;
  }

  /** P3-k : limite effective d'un enfant (la sienne, sinon celle de la famille). */
  private limiteEnvies(id: string): LimiteEnvies {
    const propre = this.membres.find((m) => m.id === id)?.limite_envies_jour ?? "famille";
    return propre === "famille" ? (this.reglages.limite_envies_jour ?? "aucune") : propre;
  }

  /** P3-k : écrit un réglage, puis rend les comptes des enfants dont la limite a changé. */
  private avecLimites(ecrire: () => void): Changement[] {
    const enfants = this.membres.filter((m) => m.role === "enfant").map((m) => m.id);
    const avant = new Map(enfants.map((id) => [id, this.limiteEnvies(id)]));
    ecrire();
    return enfants
      .filter((id) => this.limiteEnvies(id) !== avant.get(id))
      .map((id) => ({ collection: "etoiles", action: "modifie", id, objet: this.etoiles.compteDe(id) }));
  }

  private verifierLimiteEnvies(valeur: unknown, autres: readonly string[]): void {
    const nombre = typeof valeur === "number" && Number.isInteger(valeur) && valeur >= 1 && valeur <= 10;
    if (valeur !== undefined && !nombre && !autres.includes(valeur as string)) {
      throw erreur("invalid_format", "Message mal formé : limite_envies_jour (valeur hors limites).", [
        "limite_envies_jour",
      ]);
    }
  }

  /**
   * P3-k, page de démonstration : limite de la famille (envies-jour=<n>),
   * d'un enfant (envies-jour-enfant=<id>:<n>) et envies déjà demandées
   * aujourd'hui (envies-faites=<n>, pour l'enfant affiché).
   */
  limiterEnvies(famille: number | null, enfant: { id: string; limite: number } | null, faites: number, id: string): void {
    if (famille) this.reglages = { ...this.reglages, limite_envies_jour: famille };
    if (enfant) {
      this.membres = this.membres.map((m) =>
        m.id === enfant.id ? { ...m, limite_envies_jour: enfant.limite } : m,
      );
    }
    this.etoiles.demandesDuJour(id, faites);
  }

  /** P3-h, page de démonstration (envies=vide) : liste vide au départ. */
  viderEnvies(): void {
    this.envies.clear();
  }

  // ------------------------------------------------------------------
  // P3-a : tâches récurrentes (moteur simplifié de la démonstration)

  private carteGeneree(r: Recurrence, numero: number, iso: string, assignes: string[], groupe: string | null): Ticket {
    const maintenant = new Date().toISOString();
    this.numero += 1;
    return {
      id: `demo-${Date.now()}-${this.numero}`,
      titre: r.modele.titre,
      description: r.modele.description,
      projet: r.modele.projet,
      statut: "a_faire",
      assignes,
      groupe,
      priorite: r.modele.priorite,
      echeance: { date: iso, heure: r.modele.heure },
      etiquettes: [...r.modele.etiquettes],
      attente: null,
      ordre: this.finDeColonne("a_faire", ""),
      recurrence_id: r.id,
      occurrence: numero,
      cree_par: null,
      cree_le: maintenant,
      maj_le: maintenant,
      fait_le: null,
      version: 1,
      archive_le: null,
      pris_par: null,
      picto: r.modele.picto,
      nature: r.modele.nature ?? this.natureProjet(r.modele.projet),
      cree_par_systeme: true,
    };
  }

  /**
   * Carte suivante (ou fin) : changements à publier avec le geste. P3-d : en
   * « le jour même », une date plus tard qu'aujourd'hui devient la date
   * attendue de la règle, sans carte.
   */
  private suivante(r: Recurrence, base: string): Changement[] {
    const now = new Date();
    const numero = r.derniere_occurrence + 1;
    const ancre = r.derniere_date ?? dateLocaleISO(now);
    const iso = r.derniere_occurrence === 0 ? premiereDate(r, now) : dateSuivante(r, ancre, base, now);
    if (!iso || finAtteinte(r, numero, iso)) {
      const fin = { ...r, active: false, terminee_le: now.toISOString(), attendue_le: null, version: r.version + 1 };
      this.recurrences.set(r.id, fin);
      return [{ collection: "recurrence", action: "modifie", id: r.id, objet: fin }];
    }
    if ((r.apparition ?? "le_jour_meme") === "le_jour_meme" && iso > dateLocaleISO(now)) {
      const attend = { ...r, attendue_le: iso, version: r.version + 1 };
      this.recurrences.set(r.id, attend);
      return [{ collection: "recurrence", action: "modifie", id: r.id, objet: attend }];
    }
    return this.naissance(r, iso);
  }

  /** P3-d : la carte suivante naît, datée de ``iso`` ; la date attendue s'efface. */
  private naissance(r: Recurrence, iso: string): Changement[] {
    const numero = r.derniere_occurrence + 1;
    if (finAtteinte(r, numero, iso)) {
      const fin = { ...r, active: false, terminee_le: new Date().toISOString(), attendue_le: null, version: r.version + 1 };
      this.recurrences.set(r.id, fin);
      return [{ collection: "recurrence", action: "modifie", id: r.id, objet: fin }];
    }
    const [assignes, groupe, dernier] = quiDe(r, r.dernier_membre);
    const carte = this.carteGeneree(r, numero, iso, assignes, groupe);
    this.tickets.set(carte.id, carte);
    const nouvelle = {
      ...r,
      derniere_occurrence: numero,
      derniere_date: iso,
      dernier_membre: dernier,
      attendue_le: null,
      version: r.version + 1,
    };
    this.recurrences.set(r.id, nouvelle);
    return [
      { collection: "ticket", action: "cree", id: carte.id, objet: carte },
      { collection: "recurrence", action: "modifie", id: r.id, objet: nouvelle },
    ];
  }

  /**
   * P3-j : la carte ouverte en retard d'une règle « Elle disparaît le
   * lendemain » est archivée, pas faite, et la suivante préparée ; null : rien
   * à retirer. Simplifié : au changement d'option et à la reprise seulement.
   */
  private retirerDepassee(r: Recurrence, ouverte: Ticket | undefined): Changement[] | null {
    const iso = ouverte?.echeance?.date;
    if (!ouverte || !iso || !r.active || r.si_depassee !== "retirer" || iso >= dateLocaleISO(new Date())) return null;
    const retiree = this.ecrire(ouverte, { archive_le: new Date().toISOString(), retiree: true });
    return [{ collection: "ticket", action: "archive", id: retiree.id, objet: retiree }, ...this.suivante(r, iso)];
  }

  /** Dernière carte d'une règle active : la suivante (Fait, ou carte sautée). */
  private genererSiDerniere(t: Ticket, base: string): Changement[] {
    const r = t.recurrence_id ? this.recurrences.get(t.recurrence_id) : undefined;
    // P3-d : une date déjà attendue (carte refaite après un retour) ne change pas.
    if (!r || !r.active || t.occurrence !== r.derniere_occurrence || r.attendue_le) return [];
    return this.suivante(r, base);
  }

  private publierAvec(ticket: Ticket, action: "modifie" | "archive", suite: Changement[]): void {
    this.publierChangements([{ collection: "ticket", action, id: ticket.id, objet: ticket }, ...suite]);
    this.canal?.postMessage({ tickets: [ticket], supprimes: [] });
  }

  private regleCible(m: Record<string, unknown>): Recurrence {
    const r = this.recurrences.get(String(m.recurrence_id));
    if (!r) throw erreur("not_found", `recurrence introuvable : ${String(m.recurrence_id)}`);
    if (m.version !== undefined && m.version !== r.version) {
      throw erreur("version_conflict", `Cette règle a été modifiée entre-temps (version ${r.version}).`);
    }
    return r;
  }

  private verifierRegle(r: Recurrence): void {
    if (r.qui.mode !== "premier" && !r.qui.membres.length) {
      throw erreur("invalid_format", "qui.membres : choisissez au moins un membre", ["qui.membres"]);
    }
    if (r.qui.mode === "premier" && !r.modele.groupe) {
      throw erreur("invalid_format", "modele.groupe : choisissez le groupe qui pourra la prendre", ["modele.groupe"]);
    }
    if (!r.modele.titre.trim()) throw erreur("invalid_format", "modele.titre : texte obligatoire", ["modele.titre"]);
    // P3-i : les deux refus du serveur sur l'heure d'apparition.
    const heure = r.heure_apparition;
    if (heure && (r.apparition ?? "le_jour_meme") !== "le_jour_meme") {
      throw erreur(
        "invalid_format",
        "heure_apparition : seulement avec « le jour prévu, pas avant »",
        ["heure_apparition"],
      );
    }
    if (heure && r.modele.heure && r.modele.heure < heure) {
      throw erreur(
        "invalid_format",
        `heure_apparition : la carte naîtrait après son échéance (${r.modele.heure}) ; choisissez une heure au plus tard à ${r.modele.heure}, ou videz le champ`,
        ["heure_apparition"],
      );
    }
  }

  private lireRegle(m: Record<string, unknown>, base: Recurrence): Recurrence {
    const vide: Recurrence["fin"] = { type: "jamais", date: null, nombre: null };
    const lue = m.fin as Partial<Recurrence["fin"]> | null | undefined;
    const fin: Partial<Recurrence["fin"]> = lue ?? (m.fin === null ? vide : base.fin);
    return {
      ...base,
      regle: (m.regle as string | undefined) ?? base.regle,
      base: (m.base as Recurrence["base"] | undefined) ?? base.base,
      apparition: (m.apparition as Recurrence["apparition"] | undefined) ?? base.apparition ?? "le_jour_meme",
      heure_apparition:
        "heure_apparition" in m ? ((m.heure_apparition as string | null) ?? null) : (base.heure_apparition ?? null),
      si_depassee: (m.si_depassee as Recurrence["si_depassee"] | undefined) ?? base.si_depassee ?? "garder",
      debut: (m.debut as string | undefined) ?? base.debut,
      qui: m.qui ? { mode: (m.qui as Recurrence["qui"]).mode, membres: (m.qui as Recurrence["qui"]).membres ?? [] } : base.qui,
      fin: { type: fin.type ?? "jamais", date: fin.date ?? null, nombre: fin.nombre ?? null },
      modele: m.modele ? { ...base.modele, ...(m.modele as Partial<Recurrence["modele"]>) } : base.modele,
    };
  }

  private traiterRecurrence(nom: string, m: Record<string, unknown>, acteur: Acteur): unknown {
    switch (nom) {
      case "recurrence/creer": {
        this.numero += 1;
        const aujourdhui = dateLocaleISO(new Date());
        const vide: Recurrence = {
          id: `regle-${Date.now()}-${this.numero}`,
          regle: "FREQ=DAILY",
          debut: aujourdhui,
          base: "dates_fixes",
          qui: { mode: "tour_de_role", membres: [] },
          fin: { type: "jamais", date: null, nombre: null },
          modele: {
            titre: "",
            projet: "quotidien",
            description: "",
            priorite: "normale",
            etiquettes: [],
            groupe: null,
            heure: null,
            picto: null,
            nature: null,
          },
          derniere_occurrence: 0,
          active: true,
          cree_par: acteur.membreId,
          cree_le: new Date().toISOString(),
          maj_le: new Date().toISOString(),
          version: 1,
          derniere_date: null,
          dernier_membre: null,
          terminee_le: null,
          apparition: "le_jour_meme",
          attendue_le: null,
          heure_apparition: null,
          si_depassee: "garder",
        };
        const r = this.lireRegle(m, vide);
        this.verifierRegle(r);
        const rattache = m.ticket_id ? this.cible(m) : undefined;
        const iso = rattache?.echeance?.date ?? premiereDate(r, new Date());
        if (!iso || finAtteinte(r, 1, iso)) {
          throw erreur("invalid_format", "fin.date : la fin est avant la première carte", ["fin.date"]);
        }
        const plusTard = (r.heure_apparition ?? "") > heureLocale(new Date());
        if (!rattache && r.apparition === "le_jour_meme" && (iso > aujourdhui || (iso === aujourdhui && plusTard))) {
          // P3-d : la carte n° 1 apparaîtra le jour prévu (P3-i : à son heure).
          const attend = { ...r, attendue_le: iso };
          this.recurrences.set(attend.id, attend);
          this.publierChangements([{ collection: "recurrence", action: "cree", id: attend.id, objet: attend }]);
          return { recurrence: attend, ticket: null };
        }
        const [assignes, groupe, dernier] = quiDe(r, null);
        const regle = { ...r, derniere_occurrence: 1, derniere_date: iso, dernier_membre: dernier };
        this.recurrences.set(regle.id, regle);
        const carte = rattache
          ? this.ecrire(rattache, {
              recurrence_id: regle.id,
              occurrence: 1,
              echeance: rattache.echeance ?? { date: iso, heure: regle.modele.heure },
            })
          : { ...this.carteGeneree(regle, 1, iso, assignes, groupe), cree_par: acteur.membreId, cree_par_systeme: false };
        this.tickets.set(carte.id, carte);
        this.publierChangements([
          { collection: "recurrence", action: "cree", id: regle.id, objet: regle },
          { collection: "ticket", action: rattache ? "modifie" : "cree", id: carte.id, objet: carte },
        ]);
        return { recurrence: regle, ticket: carte };
      }
      case "recurrence/modifier": {
        const actuelle = this.regleCible(m);
        const changeRythme = "regle" in m || "base" in m;
        let r = this.lireRegle(m, { ...actuelle, version: actuelle.version + 1, maj_le: new Date().toISOString() });
        if (changeRythme && !("debut" in m)) r = { ...r, debut: actuelle.attendue_le ?? actuelle.derniere_date ?? r.debut };
        this.verifierRegle(r);
        const changements: Changement[] = [];
        let carte: Ticket | null = null;
        const ouverte = [...this.tickets.values()].find(
          (t) => t.recurrence_id === r.id && t.occurrence === r.derniere_occurrence && !t.archive_le && t.statut !== "fait",
        );
        if (m.recalculer_carte_ouverte && r.attendue_le) {
          // P3-d : la date attendue suit la nouvelle règle ; une ancienne
          // carte rouverte ne bouge pas (relecture).
          if (changeRythme) r = this.recalerAttendue(r);
        } else if (m.recalculer_carte_ouverte && ouverte) {
          const iso = premiereDate({ ...r, debut: dateLocaleISO(new Date()) }, new Date());
          if (iso && r.fin.type === "le" && r.fin.date && iso > r.fin.date) {
            throw erreur(
              "conflict",
              "La carte ouverte tomberait après la fin de la répétition : décochez « Recalculer aussi la carte ouverte » ou changez la fin.",
            );
          }
          if (iso) {
            carte = this.ecrire(ouverte, { echeance: { date: iso, heure: r.modele.heure } });
            changements.push({ collection: "ticket", action: "modifie", id: carte.id, objet: carte });
            r = { ...r, debut: iso, derniere_date: iso };
          }
        }
        const retrait = carte ? null : this.retirerDepassee({ ...r, version: actuelle.version }, ouverte);
        if (retrait) {
          this.publierChangements(retrait);
          const cree = retrait.find((c) => c.action === "cree")?.objet as Ticket | undefined;
          return { recurrence: this.recurrences.get(r.id), ticket: cree ?? null };
        }
        const aujourdhui = dateLocaleISO(new Date());
        const due =
          r.attendue_le !== null &&
          r.attendue_le !== undefined &&
          (r.attendue_le < aujourdhui ||
            (r.attendue_le === aujourdhui && (r.heure_apparition ?? "") <= heureLocale(new Date())));
        if (r.attendue_le && (r.apparition === "des_que_faite" || due)) {
          // P3-d : passer à « Dès que la précédente est faite » crée la carte attendue.
          const suite = this.naissance({ ...r, version: actuelle.version }, r.attendue_le);
          this.publierChangements(suite);
          const cree = suite.find((c) => c.collection === "ticket")?.objet as Ticket | undefined;
          return { recurrence: this.recurrences.get(r.id), ticket: cree ?? null };
        }
        this.recurrences.set(r.id, r);
        changements.push({ collection: "recurrence", action: "modifie", id: r.id, objet: r });
        this.publierChangements(changements);
        return { recurrence: r, ticket: carte };
      }
      case "recurrence/activer": {
        const actuelle = this.regleCible(m);
        const active = Boolean(m.active);
        if (active === actuelle.active) {
          throw erreur("conflict", active ? "Cette répétition est déjà active." : "Cette répétition est déjà arrêtée.");
        }
        let r: Recurrence = {
          ...actuelle,
          active,
          terminee_le: active ? null : actuelle.terminee_le,
          // P3-d : arrêter annule la date attendue ; reprendre la recalcule.
          attendue_le: null,
        };
        const ouverte = [...this.tickets.values()].find(
          (t) => t.recurrence_id === r.id && t.occurrence === r.derniere_occurrence && !t.archive_le && t.statut !== "fait",
        );
        if (active && actuelle.terminee_le && !ouverte && finAtteinte(r, r.derniere_occurrence + 1, "9999-12-31")) {
          throw erreur("conflict", "La fin de cette répétition est atteinte : changez la fin d'abord.");
        }
        const suite = this.retirerDepassee(r, ouverte) ?? (active && !ouverte ? this.suivante(r, dateLocaleISO(new Date())) : null);
        if (suite) {
          this.publierChangements(suite);
          const cree = suite.find((c) => c.action === "cree")?.objet as Ticket | undefined;
          return { recurrence: this.recurrences.get(r.id), ticket: cree ?? null };
        }
        r = { ...r, version: r.version + 1 };
        this.recurrences.set(r.id, r);
        this.publierChangements([{ collection: "recurrence", action: "modifie", id: r.id, objet: r }]);
        return { recurrence: r, ticket: null };
      }
      case "recurrence/supprimer": {
        const r = this.regleCible(m);
        const changements: Changement[] = [{ collection: "recurrence", action: "supprime", id: r.id, objet: null }];
        for (const t of [...this.tickets.values()].filter((x) => x.recurrence_id === r.id)) {
          const detache = this.ecrire(t, { recurrence_id: null, occurrence: null });
          if (!detache.archive_le) changements.push({ collection: "ticket", action: "modifie", id: t.id, objet: detache });
        }
        this.recurrences.delete(r.id);
        this.publierChangements(changements);
        return null;
      }
      default:
        throw erreur("unknown_command", `Commande inconnue : ${nom}`);
    }
  }

  /** recurrence/apercu : règle enregistrée, ou brouillon (création, édition). */
  private apercuRecurrence(m: Record<string, unknown>): unknown {
    const nombre = typeof m.nombre === "number" ? m.nombre : 3;
    const stockee = m.recurrence_id ? this.recurrences.get(String(m.recurrence_id)) : undefined;
    if (m.recurrence_id && !stockee) throw erreur("not_found", `recurrence introuvable : ${String(m.recurrence_id)}`);
    if (!m.regle) {
      if (!stockee) throw erreur("invalid_format", "Message mal formé : recurrence_id ou brouillon attendu.");
      return apercuDe(stockee, this.tickets.values(), nombre, false);
    }
    const base: Recurrence = stockee ?? {
      ...([...this.recurrences.values()][0] as Recurrence),
      id: "apercu",
      debut: (m.debut as string | undefined) ?? dateLocaleISO(new Date()),
      derniere_occurrence: 0,
      derniere_date: null,
      dernier_membre: null,
      active: true,
      terminee_le: null,
    };
    const brouillon = this.lireRegle(
      { ...m, fin: m.fin ?? null, modele: { heure: (m.heure as string | undefined) ?? null, groupe: (m.groupe as string | undefined) ?? null } },
      base,
    );
    this.verifierRegle({ ...brouillon, modele: { ...brouillon.modele, titre: "x" } });
    const recale =
      m.recalculer && stockee?.attendue_le && ("regle" in m || "base" in m)
        ? this.recalerAttendue(brouillon, "invalid_format")
        : brouillon;
    return apercuDe(recale, stockee ? this.tickets.values() : [], nombre, !stockee);
  }

  /** P3-d : date attendue recalée (simplifiée : à partir d'aujourd'hui ou du lendemain de la dernière carte). */
  private recalerAttendue(r: Recurrence, code = "conflict"): Recurrence {
    const aujourdhui = dateLocaleISO(new Date());
    const lendemain = r.derniere_date ? ajouterJours(r.derniere_date, 1) : aujourdhui;
    const iso = premiereDate({ ...r, debut: lendemain > aujourdhui ? lendemain : aujourdhui }, new Date());
    if (iso && r.fin.type === "le" && r.fin.date && iso > r.fin.date) {
      throw erreur(
        code,
        "La prochaine carte tomberait après la fin de la répétition : décochez « Recalculer aussi la prochaine carte » ou changez la fin.",
        code === "invalid_format" ? ["fin"] : undefined,
      );
    }
    return iso ? { ...r, attendue_le: iso } : r;
  }

  private publierChangements(changements: Changement[]): void {
    for (const abonne of this.abonnes) {
      abonne({ type: "changements", origine: null, changements });
    }
  }

  private publier(tickets: Ticket[], action: "modifie" | "archive" | "cree" = "modifie"): void {
    this.publierChangements(
      tickets.map((t) => ({ collection: "ticket", action, id: t.id, objet: t })),
    );
    this.canal?.postMessage({ tickets, supprimes: [] });
  }

  private publierObjet(
    collection: Collection,
    action: Changement["action"],
    id: string | null,
    objet: unknown,
    suite: Changement[] = [],
  ): void {
    const changements: Changement[] = [
      { collection, action, id, objet: collection === "membre" && objet ? this.membreVisible(objet as Membre) : objet },
      ...suite,
    ];
    if (collection === "membre") {
      for (const g of this.groupes().filter((x) => x.regle_auto)) {
        changements.push({ collection: "groupe", action: "modifie", id: g.id, objet: g });
      }
    }
    this.publierChangements(changements);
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
    this.publierChangements(
      appliques.map((t) => ({
        collection: "ticket",
        action: t.archive_le ? "archive" : "modifie",
        id: t.id,
        objet: t,
      })),
    );
  }

  /**
   * P3-b, page de démonstration (limite=atteinte) : le ticket en attente de
   * l'enfant passe en cours, qui atteint sa limite (« En pause » repliée).
   */
  limiteAtteinte(ticketId: string): void {
    const t = this.tickets.get(ticketId);
    if (t) this.tickets.set(t.id, { ...t, statut: "en_cours", attente: null });
  }

  /** P3-f, page de démonstration (reglage-langue=<…>) : réglage « Langue » au départ. */
  reglerLangue(langue: string): void {
    this.reglages = { ...this.reglages, langue };
  }

  /** P3-b, page de démonstration (prix=<n>) : prix d'une envie au départ. */
  prixEnvie(prix: number): void {
    if (Number.isInteger(prix) && prix >= 1 && prix <= 20) this.reglages = { ...this.reglages, prix_envie: prix };
  }

  /** Page de démonstration : un autre écran modifie ce ticket (conflit). */
  modifierAilleurs(id: string): void {
    const t = this.tickets.get(id);
    if (!t) return;
    this.publier([this.ecrire(t, { titre: `${t.titre} (modifié sur la tablette)` })]);
  }

  private acteur(m: Record<string, unknown>): Acteur {
    const moi = this.moi();
    const auNomDe = typeof m.au_nom_de === "string" ? m.au_nom_de : null;
    if (auNomDe) {
      if (moi.profil !== "ecran") {
        throw erreur("unauthorized", "Seul un écran partagé peut agir au nom d'un enfant.");
      }
      const membre = this.membres.find((x) => x.id === auNomDe);
      if (!membre) throw erreur("not_found", `membre introuvable : ${auNomDe}`);
      if (membre.archive) throw erreur("unauthorized", "Ce membre est archivé.");
      if (membre.role !== "enfant") throw erreur("unauthorized", "On n'agit qu'au nom d'un enfant.");
    }
    return acteurEffectif(moi, auNomDe);
  }

  private exigerParent(a: Acteur): void {
    if (a.profil === "lecteur") throw erreur("unauthorized", "Lecture seule : votre compte n'est lié à aucun membre.");
    if (a.profil === "ecran") throw erreur("unauthorized", "Depuis un écran partagé, choisissez d'abord l'enfant (au_nom_de).");
    if (a.profil !== "parent") throw erreur("unauthorized", MSG_PARENT);
  }

  private cible(m: Record<string, unknown>, archivePermis = false): Ticket {
    const t = this.tickets.get(String(m.ticket_id));
    if (!t || (t.archive_le && !archivePermis)) {
      throw erreur("not_found", `ticket introuvable : ${String(m.ticket_id)}`);
    }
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

  /**
   * P3-g (règle simplifiée de la démonstration) : passage dans Fait par un
   * geste d'enfant (profil autre que parent, ou drapeau mode_enfants) : les
   * enfants soumis assignés attendent la vérification. Sortie de Fait :
   * l'attente tombe ; un refus reste affiché jusqu'au prochain passage.
   */
  private verificationApres(
    t: Ticket,
    statut: Statut,
    faitLe: string | null,
    nature: Nature,
    acteur: Acteur,
    modeEnfants: boolean,
  ): Ticket["verification"] {
    if (statut === "fait" && t.statut !== "fait") {
      const gesteEnfant = acteur.profil !== "parent" || modeEnfants;
      const soumis =
        gesteEnfant && this.reglages.etoiles_actives && nature === "coup_de_main" && !t.envie
          ? t.assignes.filter((id) => {
              const x = this.membres.find((mm) => mm.id === id);
              return x?.role === "enfant" && !x.archive && x.coups_de_main_a_verifier === true;
            })
          : [];
      return soumis.length
        ? { etat: "a_verifier", id: `verif-${(this.numero += 1)}`, enfants: soumis, depuis: faitLe ?? new Date().toISOString() }
        : null;
    }
    if (statut !== "fait" && t.verification?.etat === "a_verifier") return null;
    return t.verification ?? null;
  }

  private natureProjet(projet: string): Nature {
    return this.projets.find((p) => p.id === projet)?.nature_par_defaut ?? "coup_de_main";
  }

  private verifierTicket(champs: Record<string, unknown>): void {
    if (this.refusFiche) {
      const e = this.refusFiche;
      this.refusFiche = null;
      throw e;
    }
    if ("titre" in champs && !String(champs.titre ?? "").trim()) {
      throw erreur("invalid_format", "titre : texte obligatoire", ["titre"]);
    }
    if (champs.picto !== undefined && champs.picto !== null && !estPictoValide(champs.picto)) {
      throw erreur(
        "invalid_format",
        `picto : un seul émoji ou une icône mdi:nom attendu, reçu '${String(champs.picto)}'`,
        ["picto"],
      );
    }
  }

  /** Changements de ticket/modifier, avec les invariants du gestionnaire. */
  private appliquerModification(t: Ticket, c: Record<string, unknown>): Ticket {
    const champs: Partial<Ticket> = {};
    for (const cle of [
      "titre",
      "description",
      "projet",
      "priorite",
      "echeance",
      "etiquettes",
      "picto",
      "nature",
      "assignes",
      "groupe",
      "statut",
      "attente",
    ] as const) {
      if (cle in c) (champs as Record<string, unknown>)[cle] = c[cle];
    }
    const statut = (champs.statut ?? t.statut) as Statut;
    if (statut !== "en_attente") champs.attente = null;
    else if (!(champs.attente ?? t.attente)) {
      throw erreur("invalid_format", "attente : un motif est obligatoire pour le statut en_attente", ["attente"]);
    }
    if ("assignes" in c || "groupe" in c) champs.pris_par = null;
    if (statut !== t.statut) {
      champs.ordre = this.finDeColonne(statut, t.id);
      champs.fait_le = statut === "fait" ? new Date().toISOString() : null;
      if (t.statut === "idee" && !("nature" in c)) {
        champs.nature = this.natureProjet((champs.projet ?? t.projet) as string);
      }
    }
    return this.ecrire(t, champs);
  }

  /** P2-a : une référence nouvelle à un membre ou un groupe archivé est refusée. */
  private verifierReferences(champs: Record<string, unknown>, actuel?: Ticket): void {
    const anciens = new Set(actuel?.assignes ?? []);
    for (const id of (champs.assignes as string[] | undefined) ?? []) {
      const membre = this.membres.find((x) => x.id === id);
      if (membre?.archive && !anciens.has(id)) {
        throw erreur("invalid_format", `assignes : ${membre.prenom} est archivé ; réactivez-le d'abord.`, ["assignes"]);
      }
    }
    const groupe = this.groupesLibres.find((g) => g.id === champs.groupe);
    if (groupe?.archive && groupe.id !== actuel?.groupe) {
      throw erreur("invalid_format", `groupe : ${groupe.nom} est archivé ; réactivez-le d'abord.`, ["groupe"]);
    }
  }

  /** P2-a : tickets ouverts (non faits, sur le tableau) qui bloquent l'archivage. */
  private ouverts(condition: (t: Ticket) => boolean): Ticket[] {
    return [...this.tickets.values()].filter((t) => !t.archive_le && t.statut !== "fait" && condition(t));
  }

  private historiqueMembre(id: string): number {
    return [...this.tickets.values()].filter(
      (t) => t.assignes.includes(id) || t.pris_par === id || t.cree_par === id,
    ).length;
  }

  private utilisateurs(): UtilisateurHA[] {
    return (this.anglais ? enAnglais(comptesDemo()) : comptesDemo()).map((c) => {
      const membre = this.membres.find((m) => m.utilisateur_id === c.id);
      const raisons: UtilisateurHA["raisons"] = [];
      if (!c.actif) raisons.push("desactive");
      if (c.admin) raisons.push("admin");
      if (membre) raisons.push("lie");
      return {
        id: c.id,
        nom: c.nom,
        admin: c.admin,
        actif: c.actif,
        ecran: this.ecrans.includes(c.id),
        membre_id: membre?.id ?? null,
        eligible_ecran: raisons.length === 0,
        raisons,
      };
    });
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
    if (type === "kanban_familial/recurrence/apercu") return this.apercuRecurrence(m);
    const acteur = this.acteur(m);
    const nom = type.replace("kanban_familial/", "");
    if (nom.startsWith("ticket/")) return this.traiterTicket(nom, m, acteur);
    if (nom.startsWith("envie/") || nom.startsWith("etoiles/")) return this.traiterEtoiles(nom, m, acteur);
    if (nom.startsWith("recurrence/")) {
      if (acteur.profil === "enfant") throw erreur("unauthorized", "Seul un parent peut gérer une tâche récurrente.");
      this.exigerParent(acteur);
      return this.traiterRecurrence(nom, m, acteur);
    }
    this.exigerParent(acteur);
    if (nom.startsWith("modele/")) return this.traiterModele(nom, m, acteur);
    if (nom.startsWith("envie_proposee/")) return this.traiterEnvieProposee(nom, m, acteur);
    return this.traiterGestion(nom, m);
  }

  // ------------------------------------------------------------------
  // P3-h : envies proposées par les parents (comme websocket.py et manager.py)

  private envieCible(m: Record<string, unknown>): EnvieProposee {
    const e = this.envies.get(String(m.envie_proposee_id));
    if (!e) throw erreur("not_found", `envie introuvable : ${String(m.envie_proposee_id)}`);
    if (m.version !== e.version) {
      throw erreur(
        "version_conflict",
        `Cette envie a été modifiée entre-temps (version ${e.version}, vous aviez la ${String(m.version)}).`,
      );
    }
    return e;
  }

  private verifierEnvie(c: Partial<EnvieProposee>): void {
    if (c.titre !== undefined && (!c.titre.trim() || c.titre.length > 100)) {
      throw erreur("invalid_format", "titre : de 1 à 100 caractères", ["titre"]);
    }
    if (c.picto !== undefined && !estPictoValide(c.picto)) throw erreur("invalid_format", "picto : invalide", ["picto"]);
    if (c.prix !== undefined && (!Number.isInteger(c.prix) || c.prix < 1 || c.prix > 50)) {
      throw erreur("invalid_format", "prix : de 1 à 50 étoiles", ["prix"]);
    }
    if (c.pour === "certains" && !c.enfants?.length) {
      throw erreur("invalid_format", "enfants : choisissez au moins un enfant", ["enfants"]);
    }
  }

  private ecrireEnvie(e: EnvieProposee, action: Changement["action"]): EnvieProposee {
    this.envies.set(e.id, e);
    this.publierObjet("envie_proposee", action, e.id, e);
    return e;
  }

  private traiterEnvieProposee(nom: string, m: Record<string, unknown>, acteur: Acteur): unknown {
    const maintenant = new Date().toISOString();
    const actives = () => [...this.envies.values()].filter((x) => !x.archive);
    const champs = (): Partial<EnvieProposee> => {
      const c: Partial<EnvieProposee> = {};
      for (const cle of ["titre", "picto", "prix", "pour", "enfants", "une_seule_fois"] as const) {
        if (m[cle] !== undefined) (c as Record<string, unknown>)[cle] = m[cle];
      }
      if (c.pour === "tous") c.enfants = [];
      return c;
    };
    switch (nom) {
      case "envie_proposee/creer": {
        const c = { pour: "tous" as const, enfants: [], une_seule_fois: false, ...champs() };
        this.verifierEnvie(c);
        if (actives().length >= 50) throw erreur("conflict", "Au plus 50 envies proposées.");
        this.numero += 1;
        const e: EnvieProposee = {
          id: `envie-${Date.now()}-${this.numero}`,
          titre: String(c.titre).trim(),
          picto: String(c.picto),
          prix: Number(c.prix),
          pour: c.pour,
          enfants: c.enfants,
          une_seule_fois: c.une_seule_fois,
          ordre: Math.max(0, ...actives().map((x) => x.ordre)) + 1,
          archive: false,
          version: 1,
          cree_par: acteur.membreId,
          cree_le: maintenant,
          maj_le: maintenant,
        };
        return { envie_proposee: this.ecrireEnvie(e, "cree") };
      }
      case "envie_proposee/modifier": {
        const avant = this.envieCible(m);
        const c = champs();
        this.verifierEnvie({ ...avant, ...c });
        return { envie_proposee: this.ecrireEnvie({ ...avant, ...c, version: avant.version + 1, maj_le: maintenant }, "modifie") };
      }
      case "envie_proposee/archiver": {
        const avant = this.envieCible(m);
        const archive = m.archive !== false;
        if (!archive && avant.archive && actives().length >= 50) throw erreur("conflict", "Au plus 50 envies proposées.");
        return {
          envie_proposee: this.ecrireEnvie({ ...avant, archive, version: avant.version + 1, maj_le: maintenant }, "modifie"),
        };
      }
      case "envie_proposee/ordonner": {
        const ids = m.ids as string[];
        const idsActifs = actives().map((x) => x.id);
        if (ids.length !== idsActifs.length || !ids.every((id) => idsActifs.includes(id))) {
          throw erreur("conflict", "La liste a changé entre-temps : rechargez-la.");
        }
        const changes = ids.map((id, i) => {
          const avant = this.envies.get(id) as EnvieProposee;
          const e = { ...avant, ordre: i + 1, version: avant.version + 1, maj_le: maintenant };
          this.envies.set(id, e);
          return e;
        });
        this.publierChangements(changes.map((x) => ({ collection: "envie_proposee", action: "modifie", id: x.id, objet: x })));
        return { envies_proposees: changes };
      }
      default:
        throw erreur("unknown_command", `Commande inconnue : ${nom}`);
    }
  }

  /** P3-h : « Oui » à une envie « Une seule fois » : elle sort de la liste. */
  private uneSeuleFois(avant: Ticket, apres: Ticket): Changement[] {
    const id = avant.envie?.proposee;
    if (!id || avant.statut !== "idee" || apres.statut === "idee" || avant.envie?.etat !== "reservee") return [];
    const e = this.envies.get(id);
    if (!e || !e.une_seule_fois || e.archive) return [];
    const archivee = { ...e, archive: true, version: e.version + 1, maj_le: new Date().toISOString() };
    this.envies.set(id, archivee);
    return [{ collection: "envie_proposee", action: "modifie", id, objet: archivee }];
  }

  // ------------------------------------------------------------------
  // P3-e : modèles de tâches (comme modeles.py et manager.py)

  private modeleCible(m: Record<string, unknown>, versionExigee = true): Modele {
    const modele = this.modeles.get(String(m.modele_id));
    if (!modele) throw erreur("not_found", `modèle introuvable : ${String(m.modele_id)}`);
    if (versionExigee && m.version !== modele.version) {
      throw erreur(
        "version_conflict",
        `Ce modèle a été modifié entre-temps (version ${modele.version}, vous aviez la ${String(m.version)}).`,
      );
    }
    return modele;
  }

  private ecrireModele(modele: Modele, action: Changement["action"]): Modele {
    this.modeles.set(modele.id, modele);
    this.publierObjet("modele", action, modele.id, modele);
    return modele;
  }

  private prenoms(ids: readonly string[]): string {
    const noms = ids.map((id) => this.membres.find((x) => x.id === id)?.prenom ?? id);
    return noms.length < 2 ? noms.join("") : `${noms.slice(0, -1).join(", ")} et ${noms[noms.length - 1]}`;
  }

  private traiterModele(nom: string, m: Record<string, unknown>, acteur: Acteur): unknown {
    const maintenant = new Date().toISOString();
    switch (nom) {
      case "modele/creer": {
        const contenu = m.contenu as Modele["contenu"];
        if (!String(contenu.titre ?? "").trim()) throw erreur("invalid_format", "contenu.titre : obligatoire", ["contenu.titre"]);
        this.numero += 1;
        const actifs = [...this.modeles.values()].filter((x) => !x.archive);
        const modele: Modele = {
          id: `modele-${Date.now()}-${this.numero}`,
          nom: String(m.nom ?? contenu.titre),
          contenu,
          pour: m.pour as Modele["pour"],
          membres: (m.membres as string[]) ?? [],
          echeance: (m.echeance as Modele["echeance"]) ?? { type: "aujourd_hui", jours: null },
          ordre: actifs.length ? Math.max(...actifs.map((x) => x.ordre)) + 1 : 1,
          archive: false,
          version: 1,
          cree_par: acteur.membreId,
          cree_le: maintenant,
          maj_le: maintenant,
        };
        return { modele: this.ecrireModele(modele, "cree") };
      }
      case "modele/modifier": {
        const avant = this.modeleCible(m);
        const champs: Partial<Modele> = {};
        for (const cle of ["nom", "contenu", "pour", "membres", "echeance"] as const) {
          if (cle in m) (champs as Record<string, unknown>)[cle] = m[cle];
        }
        const modele = { ...avant, ...champs, version: avant.version + 1, maj_le: maintenant };
        return { modele: this.ecrireModele(modele, "modifie") };
      }
      case "modele/archiver": {
        const avant = this.modeleCible(m);
        const archive = m.archive !== false;
        const actifs = [...this.modeles.values()].filter((x) => !x.archive);
        const ordre = archive ? avant.ordre : (actifs.length ? Math.max(...actifs.map((x) => x.ordre)) + 1 : 1);
        const modele = { ...avant, archive, ordre, version: avant.version + 1, maj_le: maintenant };
        return { modele: this.ecrireModele(modele, "modifie") };
      }
      case "modele/supprimer": {
        const avant = this.modeleCible(m);
        this.modeles.delete(avant.id);
        this.publierObjet("modele", "supprime", avant.id, null);
        return { modele_id: avant.id };
      }
      case "modele/ordonner": {
        const ids = m.modele_ids as string[];
        const actifs = [...this.modeles.values()].filter((x) => !x.archive);
        if (ids.length !== actifs.length || !actifs.every((x) => ids.includes(x.id))) {
          throw erreur("invalid_format", "modele_ids : la liste complète des modèles actifs est attendue.", ["modele_ids"]);
        }
        const changes: Modele[] = [];
        ids.forEach((id, i) => {
          const avant = this.modeles.get(id) as Modele;
          if (avant.ordre === i + 1) return;
          const modele = { ...avant, ordre: i + 1, version: avant.version + 1, maj_le: maintenant };
          this.modeles.set(id, modele);
          changes.push(modele);
        });
        this.publierChangements(changes.map((x) => ({ collection: "modele", action: "modifie", id: x.id, objet: x })));
        return { modeles: ids.map((id) => this.modeles.get(id)) };
      }
      case "modele/appliquer":
        return this.appliquerModele(m, acteur);
      case "modele/annuler": {
        const archives: Ticket[] = [];
        const gardes: string[] = [];
        for (const c of m.tickets as { ticket_id: string; version: number }[]) {
          const t = this.tickets.get(c.ticket_id);
          if (t && !t.archive_le && t.modele_id && t.version === c.version) {
            archives.push(this.ecrire(t, { archive_le: maintenant }));
          } else gardes.push(c.ticket_id);
        }
        if (archives.length) this.publier(archives, "archive");
        const message = !archives.length
          ? "Rien à annuler : les tickets ont déjà été modifiés."
          : !gardes.length
            ? "Annulé."
            : gardes.length === 1
              ? "Annulé, sauf 1 ticket déjà modifié."
              : `Annulé, sauf ${gardes.length} tickets déjà modifiés.`;
        return { archives: archives.map((t) => t.id), gardes, message };
      }
      default:
        throw erreur("unknown_command", "Commande inconnue.");
    }
  }

  private appliquerModele(m: Record<string, unknown>, acteur: Acteur): unknown {
    const modele = this.modeleCible(m, false);
    if (modele.archive) throw erreur("conflict", "Ce modèle est archivé.");
    const c = modele.contenu;
    const projet = this.projets.find((p) => p.id === c.projet);
    if (!projet || projet.archive) throw erreur("conflict", "Le projet de ce modèle est archivé.");
    const echeanceModele = (m.echeance as Modele["echeance"] | undefined) ?? modele.echeance;
    const decalage = { aujourd_hui: 0, demain: 1, dans_n_jours: echeanceModele.jours ?? 0, aucune: 0 }[echeanceModele.type];
    const jour = new Date();
    jour.setDate(jour.getDate() + decalage);
    const echeance = echeanceModele.type === "aucune" ? null : { date: dateLocaleISO(jour), heure: c.heure };
    const ouverts = [...this.tickets.values()].filter(
      (t) => t.modele_id === modele.id && !t.archive_le && t.statut !== "fait",
    );
    const nature = c.nature ?? this.natureProjet(c.projet);
    const ticket = (assignes: string[], groupe: string | null): Ticket =>
      this.nouveauTicket(
        { ...c, titre: c.titre, assignes, groupe, echeance, etiquettes: [...c.etiquettes] },
        acteur,
        "a_faire",
        { nature, modele_id: modele.id },
      );
    const crees: Ticket[] = [];
    let message: string;
    let sautes: string[] = [];
    if (modele.pour === "groupe") {
      const groupe = this.groupes().find((g) => g.id === c.groupe);
      if (!groupe || groupe.archive) throw erreur("conflict", "Le groupe de ce modèle est archivé.");
      if (ouverts.some((t) => t.groupe === groupe.id)) {
        message = `Rien de créé : le groupe ${groupe.nom} l'a déjà.`;
      } else {
        crees.push(ticket([], groupe.id));
        message = `« ${modele.nom} » créé pour le groupe ${groupe.nom}.`;
      }
    } else {
      const demandes = (m.membres as string[] | undefined) ?? modele.membres;
      const vises = demandes.filter((id) => this.membres.some((x) => x.id === id && !x.archive));
      if (!vises.length) throw erreur("conflict", "Aucun membre actif dans ce modèle.");
      sautes = vises.filter((id) => ouverts.some((t) => t.assignes.includes(id)));
      const restants = vises.filter((id) => !sautes.includes(id));
      if (modele.pour === "chacun") for (const id of restants) crees.push(ticket([id], null));
      else if (restants.length) crees.push(ticket(restants, null));
      const ensemble = modele.pour === "ensemble";
      const verbe =
        sautes.length === 1 ? (ensemble ? "l'a déjà" : "a déjà le sien") : ensemble ? "l'ont déjà" : "ont déjà le leur";
      const deja = sautes.length ? `${this.prenoms(sautes)} ${verbe}.` : "";
      if (!restants.length) message = `Rien de créé : ${deja}`;
      else {
        const suffixe = ensemble && restants.length > 1 ? ", ensemble" : "";
        const debut = `« ${modele.nom} » créé pour ${this.prenoms(restants)}${suffixe}.`;
        message = deja ? `${debut} ${deja}` : debut;
      }
    }
    for (const t of crees) this.tickets.set(t.id, t);
    if (crees.length) this.publier(crees, "cree");
    return {
      tickets: crees,
      ticket_ids: crees.map((t) => t.id),
      membres_sautes: sautes,
      tickets_existants: ouverts.map((t) => t.id),
      message,
    };
  }

  private traiterTicket(nom: string, m: Record<string, unknown>, acteur: Acteur): unknown {
    if (nom === "ticket/creer") return this.creer(m, acteur);
    const etat = depuisInstantane(this.instantane());
    const archivePermis = nom === "ticket/archiver" || nom === "ticket/supprimer";
    const t = this.cible(m, archivePermis);
    switch (nom) {
      case "ticket/deplacer": {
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
          throw erreur("invalid_format", "attente : un motif est obligatoire pour le statut en_attente", ["attente"]);
        }
        const changement = statut !== t.statut;
        const faitLe = statut === "fait" ? (changement ? new Date().toISOString() : t.fait_le) : null;
        const nature = t.statut === "idee" && changement ? this.natureProjet(t.projet) : t.nature;
        // P3-g : un geste d'enfant (ou d'une vue enfants) qui passe dans Fait
        // retient l'étoile des enfants soumis.
        const verification = this.verificationApres(t, statut, faitLe, nature, acteur, m.mode_enfants === true);
        const nouveau = this.ecrire(t, {
          statut,
          ordre: typeof m.ordre === "number" ? m.ordre : changement ? this.finDeColonne(statut, t.id) : t.ordre,
          attente: statut === "en_attente" ? (changement ? attente : t.attente) : null,
          fait_le: faitLe,
          nature,
          verification,
        });
        const suite =
          t.statut !== "fait" && statut === "fait" ? this.genererSiDerniere(nouveau, dateLocaleISO(new Date())) : [];
        const retenus = new Set(verification?.etat === "a_verifier" ? verification.enfants : []);
        suite.push(...this.uneSeuleFois(t, nouveau));
        suite.push(...this.etoiles.apresEcriture(t, nouveau, this.membres, this.reglages, acteur.membreId, retenus));
        this.publierAvec(nouveau, "modifie", suite);
        return { ticket: nouveau };
      }
      case "ticket/verifier": {
        this.exigerParent(acteur);
        const v = t.verification;
        if (v?.etat !== "a_verifier" || t.statut !== "fait") {
          throw erreur("conflict", "Ce coup de main n'attend plus de vérification.");
        }
        const decision = m.decision;
        if (decision !== "valider" && decision !== "pas_encore") {
          throw erreur("invalid_format", "decision : valider ou pas_encore", ["decision"]);
        }
        const mot = typeof m.mot === "string" ? m.mot.trim() : "";
        if (mot && decision !== "pas_encore") throw erreur("invalid_format", "mot : seulement avec pas_encore", ["mot"]);
        if (mot.length > 200) throw erreur("invalid_format", "mot : 200 caractères au plus", ["mot"]);
        if (decision === "valider") {
          const nouveau = this.ecrire(t, { verification: null });
          const { changements, gagnants } = this.etoiles.crediter(nouveau, v.enfants, this.membres, this.reglages, acteur.membreId);
          this.publierAvec(nouveau, "modifie", changements);
          return { ticket: nouveau, gagnants };
        }
        const nouveau = this.ecrire(t, {
          statut: "a_faire",
          ordre: this.finDeColonne("a_faire", t.id),
          fait_le: null,
          verification: { etat: "refusee", par: acteur.membreId, le: new Date().toISOString(), mot: mot || null },
        });
        // Ticket mixte : l'enfant non soumis perd l'étoile déjà gagnée (Q7).
        this.publierAvec(nouveau, "modifie", this.etoiles.apresEcriture(t, nouveau, this.membres, this.reglages, acteur.membreId));
        return { ticket: nouveau, gagnants: [] };
      }
      case "ticket/assigner": {
        this.exigerParent(acteur);
        this.verifierReferences(m, t);
        const nouveau = this.ecrire(t, {
          assignes: m.assignes as string[],
          groupe: "groupe" in m ? (m.groupe as string | null) : t.groupe,
          pris_par: null,
        });
        this.publierAvec(nouveau, "modifie", this.etoiles.apresEcriture(t, nouveau, this.membres, this.reglages, acteur.membreId));
        return { ticket: nouveau };
      }
      case "ticket/prendre": {
        if (!peutPrendre(acteur, t, etat)) throw erreur("conflict", "Ce ticket a déjà été pris.");
        const nouveau = this.ecrire(t, { assignes: [acteur.membreId as string], pris_par: acteur.membreId });
        this.publier([nouveau]);
        return { ticket: nouveau };
      }
      case "ticket/rendre": {
        if (!peutRendre(acteur, t)) {
          throw erreur("conflict", "Seul un ticket encore à faire peut être rendu : il est déjà commencé.");
        }
        const nouveau = this.ecrire(t, { assignes: [], pris_par: null });
        this.publier([nouveau]);
        return { ticket: nouveau };
      }
      case "ticket/modifier": {
        this.exigerParent(acteur);
        this.verifierTicket(m);
        this.verifierReferences(m, t);
        const nouveau = this.appliquerModification(t, m);
        const suite =
          t.statut !== "fait" && nouveau.statut === "fait"
            ? this.genererSiDerniere(nouveau, dateLocaleISO(new Date()))
            : [];
        suite.push(...this.etoiles.apresEcriture(t, nouveau, this.membres, this.reglages, acteur.membreId));
        this.publierAvec(nouveau, "modifie", suite);
        return { ticket: nouveau };
      }
      case "ticket/valider": {
        if (!peutValider(acteur, t)) throw erreur("unauthorized", "Seul un parent valide une idée.");
        const nouveau = this.ecrire(t, {
          statut: "a_faire",
          ordre: this.finDeColonne("a_faire", t.id),
          nature: (m.nature as Nature | undefined) ?? this.natureProjet(t.projet),
        });
        // P3-b : une envie validée est débitée et reste obligatoire ; P3-h : « Une seule fois ».
        const uneFois = this.uneSeuleFois(t, nouveau);
        this.publierAvec(nouveau, "modifie", [
          ...uneFois,
          ...this.etoiles.apresEcriture(t, nouveau, this.membres, this.reglages, acteur.membreId),
        ]);
        return { ticket: nouveau };
      }
      case "ticket/ecarter":
      case "ticket/archiver": {
        if (nom === "ticket/ecarter" && !peutValider(acteur, t)) {
          throw erreur("unauthorized", "Seul un parent écarte une idée.");
        }
        this.exigerParent(acteur);
        const nouveau = this.ecrire(t, { archive_le: new Date().toISOString() });
        // P3-a : la carte ouverte sautée passe à la suivante.
        const suite =
          t.statut !== "fait" && !t.archive_le ? this.genererSiDerniere(t, dateLocaleISO(new Date())) : [];
        // P3-b : une envie réservée écartée ou archivée est remboursée.
        suite.push(...this.etoiles.rembourser(nouveau, nom === "ticket/ecarter" ? "ecartee" : "archivee", acteur.membreId));
        this.publierAvec(nouveau, "archive", suite);
        return { ticket: nouveau };
      }
      case "ticket/supprimer": {
        this.exigerParent(acteur);
        this.tickets.delete(t.id);
        const suite =
          t.statut !== "fait" && !t.archive_le ? this.genererSiDerniere(t, dateLocaleISO(new Date())) : [];
        suite.push(...this.etoiles.rembourser({ ...t }, "supprimee", acteur.membreId));
        this.publierChangements([{ collection: "ticket", action: "supprime", id: t.id, objet: null }, ...suite]);
        return null;
      }
      default:
        throw erreur("unknown_command", `Commande inconnue : ${nom}`);
    }
  }

  /** P3-b : envie/proposer, etoiles/corriger, etoiles/journal. */
  private traiterEtoiles(nom: string, m: Record<string, unknown>, acteur: Acteur): unknown {
    switch (nom) {
      case "envie/proposer": {
        if (acteur.profil === "ecran") throw erreur("unauthorized", "Depuis un écran partagé, choisissez d'abord l'enfant (au_nom_de).");
        if (acteur.profil !== "enfant" || !acteur.membreId) throw erreur("unauthorized", "Une envie se propose par un enfant.");
        if (!this.reglages.etoiles_actives) throw erreur("conflict", "Les étoiles sont en pause.");
        if (!this.reglages.boite_a_idees) throw erreur("conflict", "La boîte à idées est fermée.");
        // P3-h : envie proposée (identifiant seul : titre, picto et prix viennent du serveur).
        let proposee: EnvieProposee | null = null;
        if (m.envie_proposee_id !== undefined) {
          if (m.titre !== undefined || m.picto !== undefined) {
            throw erreur("invalid_format", "titre, picto : pas avec envie_proposee_id", ["envie_proposee_id"]);
          }
          proposee = this.envies.get(String(m.envie_proposee_id)) ?? null;
          if (!proposee) throw erreur("not_found", "Cette envie n'existe pas.");
          if (proposee.archive) throw erreur("conflict", "Cette envie n'est plus proposée.");
          if (proposee.pour === "certains" && !proposee.enfants.includes(acteur.membreId)) {
            throw erreur("unauthorized", "Cette envie n'est pas proposée à cet enfant.");
          }
          const id = proposee.id;
          const membre = acteur.membreId;
          if ([...this.tickets.values()].some((x) => !x.archive_le && x.envie?.etat === "reservee" && x.envie.membre === membre && x.envie.proposee === id)) {
            throw erreur("conflict", "Cette envie est déjà demandée.");
          }
          m = { ...m, titre: proposee.titre, picto: proposee.picto };
        }
        if (!m.picto) throw erreur("invalid_format", "picto : obligatoire", ["picto"]);
        this.verifierTicket(m);
        const prix = proposee?.prix ?? this.reglages.prix_envie;
        // P3-k : la limite du jour avant les étoiles (en gagner n'y changerait rien).
        if (this.etoiles.limiteAtteinte(acteur.membreId)) {
          throw erreur("limite_envies", "C'est tout pour aujourd'hui, reviens demain !");
        }
        const manque = this.etoiles.manque(acteur.membreId, prix);
        if (manque > 0) {
          throw { code: "etoiles_insuffisantes", message: `Il manque ${manque} étoile${manque > 1 ? "s" : ""}.`, manque };
        }
        const ticket = this.nouveauTicket(m, acteur, "idee", {
          assignes: [acteur.membreId],
          nature: "obligatoire",
          envie: { membre: acteur.membreId, prix, etat: "reservee", proposee: proposee?.id ?? null },
        });
        this.tickets.set(ticket.id, ticket);
        this.publierChangements([
          { collection: "ticket", action: "cree", id: ticket.id, objet: ticket },
          ...this.etoiles.reserver(ticket, prix, acteur.membreId),
        ]);
        return { ticket, etoiles: this.etoiles.compteDe(acteur.membreId) };
      }
      case "etoiles/corriger": {
        if (acteur.profil === "enfant") throw erreur("unauthorized", "Seul un parent peut corriger les étoiles.");
        this.exigerParent(acteur);
        const membre = this.membres.find((x) => x.id === m.membre_id);
        if (!membre) throw erreur("not_found", `membre introuvable : ${String(m.membre_id)}`);
        if (membre.role !== "enfant" && !this.etoiles.aDesMouvements(membre.id)) {
          throw erreur("invalid_format", "membre_id : seul le solde d'un enfant se corrige", ["membre_id"]);
        }
        const montant = Number(m.montant);
        if (!Number.isInteger(montant) || montant === 0 || Math.abs(montant) > 999) {
          throw erreur("invalid_format", "montant : de −999 à 999, jamais 0", ["montant"]);
        }
        const dispo = Math.max(0, this.etoiles.compteDe(membre.id).disponible);
        if (montant < 0 && dispo + montant < 0) {
          throw erreur("invalid_format", `Au plus −${dispo} : le solde ne descend pas sous zéro.`, ["montant"]);
        }
        this.publierChangements(this.etoiles.corriger(membre.id, montant, (m.motif as string | null) ?? null, acteur.membreId));
        return { etoiles: this.etoiles.compteDe(membre.id) };
      }
      case "etoiles/journal": {
        if (acteur.profil === "ecran" || acteur.profil === "lecteur") {
          throw erreur("unauthorized", "Choisissez d'abord l'enfant.");
        }
        const membre = acteur.profil === "enfant" ? acteur.membreId : ((m.membre_id as string | undefined) ?? null);
        if (acteur.profil === "enfant" && m.membre_id && m.membre_id !== acteur.membreId) {
          throw erreur("unauthorized", "Chaque enfant ne voit que ses étoiles.");
        }
        return { mouvements: this.etoiles.journalDe(membre, Number(m.limite ?? 50)) };
      }
      default:
        throw erreur("unknown_command", `Commande inconnue : ${nom}`);
    }
  }

  /** Nouveau ticket (création ou envie). */
  private nouveauTicket(
    m: Record<string, unknown>,
    acteur: Acteur,
    statut: Statut,
    champs: Partial<Ticket> = {},
  ): Ticket {
    const maintenant = new Date().toISOString();
    this.numero += 1;
    const projet = String(m.projet);
    return {
      id: `demo-${Date.now()}-${this.numero}`,
      titre: String(m.titre).trim(),
      description: String(m.description ?? ""),
      projet,
      statut,
      assignes: (m.assignes as string[]) ?? [],
      groupe: (m.groupe as string | null) ?? null,
      priorite: (m.priorite as Ticket["priorite"]) ?? "normale",
      echeance: (m.echeance as Ticket["echeance"]) ?? null,
      etiquettes: (m.etiquettes as string[]) ?? [],
      attente: statut === "en_attente" ? ((m.attente as Ticket["attente"]) ?? null) : null,
      ordre: this.finDeColonne(statut, ""),
      recurrence_id: null,
      occurrence: null,
      cree_par: acteur.membreId,
      cree_le: maintenant,
      maj_le: maintenant,
      fait_le: statut === "fait" ? maintenant : null,
      version: 1,
      archive_le: null,
      pris_par: null,
      picto: (m.picto as string | null) ?? null,
      nature: acteur.profil === "parent" ? ((m.nature as Nature | undefined) ?? this.natureProjet(projet)) : "obligatoire",
      envie: null,
      ...champs,
    };
  }

  private creer(m: Record<string, unknown>, acteur: Acteur): unknown {
    if (acteur.profil === "lecteur") throw erreur("unauthorized", "Lecture seule : votre compte n'est lié à aucun membre.");
    this.verifierTicket(m);
    this.verifierReferences(m);
    const parent = acteur.profil === "parent";
    if (!parent && "nature" in m) throw erreur("unauthorized", "Un enfant ne peut pas renseigner le champ nature.");
    const projet = String(m.projet);
    let statut = (m.statut as Statut | undefined) ?? "a_faire";
    if (!parent) {
      const direct = this.reglages.enfants_creent_directement && acteur.profil === "enfant" && statut === "a_faire";
      statut = direct ? "a_faire" : "idee";
      // P3-b : boîte à idées fermée (repli Q1).
      if (statut === "idee" && !this.reglages.boite_a_idees) throw erreur("conflict", "La boîte à idées est fermée.");
    }
    if (statut === "en_attente" && !(m.attente as Ticket["attente"])?.motif) {
      throw erreur("invalid_format", "attente : un motif est obligatoire pour le statut en_attente", ["attente"]);
    }
    const maintenant = new Date().toISOString();
    this.numero += 1;
    const ticket: Ticket = {
      id: `demo-${Date.now()}-${this.numero}`,
      titre: String(m.titre).trim(),
      description: String(m.description ?? ""),
      projet,
      statut,
      assignes: (m.assignes as string[]) ?? [],
      groupe: (m.groupe as string | null) ?? null,
      priorite: (m.priorite as Ticket["priorite"]) ?? "normale",
      echeance: (m.echeance as Ticket["echeance"]) ?? null,
      etiquettes: (m.etiquettes as string[]) ?? [],
      attente: statut === "en_attente" ? ((m.attente as Ticket["attente"]) ?? null) : null,
      ordre: this.finDeColonne(statut, ""),
      recurrence_id: null,
      occurrence: null,
      cree_par: acteur.membreId,
      cree_le: maintenant,
      maj_le: maintenant,
      fait_le: statut === "fait" ? maintenant : null,
      version: 1,
      archive_le: null,
      pris_par: null,
      picto: (m.picto as string | null) ?? null,
      nature: parent ? ((m.nature as Nature | undefined) ?? this.natureProjet(projet)) : "obligatoire",
    };
    this.tickets.set(ticket.id, ticket);
    this.publier([ticket], "cree");
    return { ticket };
  }

  private traiterGestion(nom: string, m: Record<string, unknown>): unknown {
    switch (nom) {
      case "utilisateurs":
        return { utilisateurs: this.utilisateurs() };
      case "ecrans/modifier": {
        const choisis = [...new Set(m.ecrans_partages as string[])];
        const comptes = this.utilisateurs();
        const refuses = choisis.filter(
          (id) => !this.ecrans.includes(id) && !comptes.find((u) => u.id === id)?.eligible_ecran,
        );
        if (refuses.length) {
          throw erreur("invalid_format", `ecrans_partages : compte non conforme : ${refuses.join(", ")}`, ["ecrans_partages"]);
        }
        this.ecrans = choisis;
        this.publierObjet("ecrans", "modifie", null, null);
        return { ecrans_partages: choisis };
      }
      case "membre/creer": {
        const membre: Membre = {
          id: slug(String(m.prenom), this.membres.map((x) => x.id)),
          prenom: String(m.prenom).trim(),
          role: m.role as Membre["role"],
          couleur: String(m.couleur),
          avatar: (m.avatar as string | null) ?? null,
          avatar_kawaii: (m.avatar_kawaii as string | null) ?? null,
          person: (m.person as string | null) ?? null,
          utilisateur_id: (m.utilisateur_id as string | null) ?? null,
          archive: false,
          notifications_coupees: (m.notifications_coupees as Membre["notifications_coupees"]) ?? [],
        };
        this.membres = [...this.membres, membre];
        this.publierObjet("membre", "cree", membre.id, membre);
        return { membre };
      }
      case "membre/modifier": {
        const actuel = this.membres.find((x) => x.id === m.membre_id);
        if (!actuel) throw erreur("not_found", `membre introuvable : ${String(m.membre_id)}`);
        const { membre_id: _id, au_nom_de: _a, type: _t, ...champs } = m;
        if (champs.person && !String(champs.person).startsWith("person.")) {
          throw erreur("invalid_format", `person : entité inconnue ${String(champs.person)}`, ["person"]);
        }
        this.verifierLimiteEnvies(champs.limite_envies_jour, ["famille", "aucune"]);
        const membre = { ...actuel, ...champs } as Membre;
        const comptes = this.avecLimites(() => {
          this.membres = this.membres.map((x) => (x.id === membre.id ? membre : x));
        });
        this.publierObjet("membre", "modifie", membre.id, membre, comptes);
        return { membre };
      }
      case "membre/supprimer": {
        const actuel = this.membres.find((x) => x.id === m.membre_id);
        if (!actuel) throw erreur("not_found", `membre introuvable : ${String(m.membre_id)}`);
        const n = this.historiqueMembre(actuel.id);
        if (n) {
          throw erreur(
            "conflict",
            `Impossible de supprimer ${actuel.prenom} : il apparaît dans ${n} ticket(s), dont 0 archivé(s), et 0 règle(s) de récurrence. Son historique serait perdu. Archivez-le plutôt.`,
          );
        }
        this.membres = this.membres.filter((x) => x.id !== actuel.id);
        this.publierObjet("membre", "supprime", actuel.id, null);
        return null;
      }
      case "membre/archiver": {
        const actuel = this.membres.find((x) => x.id === m.membre_id);
        if (!actuel) throw erreur("not_found", `membre introuvable : ${String(m.membre_id)}`);
        const archive = m.archive !== false;
        if (archive && actuel.id === this.moi().membre_id) {
          throw erreur("unauthorized", "Vous ne pouvez pas archiver votre propre membre.");
        }
        if (archive === actuel.archive) {
          throw erreur("conflict", archive ? "Ce membre est déjà archivé." : "Ce membre n'est pas archivé.");
        }
        if (archive) {
          const ouverts = this.ouverts((t) => t.assignes.includes(actuel.id));
          if (ouverts.length) {
            const titres = ouverts.slice(0, 3).map((t) => t.titre).join(", ");
            throw erreur(
              "conflict",
              `Impossible d'archiver ${actuel.prenom} : ${ouverts.length} ticket(s) ouvert(s) (${titres}) et 0 règle(s) active(s) le concernent encore. Réassignez-les ou finissez-les d'abord.`,
            );
          }
        }
        const membre = { ...actuel, archive };
        this.membres = this.membres.map((x) => (x.id === membre.id ? membre : x));
        const changements: Changement[] = [
          { collection: "membre", action: archive ? "archive" : "desarchive", id: membre.id, objet: membre },
          ...this.groupes()
            .filter((g) => g.regle_auto || this.groupesLibres.find((x) => x.id === g.id)?.membres.includes(membre.id))
            .map((g) => ({ collection: "groupe" as const, action: "modifie" as const, id: g.id, objet: g })),
        ];
        this.publierChangements(changements);
        return { membre };
      }
      case "groupe/archiver": {
        const actuel = this.groupesLibres.find((g) => g.id === m.groupe_id);
        if (!actuel) {
          const parDefaut = this.groupes().find((g) => g.id === m.groupe_id);
          if (parDefaut) throw erreur("conflict", `Le groupe par défaut ${parDefaut.nom} ne peut pas être archivé.`);
          throw erreur("not_found", `groupe introuvable : ${String(m.groupe_id)}`);
        }
        const archive = m.archive !== false;
        if (archive === actuel.archive) {
          throw erreur("conflict", archive ? "Ce groupe est déjà archivé." : "Ce groupe n'est pas archivé.");
        }
        if (archive) {
          const ouverts = this.ouverts((t) => t.groupe === actuel.id);
          if (ouverts.length) {
            const titres = ouverts.slice(0, 3).map((t) => t.titre).join(", ");
            throw erreur(
              "conflict",
              `Impossible d'archiver le groupe ${actuel.nom} : ${ouverts.length} ticket(s) ouvert(s) (${titres}) et 0 règle(s) active(s) l'utilisent. Réassignez-les d'abord.`,
            );
          }
        }
        this.groupesLibres = this.groupesLibres.map((g) => (g.id === actuel.id ? { ...g, archive } : g));
        const groupe = this.groupes().find((g) => g.id === actuel.id) as Groupe;
        this.publierObjet("groupe", archive ? "archive" : "desarchive", groupe.id, groupe);
        return { groupe };
      }
      case "groupe/creer": {
        const groupe: Groupe = {
          id: slug(String(m.nom), this.groupes().map((g) => g.id)),
          nom: String(m.nom).trim(),
          regle_auto: null,
          membres: (m.membres as string[]) ?? [],
          archive: false,
        };
        this.groupesLibres = [...this.groupesLibres, groupe];
        this.publierObjet("groupe", "cree", groupe.id, groupe);
        return { groupe };
      }
      case "groupe/modifier": {
        const parDefaut = groupesDemo(this.membres).find((g) => g.id === m.groupe_id);
        if (parDefaut) {
          if ("membres" in m) throw erreur("conflict", "Seul le nom d'un groupe par défaut peut changer.");
          this.nomsGroupes[parDefaut.id] = String(m.nom);
          const groupe = { ...parDefaut, nom: String(m.nom) };
          this.publierObjet("groupe", "modifie", groupe.id, groupe);
          return { groupe };
        }
        const actuel = this.groupesLibres.find((g) => g.id === m.groupe_id);
        if (!actuel) throw erreur("not_found", `groupe introuvable : ${String(m.groupe_id)}`);
        const groupe = {
          ...actuel,
          ...(m.nom !== undefined ? { nom: String(m.nom) } : {}),
          ...(m.membres !== undefined ? { membres: m.membres as string[] } : {}),
        };
        this.groupesLibres = this.groupesLibres.map((g) => (g.id === groupe.id ? groupe : g));
        this.publierObjet("groupe", "modifie", groupe.id, groupe);
        return { groupe };
      }
      case "groupe/supprimer": {
        const actuel = this.groupesLibres.find((g) => g.id === m.groupe_id);
        if (!actuel) throw erreur("conflict", "Un groupe par défaut ne peut pas être supprimé.");
        const n = [...this.tickets.values()].filter((t) => t.groupe === actuel.id).length;
        if (n) {
          throw erreur(
            "conflict",
            `Impossible de supprimer le groupe ${actuel.nom} : ${n} ticket(s), dont 0 archivé(s), et 0 règle(s) l'utilisent. Son historique serait perdu. Archivez-le plutôt.`,
          );
        }
        this.groupesLibres = this.groupesLibres.filter((g) => g.id !== actuel.id);
        this.publierObjet("groupe", "supprime", actuel.id, null);
        return null;
      }
      case "projet/creer": {
        const projet: Projet = {
          id: slug(String(m.nom), this.projets.map((p) => p.id)),
          nom: String(m.nom).trim(),
          icone: String(m.icone),
          couleur: String(m.couleur),
          archive: false,
          nature_par_defaut: (m.nature_par_defaut as Nature | undefined) ?? "coup_de_main",
        };
        this.projets = [...this.projets, projet];
        this.publierObjet("projet", "cree", projet.id, projet);
        return { projet };
      }
      case "projet/modifier": {
        const actuel = this.projets.find((p) => p.id === m.projet_id);
        if (!actuel) throw erreur("not_found", `projet introuvable : ${String(m.projet_id)}`);
        const { projet_id: _id, au_nom_de: _a, type: _t, ...champs } = m;
        const projet = { ...actuel, ...champs } as Projet;
        this.projets = this.projets.map((p) => (p.id === projet.id ? projet : p));
        this.publierObjet("projet", "modifie", projet.id, projet);
        return { projet };
      }
      case "projet/supprimer": {
        const actuel = this.projets.find((p) => p.id === m.projet_id);
        if (!actuel) throw erreur("not_found", `projet introuvable : ${String(m.projet_id)}`);
        const n = [...this.tickets.values()].filter((t) => t.projet === actuel.id).length;
        if (n) {
          throw erreur(
            "conflict",
            `Impossible de supprimer le projet ${actuel.nom} : ${n} ticket(s) et 0 règle(s) l'utilisent. Archivez-le plutôt.`,
          );
        }
        this.projets = this.projets.filter((p) => p.id !== actuel.id);
        this.publierObjet("projet", "supprime", actuel.id, null);
        return null;
      }
      case "reglages/modifier": {
        const { au_nom_de: _a, type: _t, ...champs } = m;
        for (const [cle, max] of [
          ["limite_en_cours", 20],
          ["archiver_fait_apres_jours", 365],
          ["prix_envie", 20],
        ] as const) {
          const v = champs[cle];
          if (v !== undefined && (typeof v !== "number" || v < 1 || v > max)) {
            throw erreur("invalid_format", `Message mal formé : ${cle} (valeur hors limites).`, [cle]);
          }
        }
        // P3-f : langue « auto », « fr » ou « en » (comme le serveur).
        if (champs.langue !== undefined && !["auto", "fr", "en"].includes(champs.langue as string)) {
          throw erreur("invalid_format", "Message mal formé : langue (valeur inconnue).", ["langue"]);
        }
        this.verifierLimiteEnvies(champs.limite_envies_jour, ["aucune"]);
        const comptes = this.avecLimites(() => {
          this.reglages = { ...this.reglages, ...(champs as Partial<Reglages>) };
        });
        this.publierObjet("reglages", "modifie", null, this.reglages, comptes);
        return { reglages: this.reglages };
      }
      // P2-b : téléphones des parents et message de test.
      case "notifications/destinataires":
        return { destinataires: destinatairesDemo(this.membres) };
      case "notifications/tester": {
        const membre = this.membres.find((x) => x.id === m.membre_id);
        if (!membre) throw erreur("not_found", `membre introuvable : ${String(m.membre_id)}`);
        if (membre.role !== "parent" || membre.archive) {
          throw erreur("invalid_format", "membre_id : seul un parent actif reçoit les notifications", ["membre_id"]);
        }
        const cibles = destinatairesDemo(this.membres).find((d) => d.membre_id === membre.id)?.cibles ?? [];
        // Le premier test réussit, le suivant échoue sur un téléphone.
        this.tests += 1;
        if (this.tests > 1 && cibles.length) {
          return {
            envoyees: cibles.slice(1).map((c) => c.service),
            erreurs: [{ service: cibles[0].service, message: "téléphone injoignable" }],
          };
        }
        return { envoyees: cibles.map((c) => c.service), erreurs: [] };
      }
      default:
        throw erreur("unknown_command", `Commande inconnue : ${nom}`);
    }
  }
}
