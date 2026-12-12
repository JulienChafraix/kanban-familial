import { html } from "lit";
import type { ApercuRecurrence, Destinataire, ResultatTest, UtilisateurHA } from "../api/types.ts";
import { definir } from "../definir.ts";
import type { EtatEntite, PersonneHA } from "../etat/parametres.ts";
import { historiqueMembre } from "../etat/parametres.ts";
import { textes } from "../textes.ts";
import type { Contexte } from "./contexte.ts";
import { ElementLeger } from "./element-leger.ts";
import type { KfParamArchives } from "./kf-param-archives.ts";
import type { KfParamEtoiles } from "./kf-param-etoiles.ts";
import type { KfParamGroupes } from "./kf-param-groupes.ts";
import type { KfParamMembres } from "./kf-param-membres.ts";
import type { KfParamNotifications } from "./kf-param-notifications.ts";
import type { KfParamEnvies } from "./kf-param-envies.ts";
import type { KfParamOptions } from "./kf-param-options.ts";
import type { KfParamProjets } from "./kf-param-projets.ts";
import type { KfParamRecurrences } from "./kf-param-recurrences.ts";
import type { Appel } from "./parametres-commun.ts";
import "./kf-param-archives.ts";
import "./kf-param-etoiles.ts";
import "./kf-param-groupes.ts";
import "./kf-param-membres.ts";
import "./kf-param-notifications.ts";
import "./kf-param-options.ts";
import "./kf-param-projets.ts";
import "./kf-param-recurrences.ts";
import "./kf-param-modeles.ts";
import { modelesActifs } from "../etat/modeles.ts";

/**
 * Écran Paramètres (P1-d, section 8), réservé aux parents : le serveur refuse
 * de toute façon chaque commande à un non-parent.
 */
export class KfParametres extends ElementLeger {
  static override properties = {
    ctx: { attribute: false },
    utilisateurs: { attribute: false },
    erreurComptes: { type: Boolean },
    personnes: { attribute: false },
    etats: { attribute: false },
    destinataires: { attribute: false },
    erreurDestinataires: { type: Boolean },
    page: { attribute: false },
    modeleOuvert: { attribute: false },
  };

  declare ctx: Contexte;
  declare utilisateurs: UtilisateurHA[] | null;
  declare erreurComptes: boolean;
  declare personnes: PersonneHA[] | null;
  /** P2-a : hass.states (entités todo des projets). */
  declare etats: Readonly<Record<string, EtatEntite>> | null;
  /** P2-b : téléphones des parents (notifications/destinataires) ; null : en lecture. */
  declare destinataires: Destinataire[] | null;
  declare erreurDestinataires: boolean;
  /** P3-e : sous-page affichée ("" : la page des Paramètres). */
  declare page: "" | "modeles";
  /** P3-e : modèle ouvert à l'arrivée sur la sous-page. */
  declare modeleOuvert: string | null;
  /** P3-e : changement de sous-page (la racine la mémorise). */
  surPage: (page: "" | "modeles") => void = () => undefined;
  appel: Appel = () => Promise.resolve();
  /** P2-b : message de test à un parent (puis relecture des téléphones). */
  tester: (membreId: string) => Promise<ResultatTest> = () =>
    Promise.resolve({ envoyees: [], erreurs: [] });
  /** Relit les comptes HA (commande utilisateurs) : liste fraîche ou null. */
  lireComptes: () => Promise<UtilisateurHA[] | null> = () => Promise.resolve(this.utilisateurs);
  surRetour: () => void = () => undefined;
  /** P3-a : « Ouvrir la carte » d'une tâche récurrente (retour au tableau). */
  ouvrirCarte: (ticketId: string) => void = () => undefined;
  /** P3-i (Q5) : « Modifier la règle » (fiche de la règle seule, par-dessus). */
  ouvrirRegle: (recurrenceId: string) => void = () => undefined;
  /** P3-d : recurrence/apercu, pour « Prochaine » d'une règle qui attend. */
  lireApercu: (champs: Record<string, unknown>) => Promise<ApercuRecurrence> = () =>
    Promise.reject(new Error("aperçu indisponible"));
  /**
   * Ouverture initiale (page de démonstration) : membre:<id>, projet:<id>…
   * P2-a : archiver-membre:<id>, archiver-groupe:<id>, refus-archivage:<id>,
   * archives. P2-b : notifications (la carte est amenée à l'écran). P3-a :
   * recurrences (carte « Tâches récurrentes » amenée à l'écran) ;
   * reprise:<id> (éditeur de la fin d'une règle terminée ouvert).
   */
  ouvrir = "";

  constructor() {
    super();
    this.utilisateurs = null;
    this.erreurComptes = false;
    this.personnes = null;
    this.etats = null;
    this.destinataires = null;
    this.erreurDestinataires = false;
    this.page = "";
    this.modeleOuvert = null;
  }

