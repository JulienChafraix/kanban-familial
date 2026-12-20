import { html, nothing } from "lit";
import { live } from "lit/directives/live.js";
import { styleMap } from "lit/directives/style-map.js";
import type { Nature, Projet } from "../api/types.ts";
import { definir } from "../definir.ts";
import type { EtatEntite } from "../etat/parametres.ts";
import { differenceObjet, entiteTodoDuProjet, ouvertsDuProjet, PALETTE } from "../etat/parametres.ts";
import { textes } from "../textes.ts";
import { couleurSure } from "../theme.ts";
import type { Contexte } from "./contexte.ts";
import { ElementLeger } from "./element-leger.ts";
import type { Appel } from "./parametres-commun.ts";
import { choixCouleur, erreurChamp, erreursFormulaire } from "./parametres-commun.ts";
import "./kf-confirmation-inline.ts";
import "./kf-icone.ts";
import "./kf-recherche-icone.ts";
import { classeRepliable, contenuRepliable, ouvrirPourAjouter, teteRepliable } from "./repliable.ts";

type FormProjet = Pick<Projet, "nom" | "icone" | "couleur" | "nature_par_defaut">;

const NATURES: readonly Nature[] = ["obligatoire", "coup_de_main"];
const CHAMPS = ["nom", "icone", "couleur", "nature_par_defaut", "archive"] as const;

/** Section « Projets » des Paramètres (P1-d, 8.4). */
export class KfParamProjets extends ElementLeger {
  static override properties = {
    ctx: { attribute: false },
    etats: { attribute: false },
    _edition: { state: true },
    _form: { state: true },
    _erreurs: { state: true },
    _global: { state: true },
    _confirmation: { state: true },
    _envoi: { state: true },
    _icones: { state: true },
    _refusSuppression: { state: true },
    _erreurLigne: { state: true },
  };

  declare ctx: Contexte;
  /** P2-a : hass.states, pour afficher l'entité todo de chaque projet. */
  declare etats: Readonly<Record<string, EtatEntite>> | null;
  declare _edition: string | null;
  declare _form: FormProjet | null;
  declare _erreurs: Record<string, string>;
  declare _global: string | null;
  declare _confirmation: boolean;
  declare _envoi: boolean;
  declare _icones: boolean;
  declare _refusSuppression: boolean;
  declare _erreurLigne: string | null;
  appel: Appel = () => Promise.resolve();

  constructor() {
    super();
    this.etats = null;
    this._edition = null;
    this._form = null;
    this._erreurs = {};
    this._global = null;
    this._confirmation = false;
    this._envoi = false;
    this._icones = false;
    this._refusSuppression = false;
    this._erreurLigne = null;
  }

  ouvrir(id: string | null): void {
    this._erreurs = {};
    this._global = null;
    this._confirmation = false;
    this._icones = false;
    this._refusSuppression = false;
    if (id === null || this._edition === id) {
      this._edition = null;
      this._form = null;
      return;
    }
    const p = id === "nouveau" ? null : this.ctx.etat.projets.get(id);
    this._edition = id;
    this._form = p
      ? { nom: p.nom, icone: p.icone, couleur: p.couleur, nature_par_defaut: p.nature_par_defaut }
      : {
          nom: "",
          icone: "mdi:folder",
          couleur: PALETTE[this.ctx.etat.projets.size % PALETTE.length],
          nature_par_defaut: "coup_de_main",
        };
  }

  private async _executer(action: () => Promise<unknown>): Promise<boolean> {
    this._envoi = true;
    this._global = null;
    try {
      await action();
      return true;
    } catch (erreur) {
      const e = erreursFormulaire(erreur, CHAMPS);
      this._erreurs = e.champs;
      this._global = e.global;
      return false;
    } finally {
      this._envoi = false;
    }
  }

  /** « Tâches par défaut » changée directement sur la ligne du projet. */
  private async _natureLigne(p: Projet, nature: Nature): Promise<void> {
    if (p.nature_par_defaut === nature) return;
    this._erreurLigne = null;
    try {
      await this.appel("projet/modifier", { projet_id: p.id, nature_par_defaut: nature });
    } catch (erreur) {
      this._erreurLigne = erreursFormulaire(erreur, []).global;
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
      ok = await this._executer(() => this.appel("projet/creer", { ...f, nom }));
    } else {
      const p = this.ctx.etat.projets.get(id);
      if (!p) return;
      const diff = differenceObjet(p, { ...f, nom });
      if (!Object.keys(diff).length) {
        this.ouvrir(null);
        return;
      }
      ok = await this._executer(() => this.appel("projet/modifier", { projet_id: id, ...diff }));
    }
    if (ok) this.ouvrir(null);
  }

