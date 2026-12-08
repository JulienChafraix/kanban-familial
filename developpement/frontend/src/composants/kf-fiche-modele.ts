/**
 * P3-e : fiche d'un modèle de tâche (maquette ParametresModeles).
 *
 * Section sous la liste des Paramètres › Modèles de tâches, ou dialogue pour
 * « Enregistrer comme modèle » depuis la fiche d'un ticket. Les champs
 * suivent l'ordre de la maquette ; « En clair » se met à jour à chaque
 * saisie ; « Dans Home Assistant » lit l'entity_id réel du bouton.
 */
import type { TemplateResult } from "lit";
import { html, nothing } from "lit";
import { live } from "lit/directives/live.js";
import { champsErreur, codeErreur, messageServeur } from "../api/erreurs.ts";
import { ERR_CONNECTION_LOST } from "../api/connexion.ts";
import type { Modele, Nature, PourModele, Priorite, TypeEcheanceModele } from "../api/types.ts";
import { definir } from "../definir.ts";
import type { BrouillonModele } from "../etat/modeles.ts";
import {
  champsModele,
  difference,
  echeanceDeType,
  entiteBouton,
  JOURS_MAX,
  NOM_MODELE_MAX,
  resumeEnClair,
} from "../etat/modeles.ts";
import type { EtatEntite } from "../etat/parametres.ts";
import { textes } from "../textes.ts";
import type { Contexte } from "./contexte.ts";
import { clicHorsDialogue, ouvrirDialogue } from "./dialogue.ts";
import { ElementLeger } from "./element-leger.ts";
import type { Appel } from "./parametres-commun.ts";
import { erreurChamp } from "./parametres-commun.ts";
import "./kf-avatar.ts";
import "./kf-confirmation-inline.ts";
import "./kf-selecteur-picto.ts";

/** Champs de la fiche auxquels une erreur du serveur peut être attachée. */
type ChampModele =
  | "titre"
  | "picto"
  | "pour"
  | "membres"
  | "groupe"
  | "echeance"
  | "jours"
  | "heure"
  | "projet"
  | "priorite"
  | "nature"
  | "description";

/** Champ du serveur (error.champs) → champ de la fiche. */
export function champDeLaFiche(brut: string): ChampModele | null {
  const nom = brut.replace(/\[\d+\]/g, "");
  const table: Record<string, ChampModele> = {
    nom: "titre",
    "contenu.titre": "titre",
    "contenu.picto": "picto",
    pour: "pour",
    membres: "membres",
    "contenu.groupe": "groupe",
    echeance: "echeance",
    "echeance.type": "echeance",
    "echeance.jours": "jours",
    "contenu.heure": "heure",
    "contenu.projet": "projet",
    "contenu.priorite": "priorite",
    "contenu.nature": "nature",
    "contenu.description": "description",
  };
  return table[nom] ?? null;
}

const POUR: readonly PourModele[] = ["chacun", "ensemble", "groupe"];
const ECHEANCES: readonly TypeEcheanceModele[] = ["aujourd_hui", "demain", "dans_n_jours", "aucune"];
const PRIORITES: readonly Priorite[] = ["normale", "haute", "basse"];
const NATURES: readonly Nature[] = ["obligatoire", "coup_de_main"];

export class KfFicheModele extends ElementLeger {
  static override properties = {
    ctx: { attribute: false },
    modele: { attribute: false },
    initial: { attribute: false },
    etats: { attribute: false },
    dialogue: { type: Boolean },
    _b: { state: true },
    _erreurs: { state: true },
    _global: { state: true },
    _envoi: { state: true },
    _confirmation: { state: true },
    _conflit: { state: true },
  };

  declare ctx: Contexte;
  /** Modèle édité (null : création). */
  declare modele: Modele | null;
  /** Brouillon à l'ouverture (la fiche le copie). */
  declare initial: BrouillonModele;
  /** hass.states : entité bouton du modèle. */
  declare etats: Readonly<Record<string, EtatEntite>> | null;
  /** Dans un dialogue (« Enregistrer comme modèle ») plutôt que sous la liste. */
  declare dialogue: boolean;
  declare _b: BrouillonModele;
  declare _erreurs: Partial<Record<ChampModele, string>>;
  declare _global: string | null;
  declare _envoi: boolean;
  declare _confirmation: boolean;
  declare _conflit: boolean;
  appel: Appel = () => Promise.resolve();
  surEnregistre: (modele: Modele) => void = () => undefined;
  surSupprime: () => void = () => undefined;
  surFermer: () => void = () => undefined;
  /** « Recharger » après un conflit de version : la fiche repart du modèle actuel. */
  surRecharger: () => void = () => undefined;

