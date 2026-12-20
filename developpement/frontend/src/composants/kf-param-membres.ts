import { html, nothing } from "lit";
import { live } from "lit/directives/live.js";
import type { Destinataire, Membre, Role, UtilisateurHA } from "../api/types.ts";
import { definir } from "../definir.ts";
import { codeErreur } from "../api/erreurs.ts";
import type { PersonneHA } from "../etat/parametres.ts";
import {
  compteProposePourPersonne,
  differenceObjet,
  estPersonValide,
  historiqueMembre,
  PALETTE,
  ticketsOuvertsMembre,
  utilisateursLiables,
} from "../etat/parametres.ts";
import { membresActifs } from "../etat/vues.ts";
import { textes } from "../textes.ts";
import type { Contexte } from "./contexte.ts";
import { ElementLeger } from "./element-leger.ts";
import type { Appel } from "./parametres-commun.ts";
import {
  choixCouleur,
  erreurChamp,
  erreursFormulaire,
  listeTicketsOuverts,
} from "./parametres-commun.ts";
import type { ChoixAvatar } from "./kf-choix-avatar.ts";
import "./kf-avatar.ts";
import "./kf-choix-avatar.ts";
import "./kf-confirmation-inline.ts";
import { classeRepliable, contenuRepliable, ouvrirPourAjouter, teteRepliable } from "./repliable.ts";

type FormMembre = Pick<Membre, "prenom" | "role" | "couleur" | "avatar" | "person" | "utilisateur_id"> & {
  /** P3-b : avatar kawaii (null : aucun). */
  avatar_kawaii: string | null;
};

const CHAMPS = ["prenom", "role", "couleur", "avatar", "avatar_kawaii", "person", "utilisateur_id"] as const;

/** Section « Membres » des Paramètres (P1-d, 8.2). */
export class KfParamMembres extends ElementLeger {
  static override properties = {
    ctx: { attribute: false },
    utilisateurs: { attribute: false },
    personnes: { attribute: false },
    destinataires: { attribute: false },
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
  declare utilisateurs: UtilisateurHA[] | null;
  declare personnes: PersonneHA[] | null;
  /** P2-b : téléphones des parents (null : pas encore lus). */
  declare destinataires: Destinataire[] | null;
  /** Membre ouvert, « nouveau », ou null. */
  declare _edition: string | null;
  declare _form: FormMembre | null;
  declare _erreurs: Record<string, string>;
  declare _global: string | null;
  declare _confirmation: boolean;
  /** P2-a : confirmation « Archiver » affichée. */
  declare _archivage: boolean;
  /** P2-a : dernier refus du serveur (suppression ou archivage), pour l'aide. */
  declare _refus: "supprimer" | "archiver" | null;
  /** P2-a : titres des tickets ouverts, après un refus d'archivage. */
  declare _ouverts: string[] | null;
  declare _envoi: boolean;
  appel: Appel = () => Promise.resolve();

  constructor() {
    super();
    this.utilisateurs = null;
    this.personnes = null;
    this.destinataires = null;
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

  /** Ouvre le formulaire d'un membre (« nouveau » pour un ajout). */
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
    const m = id === "nouveau" ? null : this.ctx.etat.membres.get(id);
    this._edition = id;
    this._form = m
      ? { prenom: m.prenom, role: m.role, couleur: m.couleur, avatar: m.avatar, avatar_kawaii: m.avatar_kawaii ?? null, person: m.person, utilisateur_id: m.utilisateur_id }
      : { prenom: "", role: "enfant", couleur: PALETTE[[...this.ctx.etat.membres.values()].length % PALETTE.length], avatar: null, avatar_kawaii: null, person: null, utilisateur_id: null };
  }

  /** Démonstration : tente la suppression d'un membre (refus attendu). */
  async supprimerDirectement(id: string): Promise<void> {
    this.ouvrir(id);
    await this._supprimer();
  }

  /** P2-a, démonstration : ouvre la fiche et la confirmation « Archiver ». */
  demanderArchivage(id: string): void {
    this.ouvrir(id);
    this._archivage = true;
  }

  /** P2-a, démonstration : tente l'archivage (refus attendu s'il a des tickets). */
  async archiverDirectement(id: string): Promise<void> {
    this.ouvrir(id);
    await this._archiver();
  }

  private _maj(changements: Partial<FormMembre>): void {
    if (!this._form) return;
    this._form = { ...this._form, ...changements };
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
      const e = erreursFormulaire(erreur, CHAMPS);
      this._erreurs = e.champs;
      this._global = e.global;
      if (refus && codeErreur(erreur) === "conflict") this._refus = refus;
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
      if (f.avatar_kawaii) champs.avatar_kawaii = f.avatar_kawaii;
      if (f.utilisateur_id && f.role === "parent") champs.utilisateur_id = f.utilisateur_id;
      ok = await this._executer(() => this.appel("membre/creer", champs));
    } else {
      const m = this.ctx.etat.membres.get(id);
      if (!m) return;
      // avatar_kawaii absent (serveur plus ancien) : comparé comme null.
      const diff = differenceObjet(
        { ...m, avatar_kawaii: m.avatar_kawaii ?? null },
        { ...f, prenom: f.prenom.trim() },
      );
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
    if (await this._executer(() => this.appel("membre/supprimer", { membre_id: id }), "supprimer")) {
      this.ouvrir(null);
    }
  }

  /** P2-a : archive le membre ouvert ; un refus liste ses tickets ouverts. */
  private async _archiver(): Promise<void> {
    const id = this._edition;
    if (!id || id === "nouveau") return;
    this._archivage = false;
    const ok = await this._executer(
      () => this.appel("membre/archiver", { membre_id: id, archive: true }),
      "archiver",
    );
    if (ok) {
      this.ouvrir(null);
      return;
    }
    if (this._refus === "archiver") {
      this._ouverts = ticketsOuvertsMembre(this.ctx.etat, id).map((t) => t.titre);
    }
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
    const apercu: Membre = { id: "apercu", prenom: f.prenom || "?", role: f.role, couleur: f.couleur, avatar: null, avatar_kawaii: null, person: null, utilisateur_id: null, archive: false };
    const proposerArchivage = this._refus === "supprimer" && m !== null && !soi;
    return html`<form class="formulaire-param" @submit=${(e: Event) => void this._enregistrer(e)}>
      ${this._global
        ? html`<div class="bandeau erreur refus-param" role="alert">
            <span>${this._global}</span>
            ${listeTicketsOuverts(this._ouverts)}
            ${proposerArchivage
              ? html`<span class="aide">${t.historiqueAide}</span>
                  <button type="button" class="bouton petit proposer-archiver" @click=${() => (this._archivage = true)}>
                    ${textes.parametres.archiver}
                  </button>`
              : nothing}
          </div>`
        : nothing}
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
        <kf-choix-avatar
          etiquette="kf-membre-lbl-avatar"
          .apercu=${apercu}
          .actuel=${m?.avatar ?? null}
          .valeur=${{ avatar: f.avatar, avatar_kawaii: f.avatar_kawaii }}
          .surChoisir=${(c: ChoixAvatar) => this._maj(c)}
        ></kf-choix-avatar>
        ${erreurChamp("kf-membre-avatar-erreur", this._erreurs.avatar_kawaii ?? this._erreurs.avatar)}
      </div>
      ${this._champPersonne(soi, m)} ${this._champCompte(soi, m)}
      ${historique ? html`<p class="aide">${t.historique}</p>` : nothing}
      ${this._archivage
        ? html`<kf-confirmation-inline
            class="confirmer-archiver"
            .texte=${t.confirmerArchivage(m?.prenom ?? "")}
            .libelle=${textes.parametres.archiver}
            .occupe=${this._envoi}
            .surConfirmer=${() => void this._archiver()}
            .surAnnuler=${() => (this._archivage = false)}
          ></kf-confirmation-inline>`
        : this._confirmation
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
                </button>
                <button
                  type="button"
                  class="bouton archiver"
                  ?disabled=${soi || this._envoi || !this.ctx.actif}
                  title=${soi ? t.soiArchiver : ""}
                  @click=${() => (this._archivage = true)}
                >
                  ${textes.parametres.archiver}
                </button>`
              : nothing}
            <span class="espace"></span>
            <button type="button" class="bouton" @click=${() => this.ouvrir(null)}>${textes.parametres.annuler}</button>
            <button type="submit" class="bouton primaire" ?disabled=${this._envoi || !this.ctx.actif}>${textes.parametres.enregistrer}</button>
          </div>`}
    </form>`;
  }

