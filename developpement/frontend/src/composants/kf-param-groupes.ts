import { html, nothing } from "lit";
import { live } from "lit/directives/live.js";
import { codeErreur } from "../api/erreurs.ts";
import type { Groupe } from "../api/types.ts";
import { definir } from "../definir.ts";
import { historiqueGroupe, ticketsOuvertsGroupe } from "../etat/parametres.ts";
import { groupesActifs, membresActifs } from "../etat/vues.ts";
import { textes } from "../textes.ts";
import type { Contexte } from "./contexte.ts";
import { ElementLeger } from "./element-leger.ts";
import type { Appel } from "./parametres-commun.ts";
import { erreurChamp, erreursFormulaire, listeTicketsOuverts } from "./parametres-commun.ts";
import "./kf-avatar.ts";
import "./kf-confirmation-inline.ts";
import { classeRepliable, contenuRepliable, ouvrirPourAjouter, teteRepliable } from "./repliable.ts";

interface FormGroupe {
  nom: string;
  membres: string[];
}

/** Section « Groupes » des Paramètres (P1-d, 8.3). */
export class KfParamGroupes extends ElementLeger {
  static override properties = {
    ctx: { attribute: false },
    _edition: { state: true },
    _form: { state: true },
    _erreurs: { state: true },
    _global: { state: true },
    _confirmation: { state: true },
    _archivage: { state: true },
    _refus: { state: true },
    _ouverts: { state: true },
    _envoi: { state: true },
  };

  declare ctx: Contexte;
  declare _edition: string | null;
  declare _form: FormGroupe | null;
  declare _erreurs: Record<string, string>;
  declare _global: string | null;
  declare _confirmation: boolean;
  /** P2-a : confirmation « Archiver » d'un groupe libre. */
  declare _archivage: boolean;
  declare _refus: "supprimer" | "archiver" | null;
  declare _ouverts: string[] | null;
  declare _envoi: boolean;
  appel: Appel = () => Promise.resolve();

  constructor() {
    super();
    this._edition = null;
    this._form = null;
    this._erreurs = {};
    this._global = null;
    this._confirmation = false;
    this._archivage = false;
    this._refus = null;
    this._ouverts = null;
    this._envoi = false;
  }

  ouvrir(id: string | null): void {
    this._erreurs = {};
    this._global = null;
    this._confirmation = false;
    this._archivage = false;
    this._refus = null;
    this._ouverts = null;
    if (id === null || this._edition === id) {
      this._edition = null;
      this._form = null;
      return;
    }
    const g = id === "nouveau" ? null : this.ctx.etat.groupes.get(id);
    this._edition = id;
    this._form = g ? { nom: g.nom, membres: [...g.membres] } : { nom: "", membres: [] };
  }

  private async _executer(
    action: () => Promise<unknown>,
    refus: "supprimer" | "archiver" | null = null,
  ): Promise<boolean> {
    this._envoi = true;
    this._global = null;
    this._refus = null;
    this._ouverts = null;
    try {
      await action();
      return true;
    } catch (erreur) {
      const e = erreursFormulaire(erreur, ["nom", "membres"]);
      this._erreurs = e.champs;
      this._global = e.global;
      if (refus && codeErreur(erreur) === "conflict") this._refus = refus;
      return false;
    } finally {
      this._envoi = false;
    }
  }

  /** P2-a, démonstration : ouvre la fiche d'un groupe et sa confirmation. */
  demanderArchivage(id: string): void {
    this.ouvrir(id);
    this._archivage = true;
  }

  /** P2-a : archive le groupe libre ouvert ; un refus liste ses tickets ouverts. */
  private async _archiver(): Promise<void> {
    const id = this._edition;
    if (!id || id === "nouveau") return;
    this._archivage = false;
    const ok = await this._executer(
      () => this.appel("groupe/archiver", { groupe_id: id, archive: true }),
      "archiver",
    );
    if (ok) {
      this.ouvrir(null);
      return;
    }
    if (this._refus === "archiver") {
      this._ouverts = ticketsOuvertsGroupe(this.ctx.etat, id).map((t) => t.titre);
    }
  }