  protected override async firstUpdated(): Promise<void> {
    const [quoi, id] = this.ouvrir.split(":");
    if (!quoi) return;
    await this.updateComplete;
    const membres = this.querySelector<KfParamMembres>("kf-param-membres");
    const projets = this.querySelector<KfParamProjets>("kf-param-projets");
    const options = this.querySelector<KfParamOptions>("kf-param-options");
    const groupes = this.querySelector<KfParamGroupes>("kf-param-groupes");
    const archives = this.querySelector<KfParamArchives>("kf-param-archives");
    if (quoi === "membre" && id) membres?.ouvrir(id);
    if (quoi === "archiver-membre" && id) membres?.demanderArchivage(id);
    if (quoi === "archiver-groupe" && id) groupes?.demanderArchivage(id);
    if (quoi === "refus-archivage" && id) void membres?.archiverDirectement(id);
    if (quoi === "archives") archives?.deplier();
    if (quoi === "recurrences" || quoi === "reprise") {
      const recurrences = this.querySelector<KfParamRecurrences>("kf-param-recurrences");
      recurrences?.scrollIntoView?.({ block: "start" });
      if (quoi === "reprise" && id) recurrences?.ouvrirReprise(id);
    }
    // P3-b : tirelires (carte amenée à l'écran) ; tirelire:<id> ouvre la correction et l'historique.
    if (quoi === "tirelires" || quoi === "tirelire" || quoi === "options") {
      const carte = this.querySelector<HTMLElement>(quoi === "options" ? "kf-param-options .options" : "kf-param-etoiles");
      carte?.scrollIntoView?.({ block: "start" });
      if (quoi === "tirelire" && id) this.querySelector<KfParamEtoiles>("kf-param-etoiles")?.ouvrir(id);
    }
    // P3-h : section des envies proposées amenée à l'écran ; envies:ajouter ouvre le formulaire.
    if (quoi === "envies") {
      const section = this.querySelector<KfParamEnvies>("kf-param-envies");
      if (id === "ajouter") section?.ouvrir();
      else if (id) section?.ouvrir(id);
      await section?.updateComplete;
      section?.scrollIntoView?.({ block: "start" });
    }
    if (quoi === "notifications") {
      const carte = this.querySelector<KfParamNotifications>("kf-param-notifications");
      carte?.scrollIntoView?.({ block: "start" });
    }
    if (quoi === "projet" && id) projets?.ouvrir(id);
    if (quoi === "refus-membre") {
      const avec = [...this.ctx.etat.membres.values()].find(
        (m) => m.id !== this.ctx.acteur.membreId && historiqueMembre(this.ctx.etat, m.id),
      );
      if (avec) void membres?.supprimerDirectement(avec.id);
    }
    if (quoi === "confirmer-ecran") {
      const attendre = () => {
        const compte = this.utilisateurs?.find((u) => u.eligible_ecran && !u.ecran);
        if (compte) options?.demanderEcran(compte.id, true);
        else setTimeout(attendre, 100);
      };
      attendre();
    }
  }

  /** P3-e : ligne de navigation « Modèles de tâches › » (après les tâches récurrentes). */
  private _ligneModeles() {
    if (!this.ctx.etat.modeles) return html``;
    const t = textes.modeles.parametres;
    const n = modelesActifs(this.ctx.etat).length;
    return html`<button type="button" class="carte-param ligne-nav-modeles" @click=${() => this.surPage("modeles")}>
      <span class="titre-nav">${t.ligne}</span>
      <span class="mention">${t.ligneNombre(n)}</span>
      <span aria-hidden="true" class="chevron">›</span>
    </button>`;
  }

  override render() {
    const t = textes.parametres;
    if (this.page === "modeles" && this.ctx.etat.modeles) {
      return html`<div class="parametres">
        <kf-param-modeles
          .ctx=${this.ctx}
          .etats=${this.etats}
          .appel=${this.appel}
          .ouvrirInitial=${this.modeleOuvert}
          .surRetour=${() => this.surPage("")}
        ></kf-param-modeles>
      </div>`;
    }
    return html`<div class="parametres">
      <div class="tete-parametres">
        <button type="button" class="bouton petit retour" @click=${() => this.surRetour()}>${t.retour}</button>
        <h1>${t.titre}</h1>
        <span class="mention">${t.reserve}</span>
      </div>
      <div class="grille-parametres">
        <kf-param-membres
          .ctx=${this.ctx}
          .utilisateurs=${this.utilisateurs}
          .personnes=${this.personnes}
          .destinataires=${this.destinataires}
          .appel=${this.appel}
        ></kf-param-membres>
        <kf-param-options
          .ctx=${this.ctx}
          .utilisateurs=${this.utilisateurs}
          .erreurComptes=${this.erreurComptes}
          .appel=${this.appel}
          .lireComptes=${this.lireComptes}
        ></kf-param-options>
        <kf-param-etoiles .ctx=${this.ctx} .appel=${this.appel}></kf-param-etoiles>
        <kf-param-notifications
          .ctx=${this.ctx}
          .destinataires=${this.destinataires}
          .erreurDestinataires=${this.erreurDestinataires}
          .appel=${this.appel}
          .tester=${this.tester}
        ></kf-param-notifications>
        <kf-param-groupes .ctx=${this.ctx} .appel=${this.appel}></kf-param-groupes>
        <kf-param-projets .ctx=${this.ctx} .etats=${this.etats} .appel=${this.appel}></kf-param-projets>
        <kf-param-recurrences
          .ctx=${this.ctx}
          .appel=${this.appel}
          .ouvrirCarte=${this.ouvrirCarte}
          .ouvrirRegle=${this.ouvrirRegle}
          .lireApercu=${this.lireApercu}
        ></kf-param-recurrences>
        ${this._ligneModeles()}
        <kf-param-archives .ctx=${this.ctx} .appel=${this.appel}></kf-param-archives>
      </div>
    </div>`;
  }
}

definir("kf-parametres", KfParametres);
