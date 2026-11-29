import { html, nothing } from "lit";
import { live } from "lit/directives/live.js";
import type { Membre, Role, UtilisateurHA } from "../api/types.ts";
import { definir } from "../definir.ts";
import type { PersonneHA } from "../etat/parametres.ts";
import {
  compteProposePourPersonne,
  differenceObjet,
  estPersonValide,
  historiqueMembre,
  PALETTE,
  utilisateursLiables,
} from "../etat/parametres.ts";
import { textes } from "../textes.ts";
import type { Contexte } from "./contexte.ts";
import { ElementLeger } from "./element-leger.ts";
import type { Appel } from "./parametres-commun.ts";
import { choixCouleur, erreurChamp, erreursFormulaire } from "./parametres-commun.ts";
import "./kf-avatar.ts";
import "./kf-confirmation-inline.ts";

type FormMembre = Pick<Membre, "prenom" | "role" | "couleur" | "avatar" | "person" | "utilisateur_id">;

const CHAMPS = ["prenom", "role", "couleur", "avatar", "person", "utilisateur_id"] as const;

/** Section « Membres » des Paramètres (P1-d, 8.2). */
export class KfParamMembres extends ElementLeger {
  static override properties = {
    ctx: { attribute: false },
    utilisateurs: { attribute: false },
    personnes: { attribute: false },
    _edition: { state: true },
    _form: { state: true },
    _erreurs: { state: true },
    _global: { state: true },
    _confirmation: { state: true },
    _envoi: { state: true },
  };

  declare ctx: Contexte;
  declare utilisateurs: UtilisateurHA[] | null;
  declare personnes: PersonneHA[] | null;
  /** Membre ouvert, « nouveau », ou null. */
  declare _edition: string | null;
  declare _form: FormMembre | null;
  declare _erreurs: Record<string, string>;
  declare _global: string | null;
  declare _confirmation: boolean;
  declare _envoi: boolean;
  appel: Appel = () => Promise.resolve();

  constructor() {
    super();
    this.utilisateurs = null;
    this.personnes = null;
    this._edition = null;
    this._form = null;
    this._erreurs = {};
    this._global = null;
    this._confirmation = false;
    this._envoi = false;
  }

  /** Ouvre le formulaire d'un membre (« nouveau » pour un ajout). */
  ouvrir(id: string | null): void {
    this._erreurs = {};
    this._global = null;
    this._confirmation = false;
    if (id === null || this._edition === id) {
      this._edition = null;
      this._form = null;
      return;
    }
    const m = id === "nouveau" ? null : this.ctx.etat.membres.get(id);
    this._edition = id;
    this._form = m
      ? { prenom: m.prenom, role: m.role, couleur: m.couleur, avatar: m.avatar, person: m.person, utilisateur_id: m.utilisateur_id }
      : { prenom: "", role: "enfant", couleur: PALETTE[[...this.ctx.etat.membres.values()].length % PALETTE.length], avatar: null, person: null, utilisateur_id: null };
  }

  /** Démonstration : tente la suppression d'un membre (refus attendu). */
  async supprimerDirectement(id: string): Promise<void> {
    this.ouvrir(id);
    await this._supprimer();
  }