  private async _enregistrer(e: Event): Promise<void> {
    e.preventDefault();
    const f = this._form;
    const id = this._edition;
    if (!f || !id) return;
    const nom = f.nom.trim();
    if (!nom) {
      this._erreurs = { nom: textes.parametres.nomVide };
      return;
    }
    let ok: boolean;
    if (id === "nouveau") {
      ok = await this._executer(() => this.appel("groupe/creer", { nom, membres: f.membres }));
    } else {
      const g = this.ctx.etat.groupes.get(id);
      if (!g) return;
      const champs: Record<string, unknown> = {};
      if (nom !== g.nom) champs.nom = nom;
      if (g.regle_auto === null && JSON.stringify(f.membres) !== JSON.stringify(g.membres)) {
        champs.membres = f.membres;
      }
      if (!Object.keys(champs).length) {
        this.ouvrir(null);
        return;
      }
      ok = await this._executer(() => this.appel("groupe/modifier", { groupe_id: id, ...champs }));
    }
    if (ok) this.ouvrir(null);
  }

  private async _supprimer(): Promise<void> {
    const id = this._edition;
    if (!id) return;
    this._confirmation = false;
    if (await this._executer(() => this.appel("groupe/supprimer", { groupe_id: id }), "supprimer")) {
      this.ouvrir(null);
    }
  }

  private _regle(g: Groupe): string {
    const r = textes.parametres.groupes.regles;
    return g.regle_auto ? r[g.regle_auto] : r.libre;
  }

  private _formulaire() {
    const f = this._form;
    const id = this._edition;
    if (!f || !id) return nothing;
    const t = textes.parametres.groupes;
    const g = id === "nouveau" ? null : (this.ctx.etat.groupes.get(id) ?? null);
    const parDefaut = g?.regle_auto != null;
    return html`<form class="formulaire-param" @submit=${(e: Event) => void this._enregistrer(e)}>
      ${this._global
        ? html`<div class="bandeau erreur refus-param" role="alert">
            <span>${this._global}</span>
            ${listeTicketsOuverts(this._ouverts)}
            ${this._refus === "supprimer" && g && !parDefaut
              ? html`<span class="aide">${t.refusAide}</span>
                  <button type="button" class="bouton petit proposer-archiver" @click=${() => (this._archivage = true)}>
                    ${textes.parametres.archiver}
                  </button>`
              : nothing}
          </div>`
        : nothing}
      ${parDefaut ? html`<p class="aide">${t.parDefaut}</p>` : nothing}
      <div class="champ-fiche">
        <label for="kf-groupe-nom">${t.nom}</label>
        <input
          id="kf-groupe-nom"
          class="champ"
          maxlength="200"
          aria-invalid=${this._erreurs.nom ? "true" : "false"}
          .value=${live(f.nom)}
          @input=${(e: Event) => (this._form = { ...(this._form as FormGroupe), nom: (e.target as HTMLInputElement).value })}
        />
        ${erreurChamp("kf-groupe-nom-erreur", this._erreurs.nom)}
      </div>
      ${parDefaut
        ? nothing
        : html`<fieldset class="champ-fiche cases">
            <legend class="etiquette-champ">${t.membres}</legend>
            ${membresActifs(this.ctx.etat).map(
              (m) => html`<label class="case-membre">
                <input
                  type="checkbox"
                  .checked=${f.membres.includes(m.id)}
                  @change=${(e: Event) => {
                    const coche = (e.target as HTMLInputElement).checked;
                    this._form = {
                      ...(this._form as FormGroupe),
                      membres: coche
                        ? [...(this._form as FormGroupe).membres, m.id]
                        : (this._form as FormGroupe).membres.filter((x) => x !== m.id),
                    };
                  }}
                />
                <kf-avatar .membre=${m} .taille=${24}></kf-avatar>${m.prenom}
              </label>`,
            )}
          </fieldset>`}
      ${g && !parDefaut && historiqueGroupe(this.ctx.etat, g.id)
        ? html`<p class="aide">${t.refusAide}</p>`
        : nothing}
      ${this._archivage
        ? html`<kf-confirmation-inline
            class="confirmer-archiver"
            .texte=${t.confirmerArchivage(g?.nom ?? "")}
            .libelle=${textes.parametres.archiver}
            .occupe=${this._envoi}
            .surConfirmer=${() => void this._archiver()}
            .surAnnuler=${() => (this._archivage = false)}
          ></kf-confirmation-inline>`
        : this._confirmation
        ? html`<kf-confirmation-inline
            .texte=${t.confirmerSuppression(g?.nom ?? "")}
            .libelle=${textes.parametres.supprimer}
            .danger=${true}
            .occupe=${this._envoi}
            .surConfirmer=${() => void this._supprimer()}
            .surAnnuler=${() => (this._confirmation = false)}
          ></kf-confirmation-inline>`
        : html`<div class="boutons">
            ${g && !parDefaut
              ? html`<button type="button" class="bouton texte-erreur" ?disabled=${this._envoi || !this.ctx.actif} @click=${() => (this._confirmation = true)}>
                  ${textes.parametres.supprimer}
                </button>
                <button type="button" class="bouton archiver" ?disabled=${this._envoi || !this.ctx.actif} @click=${() => (this._archivage = true)}>
                  ${textes.parametres.archiver}
                </button>`
              : nothing}
            <span class="espace"></span>
            <button type="button" class="bouton" @click=${() => this.ouvrir(null)}>${textes.parametres.annuler}</button>
            <button type="submit" class="bouton primaire" ?disabled=${this._envoi || !this.ctx.actif}>${textes.parametres.enregistrer}</button>
          </div>`}
    </form>`;
  }

