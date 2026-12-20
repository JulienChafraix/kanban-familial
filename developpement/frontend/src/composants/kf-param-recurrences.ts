import { html, nothing, type PropertyValues } from "lit";
import { live } from "lit/directives/live.js";
import { codeErreur } from "../api/erreurs.ts";
import type { ApercuRecurrence, Recurrence, Ticket, TypeFin } from "../api/types.ts";
import { definir } from "../definir.ts";
import { typePicto } from "../etat/picto.ts";
import type { BrouillonFin } from "../etat/recurrence.ts";
import {
  brouillonFin,
  carteOuverte,
  champFin,
  datePrevue,
  finChangee,
  FINS,
  FOIS_MAX,
  heureApparitionDe,
  quiPrevu,
  regleAttend,
  resumeRegle,
  validerFin,
} from "../etat/recurrence.ts";
import { formaterHorodatageCourt } from "../etat/temps.ts";
import { textes } from "../textes.ts";
import type { Contexte } from "./contexte.ts";
import { ElementLeger } from "./element-leger.ts";
import "./kf-confirmation-inline.ts";
import "./kf-icone.ts";
import type { Appel } from "./parametres-commun.ts";
import { erreursFormulaire } from "./parametres-commun.ts";
import { ICONE_REPETER } from "./kf-repeter.ts";
import { classeRepliable, contenuRepliable, teteRepliable } from "./repliable.ts";
import { localeCourante } from "../i18n/langue.ts";

/**
 * Reprise d'une règle terminée (relecture P3-a, tour 2) : sa fin est
 * atteinte, et sa dernière carte a souvent quitté le tableau. Le parent
 * choisit une nouvelle fin ici même : recurrence/modifier (la fin seule),
 * puis recurrence/activer.
 */
interface Reprise {
  id: string;
  /** La règle connue : à l'ouverture, puis après une fin enregistrée (version). */
  base: Recurrence;
  brouillon: BrouillonFin;
  /** Message sous le champ de la fin. */
  erreurFin: string | null;
  /** Message en tête de l'éditeur (fin toujours atteinte, conflit, coupure). */
  erreur: string | null;
}

/**
 * Carte « Tâches récurrentes » des Paramètres (lot P3-a, 3.10.5, écart E9) :
 * chaque règle avec son résumé et son état ; arrêter, reprendre, supprimer
 * (avec confirmation). Elle garde visible une règle arrêtée ou terminée
 * dont la dernière carte a été archivée. « Reprendre » une règle terminée
 * ouvre un petit éditeur de la fin. La liste vient de l'état et se met à
 * jour par les événements ; les résultats ne sont pas appliqués.
 * P3-i (Q5) : une règle sans carte ouverte a « Modifier la règle », qui
 * ouvre la fiche de la règle seule (la racine la pose par-dessus).
 */
export class KfParamRecurrences extends ElementLeger {
  static override properties = {
    ctx: { attribute: false },
    _confirmation: { state: true },
    _erreur: { state: true },
    _envoi: { state: true },
    _reprise: { state: true },
  };

  declare ctx: Contexte;
  /** Règle dont la suppression attend confirmation. */
  declare _confirmation: string | null;
  declare _erreur: string | null;
  declare _envoi: string | null;
  /** Règle terminée dont la nouvelle fin est en cours de saisie. */
  declare _reprise: Reprise | null;
  appel: Appel = () => Promise.resolve();
  /** Ouvre la fiche de la carte ouverte (retour au tableau). */
  ouvrirCarte: (ticketId: string) => void = () => undefined;
  /**
   * P3-i (Q5) : ouvre la fiche de la règle seule. Une règle sans carte
   * ouverte (elle attend sa carte, ou elle est arrêtée) s'ouvre toujours.
   */
  ouvrirRegle: (recurrenceId: string) => void = () => undefined;
  /**
   * P3-d : recurrence/apercu (lecture, sans au_nom_de). Rejet : la ligne
   * « Prochaine » montre la date attendue seule.
   */
  lireApercu: (champs: Record<string, unknown>) => Promise<ApercuRecurrence> = () =>
    Promise.reject(new Error("aperçu indisponible"));