  constructor() {
    super();
    this.modele = null;
    this.etats = null;
    this.dialogue = false;
    this._erreurs = {};
    this._global = null;
    this._envoi = false;
    this._confirmation = false;
    this._conflit = false;
  }

  protected override willUpdate(changes: Map<string, unknown>): void {
    if (changes.has("initial")) {
      this._b = JSON.parse(JSON.stringify(this.initial)) as BrouillonModele;
      this._erreurs = {};
      this._global = null;
      this._conflit = false;
      this._confirmation = false;
    }
  }

  /** Des modifications ne sont pas enregistrées. */
  modifiee(): boolean {
    if (!this._b) return false;
    const etat = this.ctx.etat;
    return JSON.stringify(champsModele(this._b, etat)) !== JSON.stringify(champsModele(this.initial, etat));
  }

  private _maj(changement: Partial<BrouillonModele>): void {
    this._b = { ...this._b, ...changement };
  }

  private _majContenu(changement: Partial<BrouillonModele["contenu"]>): void {
    this._b = { ...this._b, contenu: { ...this._b.contenu, ...changement } };
  }

  private _erreur(champ: ChampModele) {
    return erreurChamp(`kf-modele-erreur-${champ}`, this._erreurs[champ]);
  }

  /** Contrôles avant l'envoi (le serveur reste juge). */
  private _verifier(): boolean {
    const t = textes.modeles.fiche;
    const erreurs: Partial<Record<ChampModele, string>> = {};
    if (!this._b.contenu.titre.trim()) erreurs.titre = t.titreObligatoire;
    if (this._b.pour === "groupe" && !this._b.contenu.groupe) erreurs.groupe = t.groupeObligatoire;
    if (this._b.pour !== "groupe" && !this._b.membres.length) erreurs.membres = t.membresObligatoires;
    this._erreurs = erreurs;
    if (Object.keys(erreurs).length) {
      const premier = Object.keys(erreurs)[0];
      void this.updateComplete.then(() =>
        this.querySelector<HTMLElement>(`[data-champ="${premier}"]`)?.focus(),
      );
      return false;
    }
    return true;
  }

  private _refus(erreur: unknown): void {
    const code = codeErreur(erreur);
    if (code === "version_conflict") {
      this._conflit = true;
      return;
    }
    if (code === ERR_CONNECTION_LOST) {
      this._global = `${textes.erreurs.connexionPerdue} : ${textes.erreurs.actionPerdue}`;
      return;
    }
    const message = messageServeur(erreur) ?? textes.erreurs.inattendue;
    const erreurs: Partial<Record<ChampModele, string>> = {};
    for (const brut of champsErreur(erreur)) {
      const champ = champDeLaFiche(brut);
      if (champ) erreurs[champ] ??= message;
    }
    this._erreurs = erreurs;
    this._global = Object.keys(erreurs).length ? null : message;
  }

  private async _enregistrer(e?: Event): Promise<void> {
    e?.preventDefault();
    if (this._envoi || !this._verifier()) return;
    const etat = this.ctx.etat;
    const champs = champsModele(this._b, etat);
    this._envoi = true;
    this._global = null;
    try {
      let resultat: { modele: Modele } | null;
      if (this.modele) {
        const diff = difference(this.modele, champs);
        if (!Object.keys(diff).length) {
          this.surEnregistre(this.modele);
          return;
        }
        resultat = (await this.appel("modele/modifier", {
          modele_id: this.modele.id,
          version: this.modele.version,
          ...diff,
        })) as { modele: Modele } | null;
      } else {
        resultat = (await this.appel("modele/creer", { ...champs })) as { modele: Modele } | null;
      }
      if (resultat?.modele) this.surEnregistre(resultat.modele);
    } catch (erreur) {
      this._refus(erreur);
    } finally {
      this._envoi = false;
    }
  }

  private async _archiver(): Promise<void> {
    const m = this.modele;
    if (!m || this._envoi) return;
    this._envoi = true;
    try {
      const r = (await this.appel("modele/archiver", {
        modele_id: m.id,
        version: m.version,
        archive: !m.archive,
      })) as { modele: Modele } | null;
      if (r?.modele) this.surEnregistre(r.modele);
    } catch (erreur) {
      this._refus(erreur);
    } finally {
      this._envoi = false;
    }
  }