  /** P2-b : « Notifications : 2 téléphones » sous un parent (maquette). */
  private _telephones(m: Membre) {
    if (m.role !== "parent" || this.destinataires === null) return nothing;
    const n = this.destinataires.find((d) => d.membre_id === m.id)?.cibles.length ?? 0;
    const t = textes.parametres.membres;
    return html`<span class="notif-membre">${n ? t.telephones(n) : t.aucunTelephone}</span>`;
  }

  override render() {
    const t = textes.parametres.membres;
    // P2-a : les archivés sont dans la carte « Archivés ».
    const membres = membresActifs(this.ctx.etat);
    // « + Ajouter un membre » est grisé pendant un envoi : la ligne du nouveau
    // membre peut arriver (événement) avant la réponse, et un clic refermerait
    // alors le formulaire encore ouvert (relecture P4).
    const p = this.ctx.panneaux;
    const id = "param:membres";
    const ajouter = () => {
      if (ouvrirPourAjouter(this.ctx, id, this._edition !== null)) this.ouvrir("nouveau");
    };
    const contenu = html`${this._edition === "nouveau" ? html`<div class="ligne-param ouverte"><strong>${t.nouveau}</strong></div>${this._formulaire()}` : nothing}
      ${membres.map(
        (m) => html`<div class="ligne-param" data-membre=${m.id}>
            <kf-avatar .membre=${m} .taille=${36}></kf-avatar>
            <span class="nom-param">${m.prenom}<span class="badge-role ${m.role}">${m.role === "parent" ? t.parent : t.enfant}</span></span>
            <span class="detail-param ${m.person ? "mono" : ""}">${m.person ?? (m.role === "enfant" && !m.utilisateur_id ? t.sansCompte : "")}${this._telephones(m)}</span>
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
      )}`;
    return html`<section class="carte-param${classeRepliable(p, id)}" aria-labelledby="kf-param-membres">
      ${teteRepliable(p, {
        id,
        classe: "tete-param",
        titreId: "kf-param-membres",
        titre: t.titre,
        nombre: html`<span class="nombre">${membres.length}</span>`,
        resume: membres.map((m) => m.prenom).join(", "),
        actions: html`<button type="button" class="bouton petit" ?disabled=${this._envoi || !this.ctx.actif} @click=${ajouter}>${t.ajouter}</button>`,
      })}
      ${contenuRepliable(p, id, contenu)}
    </section>`;
  }
}

definir("kf-param-membres", KfParamMembres);