  private async _archiver(p: Projet): Promise<void> {
    await this._executer(() => this.appel("projet/modifier", { projet_id: p.id, archive: !p.archive }));
    this._refusSuppression = false;
  }

  private async _supprimer(): Promise<void> {
    const id = this._edition;
    if (!id) return;
    this._confirmation = false;
    if (await this._executer(() => this.appel("projet/supprimer", { projet_id: id }))) {
      this.ouvrir(null);
    } else {
      this._refusSuppression = true;
    }
  }

  private _natures(p: Projet) {
    const t = textes.parametres.projets;
    return html`<div class="segment-fiche petit" role="radiogroup" aria-label=${t.natureLibelle(p.nom)}>
      ${NATURES.map(
        (n) => html`<button
          type="button"
          role="radio"
          data-valeur=${n}
          aria-checked=${p.nature_par_defaut === n ? "true" : "false"}
          ?disabled=${!this.ctx.actif}
          @click=${() => void this._natureLigne(p, n)}
        >
          ${n === "coup_de_main" ? textes.natures.coupDeMainEtoile : textes.natures.obligatoire}
        </button>`,
      )}
    </div>`;
  }

  private _formulaire() {
    const f = this._form;
    const id = this._edition;
    if (!f || !id) return nothing;
    const t = textes.parametres.projets;
    const p = id === "nouveau" ? null : (this.ctx.etat.projets.get(id) ?? null);
    return html`<form class="formulaire-param" @submit=${(e: Event) => void this._enregistrer(e)}>
      ${this._global
        ? html`<div class="bandeau erreur" role="alert">
            ${this._global}
            ${this._refusSuppression && p && !p.archive
              ? html`<button type="button" class="bouton petit" @click=${() => void this._archiver(p)}>${t.archiverPlutot}</button>`
              : nothing}
          </div>`
        : nothing}
      <div class="champ-fiche">
        <label for="kf-projet-nom">${t.nom}</label>
        <input
          id="kf-projet-nom"
          class="champ"
          maxlength="200"
          aria-invalid=${this._erreurs.nom ? "true" : "false"}
          .value=${live(f.nom)}
          @input=${(e: Event) => (this._form = { ...(this._form as FormProjet), nom: (e.target as HTMLInputElement).value })}
        />
        ${erreurChamp("kf-projet-nom-erreur", this._erreurs.nom)}
      </div>
      <div class="champ-fiche">
        <span class="etiquette-champ">${t.icone}</span>
        <div class="ligne-icone">
          <span class="icone-projet-param" style=${styleMap({ color: couleurSure(f.couleur) })}
            ><kf-icone .icone=${f.icone}></kf-icone></span
          ><code class="mono">${f.icone}</code>
          <button type="button" class="bouton petit" aria-expanded=${this._icones ? "true" : "false"} @click=${() => (this._icones = !this._icones)}>
            ${textes.fiche.chercherIcone}
          </button>
        </div>
        ${this._icones
          ? html`<kf-recherche-icone
              .valeur=${f.icone}
              .surChoisir=${(nom: string) => {
                this._form = { ...(this._form as FormProjet), icone: nom };
                this._icones = false;
              }}
            ></kf-recherche-icone>`
          : nothing}
        ${erreurChamp("kf-projet-icone-erreur", this._erreurs.icone)}
      </div>
      ${choixCouleur("kf-projet-couleur", f.couleur, (c) => (this._form = { ...(this._form as FormProjet), couleur: c }), this._erreurs.couleur)}
      <div class="champ-fiche">
        <span id="kf-projet-lbl-nature" class="etiquette-champ">${t.natureParDefaut}</span>
        <div class="segment-fiche" role="radiogroup" aria-labelledby="kf-projet-lbl-nature">
          ${NATURES.map(
            (n) => html`<button
              type="button"
              role="radio"
              data-valeur=${n}
              aria-checked=${f.nature_par_defaut === n ? "true" : "false"}
              @click=${() => (this._form = { ...(this._form as FormProjet), nature_par_defaut: n })}
            >
              ${n === "coup_de_main" ? textes.natures.coupDeMainEtoile : textes.natures.obligatoire}
            </button>`,
          )}
        </div>
      </div>
      ${this._confirmation
        ? html`<kf-confirmation-inline
            .texte=${t.confirmerSuppression(p?.nom ?? "")}
            .libelle=${textes.parametres.supprimer}
            .danger=${true}
            .occupe=${this._envoi}
            .surConfirmer=${() => void this._supprimer()}
            .surAnnuler=${() => (this._confirmation = false)}
          ></kf-confirmation-inline>`
        : html`<div class="boutons">
            ${p
              ? html`<button type="button" class="bouton texte-erreur" ?disabled=${this._envoi || !this.ctx.actif} @click=${() => (this._confirmation = true)}>
                    ${textes.parametres.supprimer}
                  </button>
                  <button type="button" class="bouton" ?disabled=${this._envoi || !this.ctx.actif} @click=${() => void this._archiver(p)}>
                    ${p.archive ? t.desarchiver : t.archiver}
                  </button>`
              : nothing}
            <span class="espace"></span>
            <button type="button" class="bouton" @click=${() => this.ouvrir(null)}>${textes.parametres.annuler}</button>
            <button type="submit" class="bouton primaire" ?disabled=${this._envoi || !this.ctx.actif}>${textes.parametres.enregistrer}</button>
          </div>`}
    </form>`;
  }