  private async _supprimer(): Promise<void> {
    const m = this.modele;
    if (!m || this._envoi) return;
    this._envoi = true;
    try {
      await this.appel("modele/supprimer", { modele_id: m.id, version: m.version });
      this._confirmation = false;
      this.surSupprime();
    } catch (erreur) {
      this._confirmation = false;
      this._refus(erreur);
    } finally {
      this._envoi = false;
    }
  }

  private _segments<T extends string>(
    id: string,
    libelle: string,
    valeurs: readonly T[],
    courante: T,
    rendu: (v: T) => unknown,
    choisir: (v: T) => void,
    champ: ChampModele,
  ): TemplateResult {
    return html`<div class="champ-fiche">
      <span id=${id} class="etiquette-champ">${libelle}</span>
      <div class="segment-fiche segments-modele" role="radiogroup" aria-labelledby=${id}>
        ${valeurs.map(
          (v, i) => html`<button
            type="button"
            role="radio"
            data-valeur=${v}
            data-champ=${i === 0 ? champ : nothing}
            aria-checked=${v === courante ? "true" : "false"}
            ?disabled=${this._envoi}
            @click=${() => choisir(v)}
          >
            ${rendu(v)}
          </button>`,
        )}
      </div>
      ${this._erreur(champ)}
    </div>`;
  }

  private _qui(): TemplateResult {
    const { etat } = this.ctx;
    const b = this._b;
    const t = textes.modeles.fiche;
    if (b.pour === "groupe") {
      const groupes = [...etat.groupes.values()].filter((g) => !g.archive || g.id === b.contenu.groupe);
      return html`<div class="champ-fiche">
        <label for="kf-modele-groupe">${t.groupe}</label>
        <select
          id="kf-modele-groupe"
          class="champ"
          data-champ="groupe"
          .value=${live(b.contenu.groupe ?? "")}
          @change=${(e: Event) => this._majContenu({ groupe: (e.target as HTMLSelectElement).value || null })}
        >
          <option value="" ?selected=${!b.contenu.groupe}></option>
          ${groupes.map(
            (g) => html`<option value=${g.id} ?selected=${g.id === b.contenu.groupe}>
              ${g.archive ? textes.archives.mention(g.nom) : g.nom}
            </option>`,
          )}
        </select>
        ${this._erreur("groupe")}
      </div>`;
    }
    const membres = [...etat.membres.values()].filter((m) => !m.archive || b.membres.includes(m.id));
    return html`<div class="champ-fiche">
      <span id="kf-modele-membres" class="etiquette-champ">${t.membres}</span>
      <div class="groupe-puces" role="group" aria-labelledby="kf-modele-membres">
        ${membres.map((m, i) => {
          const choisi = b.membres.includes(m.id);
          return html`<button
            type="button"
            class="puce membre"
            data-membre=${m.id}
            data-champ=${i === 0 ? "membres" : nothing}
            aria-pressed=${choisi ? "true" : "false"}
            @click=${() =>
              this._maj({
                membres: choisi
                  ? this._b.membres.filter((x) => x !== m.id)
                  : [...etat.membres.keys()].filter((x) => x === m.id || this._b.membres.includes(x)),
              })}
          >
            <kf-avatar .membre=${m} .taille=${24}></kf-avatar>${m.archive ? textes.modeles.archive(m.prenom) : m.prenom}
          </button>`;
        })}
      </div>
      ${this._erreur("membres")}
    </div>`;
  }

  private _dansHA(): TemplateResult {
    const t = textes.modeles.fiche;
    const m = this.modele;
    let corps: unknown;
    if (!m) corps = t.boutonApres;
    else if (m.archive) corps = t.boutonArchive;
    else {
      const entite = entiteBouton(m.id, this.etats);
      if (!entite) corps = t.boutonApres;
      else {
        const [avant, id, apres] = t.boutonHA(entite, m.nom);
        corps = html`${avant}<code class="entite-bouton">${id}</code>${apres}`;
      }
    }
    return html`<div class="encadre-ha">
      <strong>${t.dansHA}</strong>
      <p>${corps}</p>
    </div>`;
  }

