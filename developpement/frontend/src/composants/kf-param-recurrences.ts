import { html, nothing } from "lit";
import type { Recurrence } from "../api/types.ts";
import { definir } from "../definir.ts";
import { typePicto } from "../etat/picto.ts";
import { carteOuverte, resumeRegle } from "../etat/recurrence.ts";
import { formaterHorodatageCourt } from "../etat/temps.ts";
import { textes } from "../textes.ts";
import type { Contexte } from "./contexte.ts";
import { ElementLeger } from "./element-leger.ts";
import "./kf-confirmation-inline.ts";
import "./kf-icone.ts";
import type { Appel } from "./parametres-commun.ts";
import { erreursFormulaire } from "./parametres-commun.ts";
import { ICONE_REPETER } from "./kf-repeter.ts";

/**
 * Carte « Tâches récurrentes » des Paramètres (lot P3-a, 3.10.5, écart E9) :
 * chaque règle avec son résumé et son état ; arrêter, reprendre, supprimer
 * (avec confirmation). Elle garde visible une règle arrêtée ou terminée
 * dont la dernière carte a été archivée. La liste vient de l'état et se met
 * à jour par les événements ; les résultats ne sont pas appliqués.
 */
export class KfParamRecurrences extends ElementLeger {
  static override properties = {
    ctx: { attribute: false },
    _confirmation: { state: true },
    _erreur: { state: true },
    _envoi: { state: true },
  };

  declare ctx: Contexte;
  /** Règle dont la suppression attend confirmation. */
  declare _confirmation: string | null;
  declare _erreur: string | null;
  declare _envoi: string | null;
  appel: Appel = () => Promise.resolve();
  /** Ouvre la fiche de la carte ouverte (retour au tableau). */
  ouvrirCarte: (ticketId: string) => void = () => undefined;

  constructor() {
    super();
    this._confirmation = null;
    this._erreur = null;
    this._envoi = null;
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

  private _ligne(regle: Recurrence) {
    const t = textes.recurrence;
    const { etat, actif } = this.ctx;
    const occupe = this._envoi !== null || !actif;
    const carte = regle.active ? carteOuverte(regle, etat) : undefined;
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
      </div>
      ${this._confirmation === regle.id
        ? html`<kf-confirmation-inline
            .texte=${t.confirmerSupprimerRegle}
            .libelle=${t.boutonSupprimerRegle}
            .danger=${true}
            .occupe=${this._envoi === regle.id}
            .surConfirmer=${() => void this._envoyer(regle, "recurrence/supprimer")}
            .surAnnuler=${() => (this._confirmation = null)}
          ></kf-confirmation-inline>`
        : html`<div class="boutons-regle">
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
                    aria-describedby=${regle.terminee_le ? `kf-regle-fin-${regle.id}` : nothing}
                    @click=${() => void this._envoyer(regle, "recurrence/activer", { active: true })}
                  >
                    ${t.reprendreCourt}
                  </button>
                  ${regle.terminee_le
                    ? html`<span class="aide aide-reprendre" id=${`kf-regle-fin-${regle.id}`}>${t.reprendreTerminee}</span>`
                    : nothing}`}
            <button
              type="button"
              class="bouton petit texte-erreur supprimer"
              ?disabled=${occupe}
              @click=${() => (this._confirmation = regle.id)}
            >
              ${t.supprimer}
            </button>
          </div>`}
    </li>`;
  }

  override render() {
    const t = textes.recurrence;
    const regles = [...this.ctx.etat.recurrences.values()].sort(
      (a, b) => Number(b.active) - Number(a.active) || a.modele.titre.localeCompare(b.modele.titre, "fr"),
    );
    return html`<section class="carte-param recurrences" aria-labelledby="kf-param-recurrences">
      <div class="tete-param">
        <h2 id="kf-param-recurrences">${t.titreParametres}</h2>
        ${regles.length ? html`<span class="nombre">${regles.length}</span>` : nothing}
      </div>
      ${this._erreur ? html`<div class="bandeau erreur" role="alert">${this._erreur}</div>` : nothing}
      ${regles.length
        ? html`<ul class="liste-regles">
            ${regles.map((r) => this._ligne(r))}
          </ul>`
        : html`<p class="aide">${t.aucune}</p>`}
    </section>`;
  }
}

definir("kf-param-recurrences", KfParamRecurrences);