  override render() {
    const t = textes.parametres.groupes;
    const { etat } = this.ctx;
    const p = this.ctx.panneaux;
    const id = "param:groupes";
    const groupes = groupesActifs(etat);
    const creer = () => {
      if (ouvrirPourAjouter(this.ctx, id, this._edition !== null)) this.ouvrir("nouveau");
    };
    const contenu = html`${this._edition === "nouveau" ? this._formulaire() : nothing}
      ${groupes.map(
        (g) => html`<div class="ligne-param" data-groupe=${g.id}>
            <span class="nom-param">${g.nom}</span>
            <span class="avatars">
              ${g.membres.map((id) => {
                const m = etat.membres.get(id);
                return m ? html`<kf-avatar .membre=${m} .taille=${26}></kf-avatar>` : nothing;
              })}
            </span>
            <span class="detail-param">${this._regle(g)}</span>
            <button
              type="button"
              class="bouton petit"
              aria-expanded=${this._edition === g.id ? "true" : "false"}
              aria-label=${t.modifierNom(g.nom)}
              @click=${() => this.ouvrir(g.id)}
            >
              ${textes.parametres.modifier}
            </button>
          </div>
          ${this._edition === g.id ? this._formulaire() : nothing}`,
      )}`;
    return html`<section class="carte-param${classeRepliable(p, id)}" aria-labelledby="kf-param-groupes">
      ${teteRepliable(p, {
        id,
        classe: "tete-param",
        titreId: "kf-param-groupes",
        titre: t.titre,
        resume: groupes.map((g) => g.nom).join(", "),
        actions: html`<button type="button" class="bouton petit" ?disabled=${!this.ctx.actif} @click=${creer}>${t.creer}</button>`,
      })}
      ${contenuRepliable(p, id, contenu)}
    </section>`;
  }
}

definir("kf-param-groupes", KfParamGroupes);