  private _actions(): TemplateResult {
    const t = textes.modeles.fiche;
    const m = this.modele;
    const bloque = this._envoi || !this.ctx.actif;
    if (this._confirmation && m) {
      return html`<div class="actions-modele">
        <kf-confirmation-inline
          .texte=${t.confirmerSupprimer(m.nom)}
          .libelle=${t.boutonSupprimer}
          .danger=${true}
          .occupe=${this._envoi}
          .surConfirmer=${() => void this._supprimer()}
          .surAnnuler=${() => (this._confirmation = false)}
        ></kf-confirmation-inline>
      </div>`;
    }
    return html`<div class="actions-modele">
      <button type="submit" class="bouton primaire enregistrer-modele" ?disabled=${bloque}>
        ${this._envoi ? t.envoi : t.enregistrer}
      </button>
      ${m
        ? html`<button type="button" class="bouton archiver-modele" ?disabled=${bloque} @click=${() => void this._archiver()}>
            ${m.archive ? t.desarchiver : t.archiver}
          </button>`
        : nothing}
      ${this.dialogue
        ? html`<button type="button" class="bouton fermer-modele" @click=${() => this.surFermer()}>${t.fermer}</button>`
        : nothing}
      <span class="espace"></span>
      ${m
        ? html`<button
            type="button"
            class="bouton supprimer-modele"
            ?disabled=${bloque}
            @click=${() => (this._confirmation = true)}
          >
            ${t.supprimer}
          </button>`
        : nothing}
    </div>`;
  }