  /**
   * P3-d : prochaine carte des règles qui attendent, lue une fois par
   * version de règle. ``apercu`` null : lecture en cours ou échouée.
   */
  private _prochaines = new Map<string, { version: number; apercu: ApercuRecurrence | null }>();

  constructor() {
    super();
    this._confirmation = null;
    this._erreur = null;
    this._envoi = null;
    this._reprise = null;
  }

  protected override willUpdate(changements: PropertyValues<this>): void {
    super.willUpdate(changements);
    // Règle reprise ou supprimée ailleurs : l'éditeur n'a plus lieu d'être.
    const r = this._reprise;
    if (r && this._envoi !== r.id) {
      const regle = this.ctx.etat.recurrences.get(r.id);
      if (!regle || regle.active) this._reprise = null;
    }
  }

  protected override updated(changements: PropertyValues<this>): void {
    super.updated(changements);
    for (const regle of this.ctx.etat.recurrences.values()) {
      if (!regleAttend(regle) || this._prochaines.get(regle.id)?.version === regle.version) continue;
      void this._lireProchaine(regle);
    }
  }

  /** Une lecture par règle qui attend et par version (relue si la règle change). */
  private async _lireProchaine(regle: Recurrence): Promise<void> {
    const { id, version } = regle;
    this._prochaines.set(id, { version, apercu: null });
    let apercu: ApercuRecurrence | null = null;
    try {
      apercu = await this.lireApercu({ recurrence_id: id, nombre: 1 });
    } catch {
      // Repli : la date attendue seule.
    }
    if (this._prochaines.get(id)?.version !== version || !apercu) return;
    this._prochaines.set(id, { version, apercu });
    this.requestUpdate();
  }

  /** « Prochaine : jeu. 10 déc., Enfant 2 (apparaît ce jour-là) » d'une règle qui attend. */
  private _prochaine(regle: Recurrence): string {
    const t = textes.recurrence;
    const lu = this._prochaines.get(regle.id);
    const o = lu?.version === regle.version ? lu.apercu?.prochaines[0] : undefined;
    // P3-i : « jeu. 10 déc. à 17:30 » avec une heure d'apparition.
    const heure = heureApparitionDe(regle);
    const texte = o
      ? t.prochaine(datePrevue(o.date, heure), quiPrevu(o, this.ctx.etat))
      : t.prochaine(datePrevue(regle.attendue_le as string, heure), "");
    return `${texte} ${t.apparaitCeJourLa}`;
  }

  /** La dernière carte d'une règle qui attend, si elle est encore au tableau. */
  private _derniereCarte(regle: Recurrence): Ticket | undefined {
    for (const t of this.ctx.etat.tickets.values()) {
      if (t.recurrence_id === regle.id && t.occurrence === regle.derniere_occurrence && !t.archive_le) return t;
    }
    return undefined;
  }

  private async _envoyer(regle: Recurrence, commande: string, champs: Record<string, unknown> = {}): Promise<void> {
    this._envoi = regle.id;
    this._erreur = null;
    try {
      await this.appel(commande, { recurrence_id: regle.id, version: regle.version, ...champs });
      this._confirmation = null;
    } catch (erreur) {
      this._erreur = erreursFormulaire(erreur, []).global;
    } finally {
      this._envoi = null;
    }
  }

  private _focaliser(selecteur: string): void {
    void this.updateComplete.then(() => (this.querySelector(selecteur) as HTMLElement | null)?.focus());
  }

  /** Page de démonstration : éditeur de la fin d'une règle terminée ouvert. */
  ouvrirReprise(id: string): void {
    const regle = this.ctx.etat.recurrences.get(id);
    if (!regle || regle.active || !regle.terminee_le) return;
    this._ouvrirReprise(regle);
    void this.updateComplete.then(() =>
      this.querySelector(`[data-regle="${id}"]`)?.scrollIntoView?.({ block: "nearest" }),
    );
  }

