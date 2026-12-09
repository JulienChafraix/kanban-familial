import { html, nothing } from "lit";
import { styleMap } from "lit/directives/style-map.js";
import type { Ticket } from "../api/types.ts";
import { definir } from "../definir.ts";
import { peutDeplacer, peutPrendre, peutRendre, peutValider } from "../etat/droits.ts";
import { afficheEtoile } from "../etat/etoile.ts";
import { typePicto } from "../etat/picto.ts";
import {
  estEnRetard,
  formaterDateCourte,
  formaterEcheance,
  formaterHorodatageCourt,
  relanceEchue,
} from "../etat/temps.ts";
import { estAVerifier, estRefuse, motDuParent } from "../etat/verification.ts";
import { textes } from "../textes.ts";
import { couleurSure } from "../theme.ts";
import { motDuParentHtml } from "./attente-verification.ts";
import type { Contexte } from "./contexte.ts";
import { ElementLeger } from "./element-leger.ts";
import { etoileAttente, iconeRendre, iconeSablier } from "./icones-enfants.ts";
import "./kf-avatar.ts";
import "./kf-icone.ts";

const ICONE_PAUSE = html`<svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
  <rect x="2" y="1" width="3" height="10" rx="1" fill="currentColor"></rect>
  <rect x="7" y="1" width="3" height="10" rx="1" fill="currentColor"></rect>
</svg>`;

const ICONE_CALENDRIER = html`<svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
  <rect x="1.5" y="2.5" width="9" height="8" rx="1.5" stroke="currentColor" stroke-width="1.3" fill="none"></rect>
  <path d="M1.5 5h9M4 1v3M8 1v3" stroke="currentColor" stroke-width="1.3"></path>
</svg>`;

const ICONE_ALERTE = html`<svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
  <path d="M6 1l5 9H1z" stroke="currentColor" stroke-width="1.3" fill="none" stroke-linejoin="round"></path>
  <path d="M6 5v2.2M6 8.6v.1" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"></path>
</svg>`;

/** P3-a : picto « Ticket récurrent » (même tracé que la maquette). */
const ICONE_RECURRENT = html`<svg width="12" height="12" viewBox="0 0 24 24" aria-hidden="true">
  <path d="M20 12a8 8 0 0 1-14 5.3M4 12a8 8 0 0 1 14-5.3M18 3v4h-4M6 21v-4h4" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" fill="none"></path>
</svg>`;

/** Nombre d'avatars affichés avant « +N ». */
export const AVATARS_MAX = 3;

/** Carte de ticket (et variante idée), analyse CA10. */
export class KfCarte extends ElementLeger {
  static override properties = {
    ctx: { attribute: false },
    ticket: { attribute: false },
    couloir: { type: String },
    membreCouloir: { attribute: false },
    perso: { type: Boolean },
    prendre: { type: Boolean },
    fixe: { type: Boolean },
  };

  declare ctx: Contexte;
  declare ticket: Ticket;
  /** Clé du couloir ("" sans couloirs). */
  declare couloir: string;
  /** Membre du couloir (vue par personne) : « avec X » pour les autres. */
  declare membreCouloir: string | null;
  /** Actions personnelles (« Je le rends »). */
  declare perso: boolean;
  /** Bloc « À prendre » : bouton « Je m'en occupe ». */
  declare prendre: boolean;
  /** Carte qui ne se glisse pas (bloc « À prendre »). */
  declare fixe: boolean;

  constructor() {
    super();
    this.couloir = "";
    this.membreCouloir = null;
    this.perso = false;
    this.prendre = false;
    this.fixe = false;
  }

  private _action(type: "prendre" | "rendre" | "valider" | "ecarter", e: Event): void {
    e.stopPropagation();
    this.ctx.action({ type, ticketId: this.ticket.id });
  }

  private _ouvrir(): void {
    this.ctx.action({ type: "apercu", ticketId: this.ticket.id });
  }

  private _surClic(e: MouseEvent): void {
    if ((e.target as HTMLElement).closest("button")) return;
    // Une carte déplaçable reçoit son « clic » du contrôleur de glissement.
    if (this.querySelector("[data-glisser]")) return;
    this._ouvrir();
  }