  private _formulaire(): TemplateResult {
    const { etat } = this.ctx;
    const b = this._b;
    const t = textes.modeles.fiche;
    const projets = [...etat.projets.values()].filter((p) => !p.archive || p.id === b.contenu.projet);
    const sansEcheance = b.echeance.type === "aucune";
    const titreH2 = this.modele ? t.modifier(this.modele.nom) : t.nouveau;
    return html`<form class="fiche-modele-form" novalidate @submit=${(e: Event) => void this._enregistrer(e)}>
      <h2 id="kf-fiche-modele-titre" tabindex="-1">${titreH2}</h2>
      ${this._conflit
        ? html`<div class="bandeau alerte conflit-modele" role="alert">
            ${t.conflit}
            <button type="button" class="bouton petit" @click=${() => this.surRecharger()}>${t.recharger}</button>
          </div>`
        : nothing}
      ${this._global ? html`<div class="bandeau erreur" role="alert">${this._global}</div>` : nothing}
      <div class="ligne-titre-modele">
        <div class="champ-fiche champ-picto">
          <kf-selecteur-picto
            .valeur=${b.contenu.picto}
            .origine=${this.modele?.contenu.picto ?? null}
            .erreur=${this._erreurs.picto ?? ""}
            .surChoisir=${(p: string | null) => this._majContenu({ picto: p })}
          ></kf-selecteur-picto>
        </div>
        <div class="champ-fiche large">
          <label for="kf-modele-titre">${t.titre}</label>
          <input
            id="kf-modele-titre"
            class="champ"
            data-champ="titre"
            maxlength=${NOM_MODELE_MAX}
            required
            aria-invalid=${this._erreurs.titre ? "true" : "false"}
            .value=${live(b.contenu.titre)}
            @input=${(e: Event) => this._majContenu({ titre: (e.target as HTMLInputElement).value })}
          />
          ${this.modele && this.modele.nom !== this.modele.contenu.titre
            ? html`<span class="mention">${t.nomDifferent(this.modele.nom)}</span>`
            : nothing}
          ${this._erreur("titre")}
        </div>
      </div>
      ${this._segments(
        "kf-modele-pour",
        t.pourQui,
        POUR,
        b.pour,
        (v) => html`<span class="libelle-segment">${t.pour[v].libelle}</span><span class="aide-segment">${t.pour[v].aide}</span>`,
        (v) => this._maj({ pour: v }),
        "pour",
      )}
      ${this._qui()}
      <div class="grille-modele">
        <div class="champ-fiche">
          <label for="kf-modele-echeance">${t.echeance}</label>
          <select
            id="kf-modele-echeance"
            class="champ"
            data-champ="echeance"
            .value=${live(b.echeance.type)}
            @change=${(e: Event) =>
              this._maj({
                echeance: echeanceDeType((e.target as HTMLSelectElement).value as TypeEcheanceModele, this._b.echeance),
              })}
          >
            ${ECHEANCES.map(
              (v) => html`<option value=${v} ?selected=${v === b.echeance.type}>${t.echeances[v]}</option>`,
            )}
          </select>
          ${this._erreur("echeance")}
          ${b.echeance.type === "dans_n_jours"
            ? html`<label for="kf-modele-jours" class="sous-champ">${t.jours}</label>
                <input
                  id="kf-modele-jours"
                  class="champ"
                  data-champ="jours"
                  type="number"
                  min="1"
                  max=${JOURS_MAX}
                  .value=${live(String(b.echeance.jours ?? 1))}
                  @input=${(e: Event) => {
                    const n = Number.parseInt((e.target as HTMLInputElement).value, 10);
                    this._maj({ echeance: { type: "dans_n_jours", jours: Number.isNaN(n) ? null : n } });
                  }}
                />
                ${this._erreur("jours")}`
            : nothing}
        </div>
        <div class="champ-fiche">
          <label for="kf-modele-heure">${t.heure}</label>
          <input
            id="kf-modele-heure"
            class="champ"
            data-champ="heure"
            type="time"
            ?disabled=${sansEcheance}
            .value=${live(sansEcheance ? "" : (b.contenu.heure ?? ""))}
            @input=${(e: Event) => this._majContenu({ heure: (e.target as HTMLInputElement).value || null })}
          />
          ${this._erreur("heure")}
        </div>
        <div class="champ-fiche">
          <label for="kf-modele-projet">${t.projet}</label>
          <select
            id="kf-modele-projet"
            class="champ"
            data-champ="projet"
            .value=${live(b.contenu.projet)}
            @change=${(e: Event) => {
              const projet = (e.target as HTMLSelectElement).value;
              // Fiche neuve : la nature suit celle du projet choisi (écart E6).
              const nature = this.modele ? this._b.contenu.nature : (etat.projets.get(projet)?.nature_par_defaut ?? null);
              this._majContenu({ projet, nature });
            }}
          >
            ${projets.map(
              (p) => html`<option value=${p.id} ?selected=${p.id === b.contenu.projet}>
                ${p.archive ? textes.archives.mention(p.nom) : p.nom}
              </option>`,
            )}
          </select>
          ${this._erreur("projet")}
        </div>
        <div class="champ-fiche">
          <label for="kf-modele-priorite">${t.priorite}</label>
          <select
            id="kf-modele-priorite"
            class="champ"
            data-champ="priorite"
            .value=${live(b.contenu.priorite)}
            @change=${(e: Event) => this._majContenu({ priorite: (e.target as HTMLSelectElement).value as Priorite })}
          >
            ${PRIORITES.map(
              (p) => html`<option value=${p} ?selected=${p === b.contenu.priorite}>${t.priorites[p]}</option>`,
            )}
          </select>
        </div>
      </div>
      ${this._segments(
        "kf-modele-nature",
        t.nature,
        NATURES,
        b.contenu.nature ?? "coup_de_main",
        (v) => t.natures[v],
        (v) => this._majContenu({ nature: v }),
        "nature",
      )}
      <div class="champ-fiche">
        <label for="kf-modele-description">${t.description}</label>
        <textarea
          id="kf-modele-description"
          class="champ"
          data-champ="description"
          rows="3"
          .value=${live(b.contenu.description)}
          @input=${(e: Event) => this._majContenu({ description: (e.target as HTMLTextAreaElement).value })}
        ></textarea>
        ${this._erreur("description")}
      </div>
      ${b.contenu.etiquettes.length
        ? html`<div class="etiquettes-modele">
            <span>${t.etiquettes}</span>
            ${b.contenu.etiquettes.map(
              (e) => html`<span class="etiquette"
                >${e}<button
                  type="button"
                  class="retirer-etiquette"
                  aria-label=${t.retirerEtiquette(e)}
                  @click=${() => this._majContenu({ etiquettes: this._b.contenu.etiquettes.filter((x) => x !== e) })}
                >
                  ×
                </button></span
              >`,
            )}
          </div>`
        : nothing}
      <div class="encadre-clair" role="note" aria-labelledby="kf-modele-clair">
        <strong id="kf-modele-clair">${t.enClair}</strong>
        <p class="resume-clair">${resumeEnClair(b, etat)}</p>
      </div>
      ${this._dansHA()} ${this._actions()}
      <p class="mention note-modele">${t.note}</p>
    </form>`;
  }

  override render() {
    if (!this._b) return nothing;
    if (!this.dialogue) {
      return html`<section class="fiche-modele carte-param" aria-labelledby="kf-fiche-modele-titre">
        ${this._formulaire()}
      </section>`;
    }
    // Dialogue natif : il passe au-dessus de la fiche du ticket (elle-même un <dialog> modal).
    return html`<dialog
      class="fiche-modele dialogue-fiche-modele"
      aria-labelledby="kf-fiche-modele-titre"
      @cancel=${(e: Event) => {
        e.preventDefault();
        this.surFermer();
      }}
      @click=${(e: MouseEvent) => clicHorsDialogue(e) && this.surFermer()}
    >
      ${this._formulaire()}
    </dialog>`;
  }

  protected override firstUpdated(): void {
    if (!this.dialogue) return;
    ouvrirDialogue(this.querySelector("dialog"));
    this.querySelector<HTMLElement>("#kf-fiche-modele-titre")?.focus();
  }
}

definir("kf-fiche-modele", KfFicheModele);