  private _ouvrirReprise(regle: Recurrence): void {
    this._erreur = null;
    this._confirmation = null;
    this._reprise = { id: regle.id, base: regle, brouillon: brouillonFin(regle), erreurFin: null, erreur: null };
    this._focaliser(`[data-regle="${regle.id}"] .reprise-fin [role=radio][aria-checked=true]`);
  }

  private _fermerReprise(regle: Recurrence): void {
    this._reprise = null;
    this._focaliser(`[data-regle="${regle.id}"] button.reprendre`);
  }

  private _majReprise(changements: Partial<BrouillonFin>): void {
    const r = this._reprise;
    if (!r) return;
    this._reprise = { ...r, brouillon: { ...r.brouillon, ...changements }, erreurFin: null };
  }

  /** Nouvelle fin (si elle a changé), puis reprise. */
  private async _reprendre(regle: Recurrence): Promise<void> {
    const r = this._reprise;
    if (!r || r.id !== regle.id || this._envoi !== null) return;
    const local = validerFin(r.brouillon);
    if (local) {
      this._reprise = { ...r, erreurFin: local, erreur: null };
      this._focaliser(`[data-regle="${regle.id}"] .reprise-fin [data-champ=reprise-fin]`);
      return;
    }
    this._envoi = regle.id;
    this._reprise = { ...r, erreurFin: null, erreur: null };
    let base = r.base;
    try {
      if (finChangee(base, r.brouillon)) {
        const reponse = (await this.appel("recurrence/modifier", {
          recurrence_id: regle.id,
          version: base.version,
          fin: champFin(r.brouillon),
        })) as { recurrence?: Recurrence } | null | undefined;
        base = reponse?.recurrence ?? this.ctx.etat.recurrences.get(regle.id) ?? base;
        // Un nouvel essai (fin toujours atteinte) ne renvoie pas la même fin.
        if (this._reprise?.id === regle.id) this._reprise = { ...this._reprise, base };
      }
      await this.appel("recurrence/activer", { recurrence_id: regle.id, version: base.version, active: true });
      this._reprise = null;
      this._focaliser(`[data-regle="${regle.id}"] .boutons-regle button`);
    } catch (erreur) {
      const courante = this._reprise;
      if (courante?.id !== regle.id) return;
      if (codeErreur(erreur) === "version_conflict") {
        // La règle a changé ailleurs : le prochain essai part de sa version actuelle.
        const actuelle = this.ctx.etat.recurrences.get(regle.id) ?? base;
        this._reprise = { ...courante, base: actuelle, erreur: textes.recurrence.repriseConflitVersion };
      } else {
        const { champs, global } = erreursFormulaire(erreur, ["fin"]);
        this._reprise = { ...courante, erreurFin: champs.fin ?? null, erreur: global };
      }
    } finally {
      this._envoi = null;
    }
  }

