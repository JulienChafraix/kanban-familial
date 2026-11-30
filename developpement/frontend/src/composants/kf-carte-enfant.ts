import { html, nothing } from "lit";
import { styleMap } from "lit/directives/style-map.js";
import type { Membre, Ticket } from "../api/types.ts";
import { definir } from "../definir.ts";
import { repereNature } from "../etat/etoile.ts";
import { actionCarte, avatarsPrise, peutDirePasMoi, priseBloquee } from "../etat/mode-enfants.ts";
import { typePicto } from "../etat/picto.ts";
import { dateLocaleISO, estEnRetard, formaterJour } from "../etat/temps.ts";
import { textes } from "../textes.ts";
import { couleurSure } from "../theme.ts";
import type { Contexte } from "./contexte.ts";
import { ElementLeger } from "./element-leger.ts";
import {
  etoile,
  iconeEpingle,
  iconeEtoileAction,
  iconeHorloge,
  iconeLecture,
  iconeMain,
  iconeRendre,
  iconeRepetition,
  iconeSablier,
} from "./icones-enfants.ts";
import "./kf-avatar.ts";
import "./kf-icone.ts";

/** Échéance en mots d'enfant : « en retard », « ce soir », « demain », « lundi »… */
export function echeanceEnfant(t: Ticket, maintenant: Date): { texte: string; retard: boolean } | null {
  if (!t.echeance || t.statut === "fait" || t.statut === "idee") return null;
  if (estEnRetard(t, maintenant)) return { texte: textes.enfants.reperes.enRetard, retard: true };
  if (t.echeance.date === dateLocaleISO(maintenant) && (t.echeance.heure ?? "") >= "17:00") {
    return { texte: textes.enfants.reperes.ceSoir, retard: false };
  }
  return { texte: formaterJour(t.echeance.date, maintenant), retard: false };
}

/**
 * Carte du mode enfants (P3-b, analyse 3.9.2) : picto en grand (sinon
 * l'icône du projet sur sa teinte), titre, repères (étoile, épingle, envie,
 * répétition, échéance), gros bouton et « Pas moi ». Pas de glisser : un
 * toucher sur le corps ouvre l'aperçu (ou la fiche pour un parent).
 *
 * En mode « prendre » (« Qui veut s'en occuper ? ») : picto de 64 px,
 * « +1 étoile », et un avatar « C'est moi » par enfant du groupe.
 */
export class KfCarteEnfant extends ElementLeger {
  static override properties = {
    ctx: { attribute: false },
    ticket: { attribute: false },
    membreCouloir: { attribute: false },
    prendre: { type: Boolean },
  };

  declare ctx: Contexte;
  declare ticket: Ticket;
  /** Enfant du couloir (null dans « Qui veut s'en occuper ? »). */
  declare membreCouloir: string | null;
  declare prendre: boolean;

  constructor() {
    super();
    this.membreCouloir = null;
    this.prendre = false;
  }

  private _ouvrir(e: Event): void {
    if ((e.target as HTMLElement).closest("button")) return;
    this.ctx.action({ type: "apercu", ticketId: this.ticket.id });
  }

