import { html, nothing } from "lit";
import { live } from "lit/directives/live.js";
import type { Groupe } from "../api/types.ts";
import { definir } from "../definir.ts";
import { historiqueGroupe } from "../etat/parametres.ts";
import { textes } from "../textes.ts";
import type { Contexte } from "./contexte.ts";
import { ElementLeger } from "./element-leger.ts";
import type { Appel } from "./parametres-commun.ts";
import { erreurChamp, erreursFormulaire } from "./parametres-commun.ts";
import "./kf-avatar.ts";
import "./kf-confirmation-inline.ts";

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
    _envoi: { state: true },
  };

  declare ctx: Contexte;
  declare _edition: string | null;
  declare _form: FormGroupe | null;
  declare _erreurs: Record<string, string>;
  declare _global: string | null;
  declare _confirmation: boolean;
  declare _envoi: boolean;
  appel: Appel = () => Promise.resolve();

  constructor() {
    super();
    this._edition = null;
    this._form = null;
    this._erreurs = {};
    this._global = null;
    this._confirmation = false;
    this._envoi = false;
  }

  ouvrir(id: string | null): void {
    this._erreurs = {};
    this._global = null;
    this._confirmation = false;
    if (id === null || this._edition === id) {
      this._edition = null;
      this._form = null;
      return;
    }
    const g = id === "nouveau" ? null : this.ctx.etat.groupes.get(id);
    this._edition = id;
    this._form = g ? { nom: g.nom, membres: [...g.membres] } : { nom: "", membres: [] };
  }

  private async _executer(action: () => Promise<unknown>): Promise<boolean> {
    this._envoi = true;
    this._global = null;
    try {
      await action();
      return true;
    } catch (erreur) {
      const e = erreursFormulaire(erreur, ["nom", "membres"]);
      this._erreurs = e.champs;
      this._global = e.global;
      return false;
    } finally {
      this._envoi = false;
    }
  }

  private async _enregistrer(e: Event): Promise<void> {
    e.preventDefault();
    const f = this._form;
    const id = this._edition;
    if (!f || !id) return;
    const nom = f.nom.trim();
    if (!nom) {
      this._erreurs = { nom: textes.fiche.erreurs.titreVide.replace("titre", "nom") };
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
    if (await this._executer(() => this.appel("groupe/supprimer", { groupe_id: id }))) this.ouvrir(null);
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
        ? html`<div class="bandeau erreur" role="alert">${this._global}<br />${t.refusAide}</div>`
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
            ${[...this.ctx.etat.membres.values()].map(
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
      ${this._confirmation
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
    return html`<section class="carte-param" aria-labelledby="kf-param-groupes">
      <div class="tete-param">
        <h2 id="kf-param-groupes">${t.titre}</h2>
        <span class="espace"></span>
        <button type="button" class="bouton petit" ?disabled=${!this.ctx.actif} @click=${() => this.ouvrir("nouveau")}>${t.creer}</button>
      </div>
      ${this._edition === "nouveau" ? this._formulaire() : nothing}
      ${[...etat.groupes.values()].map(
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
      )}
    </section>`;
  }
}

definir("kf-param-groupes", KfParamGroupes);