  /** P2-a : entité todo du projet (trouvée par son attribut projet_id). */
  private _entite(projetId: string) {
    const id = entiteTodoDuProjet(this.etats, projetId);
    return id
      ? html`<span class="entite-todo mono" title=${textes.parametres.projets.entite(id)}>${id}</span>`
      : nothing;
  }

  override render() {
    const t = textes.parametres.projets;
    const { etat } = this.ctx;
    const panneaux = this.ctx.panneaux;
    const id = "param:projets";
    const projets = [...etat.projets.values()];
    const nouveau = () => {
      if (ouvrirPourAjouter(this.ctx, id, this._edition !== null)) this.ouvrir("nouveau");
    };
    const contenu = html`${this._erreurLigne ? html`<div class="bandeau erreur" role="alert">${this._erreurLigne}</div>` : nothing}
      ${this._edition === "nouveau" ? this._formulaire() : nothing}
      ${projets.map(
        (p) => html`<div class="ligne-param ligne-projet-param" data-projet=${p.id}>
            <span class="pastille grande" style=${styleMap({ background: couleurSure(p.couleur) })}></span>
            <span class="icone-projet-param" style=${styleMap({ color: couleurSure(p.couleur) })}><kf-icone .icone=${p.icone}></kf-icone></span>
            <span class="nom-param"
              >${p.nom}<span class="detail-param">${t.ouverts(ouvertsDuProjet(etat, p.id))}</span>
              ${p.archive ? html`<span class="mention">${t.archive}</span>` : nothing}</span
            >
            ${this._entite(p.id)}
            <span class="nature-ligne"><span class="etiquette-filtre">${t.natureParDefaut}</span>${this._natures(p)}</span>
            <button
              type="button"
              class="bouton petit"
              aria-expanded=${this._edition === p.id ? "true" : "false"}
              aria-label=${t.modifierNom(p.nom)}
              @click=${() => this.ouvrir(p.id)}
            >
              ${textes.parametres.modifier}
            </button>
          </div>
          ${this._edition === p.id ? this._formulaire() : nothing}`,
      )}
      <p class="aide">${t.note}</p>`;
    return html`<section class="carte-param${classeRepliable(panneaux, id)}" aria-labelledby="kf-param-projets">
      ${teteRepliable(panneaux, {
        id,
        classe: "tete-param",
        titreId: "kf-param-projets",
        titre: t.titre,
        resume: projets.filter((p) => !p.archive).map((p) => p.nom).join(", "),
        actions: html`<button type="button" class="bouton petit" ?disabled=${!this.ctx.actif} @click=${nouveau}>${t.nouveau}</button>`,
      })}
      ${contenuRepliable(panneaux, id, contenu)}
    </section>`;
  }
}

definir("kf-param-projets", KfParamProjets);