  private _touche(e: KeyboardEvent): void {
    if (e.target !== e.currentTarget) return;
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      this.ctx.action({ type: "apercu", ticketId: this.ticket.id });
    }
  }

  private _picto(repere: ReturnType<typeof repereNature>) {
    const t = this.ticket;
    const projet = this.ctx.etat.projets.get(t.projet);
    const teinte = `color-mix(in srgb, ${couleurSure(projet?.couleur)} 18%, var(--kf-surface))`;
    const type = typePicto(t.picto);
    const contenu =
      type === "emoji"
        ? t.picto
        : type === "mdi" && t.picto
          ? html`<kf-icone .icone=${t.picto} .repli=${"•"}></kf-icone>`
          : projet
            ? html`<kf-icone .icone=${projet.icone} .repli=${"•"}></kf-icone>`
            : "•";
    return html`<span class="picto-enfant-cadre">
      <span class="picto-enfant" aria-hidden="true" style=${styleMap({ background: teinte })}>${contenu}</span>
      ${repere === "etoile" && t.statut !== "idee"
        ? html`<span class="coin-etoile" role="img" aria-label=${textes.enfants.reperes.etoile} title=${textes.enfants.reperes.etoile}
            >${etoile(this.prendre ? 28 : 22)}</span
          >`
        : nothing}
    </span>`;
  }

  private _reperes(repere: ReturnType<typeof repereNature>) {
    const t = this.ticket;
    const r = textes.enfants.reperes;
    const { etat, maintenant } = this.ctx;
    const echeance = echeanceEnfant(t, maintenant);
    const autres =
      this.membreCouloir !== null
        ? t.assignes
            .filter((id) => id !== this.membreCouloir)
            .map((id) => etat.membres.get(id)?.prenom)
            .filter((p): p is string => Boolean(p))
        : [];
    const puces = [
      t.recurrence_id
        ? html`<span class="puce-enfant recurrente" role="img" aria-label=${r.recurrente} title=${r.recurrente}
            >${iconeRepetition()}</span
          >`
        : nothing,
      echeance
        ? html`<span class="puce-enfant ${echeance.retard ? "retard" : ""}">${iconeHorloge()}${echeance.texte}</span>`
        : nothing,
      this.prendre && repere === "etoile"
        ? html`<span class="puce-enfant plus-etoile">${etoile(16)}${r.plusUneEtoile}</span>`
        : nothing,
      repere === "epingle" && t.statut !== "idee" && t.statut !== "fait"
        ? html`<span class="puce-enfant epingle">${iconeEpingle()}${r.epingle}</span>`
        : nothing,
      t.envie
        ? html`<span class="puce-enfant prix-envie" role="img" aria-label=${r.prixEnvieLong(t.envie.prix)}
            >${r.prixEnvie(t.envie.prix)}</span
          >`
        : nothing,
      t.envie?.etat === "reservee" && t.statut === "idee"
        ? html`<span class="puce-enfant demandee">${iconeSablier()}${r.demandee}</span>`
        : nothing,
      autres.length ? html`<span class="puce-enfant">${r.avec(autres.join(", "))}</span>` : nothing,
    ].filter((p) => p !== nothing);
    return puces.length ? html`<span class="reperes-enfant">${puces}</span>` : nothing;
  }

  private _bouton() {
    const { acteur, etat, actif, enEnvoi } = this.ctx;
    const t = this.ticket;
    const membre = this.membreCouloir;
    if (membre === null) return nothing;
    const action = actionCarte(acteur, t, etat, membre);
    const a = textes.enfants.actions;
    const desactive = !actif || enEnvoi.has(t.id);
    const bouton = action
      ? action.bloquee
        ? html`<button type="button" class="action-enfant bloquee" aria-disabled="true" data-action=${action.type}>
            ${iconeMain()}${a.bloquee}
          </button>`
        : html`<button
            type="button"
            class="action-enfant ${action.type}"
            data-action=${action.type}
            ?disabled=${desactive}
            @click=${() =>
              this.ctx.action({
                type: "deplacer",
                ticketId: t.id,
                statut: action.statut,
                ...(action.type === "finir" ? { felicitation: membre } : {}),
              })}
          >
            ${action.type === "finir" ? iconeEtoileAction() : iconeLecture()}${a[action.type]}
          </button>`
      : nothing;
    const rendre = peutDirePasMoi(acteur, t, membre)
      ? html`<button
          type="button"
          class="pas-moi"
          aria-label=${a.pasMoiLong}
          ?disabled=${desactive}
          @click=${() => this.ctx.action({ type: "rendre", ticketId: t.id })}
        >
          ${iconeRendre()}${a.pasMoi}
        </button>`
      : nothing;
    return html`${bouton}${rendre}`;
  }

  private _preneurs() {
    const { acteur, etat, actif, enEnvoi } = this.ctx;
    const t = this.ticket;
    const enfants = avatarsPrise(acteur, t, etat);
    if (!enfants.length) return nothing;
    const p = textes.enfants.prendre;
    const parent = acteur.profil === "parent";
    return html`<span class="preneurs">
      <span class="c-est-moi">${p.cestMoi}</span>
      ${enfants.map((m: Membre) => {
        // Limite atteinte : l'avatar reste touchable (aria-disabled) pour le
        // retour doux « Termine d'abord une tâche » (relecture P3-b, mineur 8).
        const bloque = priseBloquee(acteur, t, etat, m.id);
        return html`<button
          type="button"
          class="preneur ${bloque ? "bloque" : ""}"
          data-membre=${m.id}
          aria-label=${parent ? p.confier(m.prenom) : p.sOccupe(m.prenom)}
          aria-disabled=${bloque ? "true" : "false"}
          title=${m.prenom}
          ?disabled=${!actif || enEnvoi.has(t.id)}
          @click=${() => this.ctx.action({ type: "prendre-pour", ticketId: t.id, membreId: m.id })}
        >
          <kf-avatar .membre=${m} .taille=${54}></kf-avatar>
        </button>`;
      })}
    </span>`;
  }

  override render() {
    const t = this.ticket;
    const repere = repereNature(t, this.ctx.etat);
    const classes = [
      "carte-enfant",
      t.statut === "idee" ? "idee" : "",
      t.statut === "fait" ? "faite" : "",
      this.prendre ? "a-prendre" : "",
      this.ctx.enEnvoi.has(t.id) ? "envoi" : "",
    ]
      .filter(Boolean)
      .join(" ");
    return html`<article
      class=${classes}
      tabindex="0"
      data-carte-enfant
      data-ticket=${t.id}
      @click=${this._ouvrir}
      @keydown=${this._touche}
    >
      <span class="tete-carte-enfant">
        ${this._picto(repere)}
        <span class="corps-carte-enfant">
          <span class="titre-enfant">${t.titre}</span>
          ${this._reperes(repere)}
        </span>
      </span>
      ${this.prendre ? this._preneurs() : this._bouton()}
    </article>`;
  }
}

definir("kf-carte-enfant", KfCarteEnfant);