  private _editeurFin(regle: Recurrence, r: Reprise) {
    const t = textes.recurrence;
    const b = r.brouillon;
    const id = regle.id;
    const occupe = this._envoi !== null || !this.ctx.actif;
    const idErreur = `kf-reprise-erreur-${id}`;
    const idAide = `kf-reprise-aide-${id}`;
    const invalide = r.erreurFin ? "true" : "false";
    const decrit = r.erreurFin ? idErreur : nothing;
    return html`<form
      class="reprise-fin"
      aria-label=${t.reprendreRegle(regle.modele.titre)}
      novalidate
      @submit=${(e: Event) => {
        e.preventDefault();
        void this._reprendre(regle);
      }}
      @keydown=${(e: KeyboardEvent) => {
        if (e.key === "Escape" && this._envoi !== id) {
          e.preventDefault();
          e.stopPropagation();
          this._fermerReprise(regle);
        }
      }}
    >
      <p class="aide" id=${idAide}>${t.repriseAide}</p>
      <div class="champ-fiche">
        <span id=${`kf-reprise-lbl-${id}`} class="etiquette-champ">${t.sarrete}</span>
        <div
          class="segment-fiche fins"
          role="radiogroup"
          aria-labelledby=${`kf-reprise-lbl-${id}`}
          aria-describedby=${idAide}
        >
          ${FINS.map(
            (f: TypeFin) => html`<button
              type="button"
              role="radio"
              data-valeur=${f}
              aria-checked=${f === b.fin ? "true" : "false"}
              ?disabled=${occupe}
              @click=${() => this._majReprise({ fin: f })}
            >
              ${t.fins[f]}
            </button>`,
          )}
        </div>
        ${b.fin === "le"
          ? html`<input
              class="champ court"
              type="date"
              data-champ="reprise-fin"
              aria-label=${t.dateFin}
              min=${regle.debut}
              aria-invalid=${invalide}
              aria-describedby=${decrit}
              .value=${live(b.finDate)}
              @input=${(e: Event) => this._majReprise({ finDate: (e.target as HTMLInputElement).value })}
            />`
          : nothing}
        ${b.fin === "apres"
          ? html`<div class="ligne-intervalle">
              <input
                class="champ court"
                type="number"
                inputmode="numeric"
                data-champ="reprise-fin"
                min="1"
                max=${FOIS_MAX}
                aria-label=${t.nombreFois}
                aria-invalid=${invalide}
                aria-describedby=${decrit}
                .value=${live(String(b.finNombre))}
                @input=${(e: Event) => this._majReprise({ finNombre: Number((e.target as HTMLInputElement).value) })}
              />
              <span>${t.fois}</span>
            </div>`
          : nothing}
        ${r.erreurFin ? html`<span class="erreur-champ" id=${idErreur}>${r.erreurFin}</span>` : nothing}
      </div>
      ${r.erreur ? html`<div class="bandeau erreur" role="alert">${r.erreur}</div>` : nothing}
      <div class="boutons-regle">
        <button type="submit" class="bouton petit primaire valider-reprise" ?disabled=${occupe}>
          ${t.reprendreCourt}
        </button>
        <button
          type="button"
          class="bouton petit annuler-reprise"
          ?disabled=${this._envoi === id}
          @click=${() => this._fermerReprise(regle)}
        >
          ${t.annuler}
        </button>
      </div>
    </form>`;
  }

  private _etat(regle: Recurrence): string {
    const t = textes.recurrence.etats;
    if (regle.active) return t.active;
    return regle.terminee_le ? t.terminee(formaterHorodatageCourt(regle.terminee_le)) : t.arretee;
  }

  private _picto(regle: Recurrence) {
    const p = regle.modele.picto;
    const type = typePicto(p);
    if (!p || !type) return html`<span class="picto-regle" aria-hidden="true">${ICONE_REPETER}</span>`;
    return html`<span class="picto-regle" aria-hidden="true"
      >${type === "emoji" ? p : html`<kf-icone .icone=${p} .repli=${p.slice(4)}></kf-icone>`}</span
    >`;
  }

  private _boutons(regle: Recurrence) {
    const t = textes.recurrence;
    const occupe = this._envoi !== null || !this.ctx.actif;
    if (this._confirmation === regle.id) {
      return html`<kf-confirmation-inline
        .texte=${t.confirmerSupprimerRegle}
        .libelle=${t.boutonSupprimerRegle}
        .danger=${true}
        .occupe=${this._envoi === regle.id}
        .surConfirmer=${() => void this._envoyer(regle, "recurrence/supprimer")}
        .surAnnuler=${() => (this._confirmation = null)}
      ></kf-confirmation-inline>`;
    }
    if (!regle.active && this._reprise?.id === regle.id) return this._editeurFin(regle, this._reprise);
    return html`<div class="boutons-regle">
      ${regle.active
        ? html`<button
            type="button"
            class="bouton petit arreter"
            ?disabled=${occupe}
            @click=${() => void this._envoyer(regle, "recurrence/activer", { active: false })}
          >
            ${t.arreterCourt}
          </button>`
        : html`<button
            type="button"
            class="bouton petit reprendre"
            ?disabled=${occupe}
            @click=${() =>
              regle.terminee_le
                ? this._ouvrirReprise(regle)
                : void this._envoyer(regle, "recurrence/activer", { active: true })}
          >
            ${t.reprendreCourt}
          </button>`}
      <button
        type="button"
        class="bouton petit texte-erreur supprimer"
        ?disabled=${occupe}
        @click=${() => (this._confirmation = regle.id)}
      >
        ${t.supprimer}
      </button>
    </div>`;
  }