  private _surTouche(e: KeyboardEvent): void {
    if (e.target !== e.currentTarget) return;
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      this._ouvrir();
    }
  }

  private _avatars() {
    const { etat } = this.ctx;
    const t = this.ticket;
    if (t.assignes.length === 0) {
      if (!t.groupe) return nothing;
      const nom = etat.groupes.get(t.groupe)?.nom ?? t.groupe;
      return html`<span class="groupe-a-prendre">${nom} · ${textes.carte.aPrendre}</span>`;
    }
    const visibles = t.assignes.slice(0, AVATARS_MAX);
    const reste = t.assignes.length - visibles.length;
    const noms = t.assignes.map((id) => etat.membres.get(id)?.prenom ?? "?").join(", ");
    return html`<span class="avatars" title=${noms}>
      ${visibles.map((id) => {
        const m = etat.membres.get(id);
        return m ? html`<kf-avatar .membre=${m} .taille=${28}></kf-avatar>` : nothing;
      })}
      ${reste > 0 ? html`<span class="plus">${textes.carte.plus(reste)}</span>` : nothing}
      <span class="visuellement-cache">${noms}</span>
    </span>`;
  }

  /** Picto devant le titre (P1-d) : émoji, icône mdi, ou l'icône du projet. */
  private _picto() {
    const t = this.ticket;
    const type = typePicto(t.picto);
    if (type === "emoji") {
      return html`<span class="picto" aria-hidden="true">${t.picto}</span>`;
    }
    if (type === "mdi" && t.picto) {
      return html`<kf-icone class="picto" .icone=${t.picto} .repli=${t.picto.slice(4)}></kf-icone>`;
    }
    const projet = this.ctx.etat.projets.get(t.projet);
    return projet
      ? html`<kf-icone class="picto picto-projet" .icone=${projet.icone}></kf-icone>`
      : nothing;
  }

  private _echeance() {
    const t = this.ticket;
    const { maintenant } = this.ctx;
    if (t.statut === "fait") {
      return t.fait_le
        ? html`<span class="echeance">${textes.carte.faitLe(formaterHorodatageCourt(t.fait_le))}</span>`
        : nothing;
    }
    if (!t.echeance) return nothing;
    if (estEnRetard(t, maintenant)) {
      const date = formaterDateCourte(t.echeance.date);
      const quand = t.echeance.heure ? textes.temps.aHeure(date, t.echeance.heure) : date;
      return html`<span class="echeance en-retard">${ICONE_ALERTE}${textes.carte.enRetard} · ${quand}</span>`;
    }
    return html`<span class="echeance">${ICONE_CALENDRIER}${formaterEcheance(t.echeance, maintenant)}</span>`;
  }

  override render() {
    const { etat, acteur, actif, enEnvoi, glisse } = this.ctx;
    const t = this.ticket;
    const projet = etat.projets.get(t.projet);
    const envoi = enEnvoi.has(t.id);
    const deplacable =
      !this.fixe && actif && !envoi && !glisse && peutDeplacer(acteur, t, t.statut);
    const idee = t.statut === "idee";
    const classes = [
      "carte",
      idee ? "idee" : "",
      t.statut === "fait" ? "faite" : "",
      envoi ? "envoi" : "",
      glisse?.ticketId === t.id ? "source" : "",
      // P3-e : créé à l'instant depuis un modèle, par ce panneau.
      etat.derniersCrees.has(t.id) ? "depuis-modele" : "",
      estAVerifier(t) ? "a-verifier" : "",
      estRefuse(t) ? "a-refaire" : "",
    ]
      .filter(Boolean)
      .join(" ");
    const auteur = t.cree_par ? etat.membres.get(t.cree_par) : undefined;
    const autres =
      this.membreCouloir !== null
        ? t.assignes
            .filter((id) => id !== this.membreCouloir)
            .map((id) => etat.membres.get(id)?.prenom)
            .filter((p): p is string => Boolean(p))
        : [];
    const desactive = !actif || envoi;
    // P3-g : coup de main à vérifier (étoile grise et sablier) ou « à refaire ».
    const aVerifier = estAVerifier(t);
    const refuse = estRefuse(t);
    const ecran = acteur.ecranPartage;
    const valider = idee && peutValider(acteur, t);
    const rendre = this.perso && peutRendre(acteur, t);
    const prendre = this.prendre && peutPrendre(acteur, t, etat);
    const avatars = idee && t.assignes.length === 0 ? nothing : this._avatars();
    const echeance = this._echeance();
    // P3-a : picto de répétition, avant l'échéance ; pas de numéro (brief).
    const recurrent = t.recurrence_id
      ? html`<span
          class="recurrent"
          role="img"
          aria-label=${textes.recurrence.ticketRecurrent}
          title=${textes.recurrence.ticketRecurrent}
          >${ICONE_RECURRENT}</span
        >`
      : nothing;
    const pied =
      avatars === nothing && echeance === nothing && recurrent === nothing
        ? null
        : html`${avatars} ${recurrent}${echeance}`;
    return html`<article
      class=${classes}
      tabindex="0"
      data-carte
      data-ticket=${t.id}
      data-couloir=${this.couloir}
      ?data-glisser=${deplacable}
      aria-busy=${envoi ? "true" : "false"}
      @click=${this._surClic}
      @keydown=${this._surTouche}
    >
      <span class="ligne-projet">
        <span class="pastille" style=${styleMap({ background: couleurSure(projet?.couleur) })}></span>
        ${projet?.nom ?? textes.carte.projetInconnu}
        ${t.priorite === "haute"
          ? html`<span class="prioritaire">${textes.carte.prioritaire}</span>`
          : nothing}
        ${etat.derniersCrees.has(t.id)
          ? html`<span class="pastille-modele">${textes.modeles.depuisModele}</span>`
          : nothing}
        ${refuse
          ? html`<span class="badge-a-refaire">${iconeRendre(12)}${textes.verification.aRefaire}</span>`
          : nothing}
      </span>
      <span class="ligne-titre-carte"
        >${this._picto()}<span class="titre">${t.titre}</span>${aVerifier
          ? html`<span class="marque-verifier" role="img" aria-label=${textes.verification.marque} title=${textes.verification.marque}
              >${etoileAttente(16)}${iconeSablier(16)}</span
            >`
          : afficheEtoile(t, etat)
            ? html`<span class="etoile" role="img" aria-label=${textes.natures.etoile} title=${textes.natures.etoileTitre}
                >★</span
              >`
            : nothing}</span
      >
      ${refuse ? motDuParentHtml(motDuParent(t, etat), 24, textes.verification) : nothing}
      ${t.statut === "en_attente" && t.attente
        ? html`<span class="attente"
            >${ICONE_PAUSE}<span
              >${t.attente.motif}${t.attente.relance_le && !relanceEchue(t, this.ctx.maintenant)
                ? ` · ${textes.carte.relance(formaterDateCourte(t.attente.relance_le))}`
                : ""}</span
            ></span
          >`
        : nothing}
      ${t.attente?.relance_le && relanceEchue(t, this.ctx.maintenant)
        ? html`<span class="relance-echue">${textes.carte.aRelancer(formaterDateCourte(t.attente.relance_le))}</span>`
        : nothing}
      ${idee
        ? html`<span class="mention">
            ${auteur
              ? html`<kf-avatar .membre=${auteur} .taille=${24}></kf-avatar>
                  ${textes.carte.proposeePar(auteur.prenom)}`
              : textes.carte.ideeProposee}
          </span>`
        : nothing}
      ${pied ? html`<span class="pied">${pied}</span>` : nothing}
      ${autres.length
        ? html`<span class="mention">${textes.carte.avec(autres.join(", "))}</span>`
        : nothing}
      ${valider || rendre || prendre
        ? html`<span class="actions-carte">
            ${valider
              ? html`<button
                    type="button"
                    class="bouton succes petit"
                    ?disabled=${desactive}
                    @click=${(e: Event) => this._action("valider", e)}
                  >
                    ${textes.actions.valider}
                  </button>
                  <button
                    type="button"
                    class="bouton petit"
                    ?disabled=${desactive}
                    @click=${(e: Event) => this._action("ecarter", e)}
                  >
                    ${textes.actions.ecarter}
                  </button>`
              : nothing}
            ${rendre
              ? html`<button
                  type="button"
                  class="bouton petit"
                  ?disabled=${desactive}
                  @click=${(e: Event) => this._action("rendre", e)}
                >
                  ${ecran ? textes.actions.rendreEcran : textes.actions.rendre}
                </button>`
              : nothing}
            ${prendre
              ? html`<button
                  type="button"
                  class="bouton primaire petit"
                  ?disabled=${desactive}
                  @click=${(e: Event) => this._action("prendre", e)}
                >
                  ${ecran ? textes.actions.prendreEcran : textes.actions.prendre}
                </button>`
              : nothing}
          </span>`
        : nothing}
    </article>`;
  }
}

definir("kf-carte", KfCarte);