  private _maj(changements: Partial<FormMembre>): void {
    if (!this._form) return;
    this._form = { ...this._form, ...changements };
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

  private async _enregistrer(e: Event): Promise<void> {
    e.preventDefault();
    const f = this._form;
    const id = this._edition;
    if (!f || !id) return;
    if (!f.prenom.trim()) {
      this._erreurs = { prenom: textes.parametres.membres.prenomVide };
      return;
    }
    if (f.person && !estPersonValide(f.person)) {
      this._erreurs = { person: textes.parametres.membres.personneTexte };
      return;
    }
    let ok: boolean;
    if (id === "nouveau") {
      const champs: Record<string, unknown> = { prenom: f.prenom.trim(), role: f.role, couleur: f.couleur };
      if (f.person) champs.person = f.person;
      if (f.utilisateur_id && f.role === "parent") champs.utilisateur_id = f.utilisateur_id;
      ok = await this._executer(() => this.appel("membre/creer", champs));
    } else {
      const m = this.ctx.etat.membres.get(id);
      if (!m) return;
      const diff = differenceObjet(m, { ...f, prenom: f.prenom.trim() });
      if (!Object.keys(diff).length) {
        this.ouvrir(null);
        return;
      }
      ok = await this._executer(() => this.appel("membre/modifier", { membre_id: id, ...diff }));
    }
    if (ok) this.ouvrir(null);
  }

  private async _supprimer(): Promise<void> {
    const id = this._edition;
    if (!id || id === "nouveau") return;
    this._confirmation = false;
    if (await this._executer(() => this.appel("membre/supprimer", { membre_id: id }))) this.ouvrir(null);
  }

  private _champCompte(soi: boolean, m: Membre | null) {
    const f = this._form as FormMembre;
    const t = textes.parametres.membres;
    if (f.role === "enfant") {
      // Les enfants n'ont pas de compte (décision du 28/11) ; un lien existant se retire.
      return html`<div class="champ-fiche">
        <span class="etiquette-champ">${t.compte}</span>
        <span class="aide">${t.enfantSansCompte}</span>
        ${f.utilisateur_id
          ? html`<span class="ligne-lien"
              >${t.lieA(this.utilisateurs?.find((u) => u.id === f.utilisateur_id)?.nom ?? f.utilisateur_id)}
              <button type="button" class="bouton petit" ?disabled=${soi} @click=${() => this._maj({ utilisateur_id: null })}>
                ${t.delier}
              </button></span
            >`
          : nothing}
      </div>`;
    }
    const liste = utilisateursLiables(m, this.utilisateurs ?? []);
    return html`<div class="champ-fiche">
      <label for="kf-membre-compte">${t.compte}</label>
      <select
        id="kf-membre-compte"
        class="champ"
        ?disabled=${soi || this.utilisateurs === null}
        aria-invalid=${this._erreurs.utilisateur_id ? "true" : "false"}
        aria-describedby=${this._erreurs.utilisateur_id ? "kf-membre-compte-erreur" : nothing}
        .value=${live(f.utilisateur_id ?? "")}
        @change=${(e: Event) => this._maj({ utilisateur_id: (e.target as HTMLSelectElement).value || null })}
      >
        <option value="" ?selected=${!f.utilisateur_id}>${t.aucunCompte}</option>
        ${liste.map(
          (c) => html`<option value=${c.id} ?disabled=${c.raison !== null} ?selected=${c.id === f.utilisateur_id}>
            ${c.nom}${c.raison ? ` (${c.raison})` : ""}
          </option>`,
        )}
      </select>
      ${this.utilisateurs === null ? html`<span class="aide">${textes.parametres.chargement}</span>` : nothing}
      ${erreurChamp("kf-membre-compte-erreur", this._erreurs.utilisateur_id)}
    </div>`;
  }

  private _champPersonne(soi: boolean, m: Membre | null) {
    const f = this._form as FormMembre;
    const t = textes.parametres.membres;
    const erreur = this._erreurs.person;
    if (this.personnes === null) {
      return html`<div class="champ-fiche">
        <label for="kf-membre-personne">${t.personne}</label>
        <input
          id="kf-membre-personne"
          class="champ mono"
          placeholder=${t.personneTexte}
          aria-invalid=${erreur ? "true" : "false"}
          .value=${live(f.person ?? "")}
          @input=${(e: Event) => this._maj({ person: (e.target as HTMLInputElement).value.trim() || null })}
        />
        ${erreurChamp("kf-membre-personne-erreur", erreur)}
      </div>`;
    }
    return html`<div class="champ-fiche">
      <label for="kf-membre-personne">${t.personne}</label>
      <select
        id="kf-membre-personne"
        class="champ"
        aria-invalid=${erreur ? "true" : "false"}
        .value=${live(f.person ?? "")}
        @change=${(e: Event) => {
          const id = (e.target as HTMLSelectElement).value || null;
          const personne = this.personnes?.find((p) => p.entityId === id);
          const propose = soi || f.role !== "parent" ? null : compteProposePourPersonne(personne, m, this.utilisateurs ?? []);
          this._maj(propose ? { person: id, utilisateur_id: propose } : { person: id });
        }}
      >
        <option value="" ?selected=${!f.person}>${t.aucune}</option>
        ${this.personnes.map(
          (p) => html`<option value=${p.entityId} ?selected=${p.entityId === f.person}>${p.nom} (${p.entityId})</option>`,
        )}
      </select>
      ${erreurChamp("kf-membre-personne-erreur", erreur)}
    </div>`;
  }

  private _formulaire() {
    const f = this._form;
    const id = this._edition;
    if (!f || !id) return nothing;
    const t = textes.parametres.membres;
    const m = id === "nouveau" ? null : (this.ctx.etat.membres.get(id) ?? null);
    const soi = m !== null && m.id === this.ctx.acteur.membreId;
    const historique = m ? historiqueMembre(this.ctx.etat, m.id) : false;
    const apercu = { id: "apercu", prenom: f.prenom || "?", role: f.role, couleur: f.couleur, avatar: null, person: null, utilisateur_id: null };
    return html`<form class="formulaire-param" @submit=${(e: Event) => void this._enregistrer(e)}>
      ${this._global ? html`<div class="bandeau erreur" role="alert">${this._global}${historique ? html`<br />${t.historiqueAide}` : nothing}</div>` : nothing}
      ${soi ? html`<p class="aide">${t.soiMeme}</p>` : nothing}
      <div class="champ-fiche">
        <label for="kf-membre-prenom">${t.prenom}</label>
        <input
          id="kf-membre-prenom"
          class="champ"
          maxlength="200"
          aria-invalid=${this._erreurs.prenom ? "true" : "false"}
          aria-describedby=${this._erreurs.prenom ? "kf-membre-prenom-erreur" : nothing}
          .value=${live(f.prenom)}
          @input=${(e: Event) => this._maj({ prenom: (e.target as HTMLInputElement).value })}
        />
        ${erreurChamp("kf-membre-prenom-erreur", this._erreurs.prenom)}
      </div>
      <div class="champ-fiche">
        <span id="kf-membre-lbl-role" class="etiquette-champ">${t.role}</span>
        <div class="segment-fiche" role="radiogroup" aria-labelledby="kf-membre-lbl-role">
          ${(["parent", "enfant"] as Role[]).map(
            (r) => html`<button
              type="button"
              role="radio"
              data-valeur=${r}
              aria-checked=${f.role === r ? "true" : "false"}
              ?disabled=${soi && r === "enfant"}
              @click=${() => this._maj({ role: r })}
            >
              ${r === "parent" ? t.parent : t.enfant}
            </button>`,
          )}
        </div>
        ${erreurChamp("kf-membre-role-erreur", this._erreurs.role)}
      </div>
      ${choixCouleur("kf-membre-couleur", f.couleur, (c) => this._maj({ couleur: c }), this._erreurs.couleur)}
      <div class="champ-fiche">
        <span id="kf-membre-lbl-avatar" class="etiquette-champ">${t.avatar}</span>
        <div class="choix-avatar" role="radiogroup" aria-labelledby="kf-membre-lbl-avatar">
          <button type="button" role="radio" class="avatar-choix" aria-checked=${f.avatar === null ? "true" : "false"} @click=${() => this._maj({ avatar: null })}>
            <kf-avatar .membre=${apercu} .taille=${40}></kf-avatar>${t.initiales}
          </button>
          ${m?.avatar
            ? html`<button type="button" role="radio" class="avatar-choix" aria-checked=${f.avatar === m.avatar ? "true" : "false"} @click=${() => this._maj({ avatar: m.avatar })}>
                <kf-avatar .membre=${m} .taille=${40}></kf-avatar>${t.avatarActuel}
              </button>`
            : nothing}
          <div class="kawaii" aria-disabled="true">
            <span class="etiquette-champ">${t.kawaii}</span>
            <span class="badge-bientot">${textes.fiche.bientot}</span>
            <span class="aide">${t.kawaiiAide}</span>
          </div>
        </div>
      </div>
      ${this._champPersonne(soi, m)} ${this._champCompte(soi, m)}
      ${historique ? html`<p class="aide">${t.historique}</p>` : nothing}
      ${this._confirmation
        ? html`<kf-confirmation-inline
            .texte=${t.confirmerSuppression(m?.prenom ?? "")}
            .libelle=${textes.parametres.supprimer}
            .danger=${true}
            .occupe=${this._envoi}
            .surConfirmer=${() => void this._supprimer()}
            .surAnnuler=${() => (this._confirmation = false)}
          ></kf-confirmation-inline>`
        : html`<div class="boutons">
            ${m
              ? html`<button type="button" class="bouton texte-erreur" ?disabled=${soi || this._envoi || !this.ctx.actif} title=${soi ? t.soiMeme : ""} @click=${() => (this._confirmation = true)}>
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
    const t = textes.parametres.membres;
    const membres = [...this.ctx.etat.membres.values()];
    return html`<section class="carte-param" aria-labelledby="kf-param-membres">
      <div class="tete-param">
        <h2 id="kf-param-membres">${t.titre}</h2>
        <span class="nombre">${membres.length}</span>
        <span class="espace"></span>
        <button type="button" class="bouton petit" ?disabled=${!this.ctx.actif} @click=${() => this.ouvrir("nouveau")}>${t.ajouter}</button>
      </div>
      ${this._edition === "nouveau" ? html`<div class="ligne-param ouverte"><strong>${t.nouveau}</strong></div>${this._formulaire()}` : nothing}
      ${membres.map(
        (m) => html`<div class="ligne-param" data-membre=${m.id}>
            <kf-avatar .membre=${m} .taille=${36}></kf-avatar>
            <span class="nom-param">${m.prenom}<span class="badge-role ${m.role}">${m.role === "parent" ? t.parent : t.enfant}</span></span>
            <span class="detail-param ${m.person ? "mono" : ""}">${m.person ?? (m.role === "enfant" && !m.utilisateur_id ? t.sansCompte : "")}</span>
            <button
              type="button"
              class="bouton petit"
              aria-expanded=${this._edition === m.id ? "true" : "false"}
              aria-label=${t.modifierNom(m.prenom)}
              @click=${() => this.ouvrir(m.id)}
            >
              ${textes.parametres.modifier}
            </button>
          </div>
          ${this._edition === m.id ? this._formulaire() : nothing}`,
      )}
    </section>`;
  }
}

definir("kf-param-membres", KfParamMembres);