  private _ligne(regle: Recurrence) {
    const t = textes.recurrence;
    const { etat } = this.ctx;
    const carte = regle.active ? carteOuverte(regle, etat) : undefined;
    const attend = !carte && regleAttend(regle);
    const derniere = attend ? this._derniereCarte(regle) : undefined;
    const etatRegle = this._etat(regle);
    return html`<li class="ligne-param ligne-regle ${regle.active ? "" : "archive-grise"}" data-regle=${regle.id}>
      ${this._picto(regle)}
      <div class="texte-regle">
        <span class="nom-param">${regle.modele.titre}
          <span class="badge-etat ${regle.active ? "active" : regle.terminee_le ? "terminee" : "arretee"}"
            >${etatRegle}</span
          ></span
        >
        <span class="aide resume-regle">${resumeRegle(regle, etat)}</span>
        ${carte
          ? html`<button
              type="button"
              class="lien ouvrir-carte"
              aria-label=${t.ouvrirCarteDe(regle.modele.titre)}
              @click=${() => this.ouvrirCarte(carte.id)}
            >
              ${t.ouvrirCarte}
            </button>`
          : nothing}
        ${attend ? html`<span class="aide prochaine-regle">${this._prochaine(regle)}</span>` : nothing}
        ${carte
          ? nothing
          : html`<button
              type="button"
              class="lien modifier-regle"
              aria-label=${t.modifierRegleDe(regle.modele.titre)}
              @click=${() => this.ouvrirRegle(regle.id)}
            >
              ${t.modifierRegle}
            </button>`}
        ${derniere
          ? html`<button
              type="button"
              class="lien ouvrir-carte ouvrir-derniere-carte"
              aria-label=${t.ouvrirDerniereCarteDe(regle.modele.titre)}
              @click=${() => this.ouvrirCarte(derniere.id)}
            >
              ${t.ouvrirDerniereCarte}
            </button>`
          : nothing}
      </div>
      ${this._boutons(regle)}
    </li>`;
  }

  override render() {
    const t = textes.recurrence;
    const regles = [...this.ctx.etat.recurrences.values()].sort(
      (a, b) => Number(b.active) - Number(a.active) || a.modele.titre.localeCompare(b.modele.titre, localeCourante()),
    );
    const p = this.ctx.panneaux;
    const id = "param:recurrences";
    const contenu = html`${this._erreur ? html`<div class="bandeau erreur" role="alert">${this._erreur}</div>` : nothing}
      ${regles.length
        ? html`<ul class="liste-regles">
            ${regles.map((r) => this._ligne(r))}
          </ul>`
        : html`<p class="aide">${t.aucune}</p>`}`;
    return html`<section class="carte-param recurrences${classeRepliable(p, id)}" aria-labelledby="kf-param-recurrences">
      ${teteRepliable(p, {
        id,
        classe: "tete-param",
        titreId: "kf-param-recurrences",
        titre: t.titreParametres,
        nombre: regles.length ? html`<span class="nombre">${regles.length}</span>` : nothing,
        resume: textes.panneaux.regles(regles.length),
      })}
      ${contenuRepliable(p, id, contenu)}
    </section>`;
  }
}

definir("kf-param-recurrences", KfParamRecurrences);
