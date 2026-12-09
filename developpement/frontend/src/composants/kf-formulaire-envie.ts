import { html, nothing } from "lit";
import type { PropertyValues } from "lit";
import { live } from "lit/directives/live.js";
import type { AppelEnvies } from "../api/envies.ts";
import { creerEnvieProposee, modifierEnvieProposee } from "../api/envies.ts";
import type { EnvieProposee, PourEnvie } from "../api/types.ts";
import { definir } from "../definir.ts";
import { titreIdeeEnvie } from "../donnees/envies.ts";
import type { BrouillonEnvie } from "../etat/envies.ts";
import {
  bornerPrix,
  champsEnvie,
  differenceEnvie,
  enfantsCoches,
  ideesLibres,
  PRIX_ENVIE_PROPOSEE_MAX,
  PRIX_ENVIE_PROPOSEE_MIN,
  sansEnfant,
  TITRE_ENVIE_PROPOSEE_MAX,
} from "../etat/envies.ts";
import { enfantsActifs } from "../etat/mode-enfants.ts";
import { textes } from "../textes.ts";
import type { Contexte } from "./contexte.ts";
import { ElementLeger } from "./element-leger.ts";
import { erreursFormulaire } from "./parametres-commun.ts";
import { pictoEnvie } from "./picto-envie.ts";
import "./kf-avatar.ts";
import "./kf-selecteur-picto.ts";

/** Champs du serveur que le formulaire sait montrer sous leur contrôle. */
const CHAMPS_CONNUS = ["titre", "picto", "prix", "pour", "enfants"] as const;

let numero = 0;

/**
 * Formulaire d'une envie proposée (P3-h, analyse 6.4 et 6.5 ; maquettes
 * ParametresEnvies et EnviesMobile) : idées en un toucher (création),
 * picto, titre, prix de 1 à 50 (− et +), « Pour qui » (tous les enfants ou
 * certains), « Une seule fois ». Partagé par la section des Paramètres et la
 * feuille du bas de l'écran « Envies » (compact). Le serveur reste juge.
 */
export class KfFormulaireEnvie extends ElementLeger {
  static override properties = {
    ctx: { attribute: false },
    envie: { attribute: false },
    initial: { attribute: false },
    compact: { type: Boolean },
    _brouillon: { state: true },
    _pictoOuvert: { state: true },
    _envoi: { state: true },
    _erreurs: { state: true },
    _global: { state: true },
  };

  declare ctx: Contexte;
  /** Envie modifiée ; null : création. */
  declare envie: EnvieProposee | null;
  declare initial: BrouillonEnvie;
  /** Version de la feuille du bas (téléphone). */
  declare compact: boolean;
  declare _brouillon: BrouillonEnvie | null;
  declare _pictoOuvert: boolean;
  declare _envoi: boolean;
  declare _erreurs: Record<string, string>;
  declare _global: string | null;
  appel: AppelEnvies = () => Promise.resolve();
  /** Enregistrée par le serveur ; creee : vrai pour une création. */
  surEnregistre: (envie: EnvieProposee, creee: boolean) => void = () => undefined;
  surAnnuler: () => void = () => undefined;
  private readonly _id = `kf-envie-${++numero}`;

  constructor() {
    super();
    this.envie = null;
    this.compact = false;
    this._brouillon = null;
    this._pictoOuvert = false;
    this._envoi = false;
    this._erreurs = {};
    this._global = null;
  }

  protected override willUpdate(changes: PropertyValues<this>): void {
    super.willUpdate(changes);
    // Une autre envie à modifier (ou une nouvelle) : on repart de son initial.
    if (changes.has("initial") && changes.get("initial") !== undefined) {
      this._brouillon = null;
      this._erreurs = {};
      this._global = null;
      this._pictoOuvert = false;
    }
  }

  /** Le brouillon courant (l'initial tant que rien n'a changé). */
  get brouillon(): BrouillonEnvie {
    return this._brouillon ?? this.initial;
  }

  private _maj(champs: Partial<BrouillonEnvie>): void {
    this._brouillon = { ...this.brouillon, ...champs };
    for (const cle of Object.keys(champs)) {
      if (this._erreurs[cle]) this._erreurs = { ...this._erreurs, [cle]: "" };
    }
  }

  private _basculerEnfant(id: string): void {
    const b = this.brouillon;
    this._maj({ enfants: b.enfants.includes(id) ? b.enfants.filter((x) => x !== id) : [...b.enfants, id] });
  }

  private async _enregistrer(e: Event): Promise<void> {
    e.preventDefault();
    const { etat } = this.ctx;
    const b = this.brouillon;
    if (this._envoi || !this.ctx.actif || sansEnfant(b, etat)) return;
    const champs = champsEnvie(b, etat);
    if (!champs.titre) {
      this._erreurs = { ...this._erreurs, titre: textes.parametres.envies.titreObligatoire };
      this.querySelector<HTMLInputElement>(`#${this._id}-titre`)?.focus();
      return;
    }
    this._envoi = true;
    this._global = null;
    this._erreurs = {};
    try {
      if (this.envie) {
        const diff = differenceEnvie(this.envie, champs);
        if (!Object.keys(diff).length) {
          this.surAnnuler();
          return;
        }
        this.surEnregistre(await modifierEnvieProposee(this.appel, this.envie.id, this.envie.version, diff), false);
      } else {
        this.surEnregistre(await creerEnvieProposee(this.appel, champs), true);
      }
    } catch (erreur) {
      const r = erreursFormulaire(erreur, CHAMPS_CONNUS);
      this._erreurs = r.champs;
      this._global = r.global;
    } finally {
      this._envoi = false;
    }
  }

  private _idees() {
    const t = textes.parametres.envies;
    const { libres, deja } = ideesLibres(this.ctx.etat);
    if (!libres.length && !deja) return nothing;
    const b = this.brouillon;
    return html`<div class="idees-envie" role="group" aria-label=${t.idees}>
      <span class="liste-idees">
        <span class="prefixe-idees">${t.ideesPrefixe}</span>
        ${libres.map((i) => {
          const titre = titreIdeeEnvie(i);
          return html`<button
            type="button"
            class="idee-envie"
            data-idee=${i.id}
            aria-pressed=${b.titre === titre ? "true" : "false"}
            @click=${() => this._maj({ titre, picto: i.picto })}
          >
            <span aria-hidden="true">${i.picto}</span>${titre}
          </button>`;
        })}
        ${deja ? html`<span class="aide deja-la">${t.dejaLa(deja)}</span>` : nothing}
      </span>
    </div>`;
  }

  private _pourQui() {
    const t = textes.parametres.envies;
    const b = this.brouillon;
    const choix: [PourEnvie, string][] = [
      ["tous", t.tous],
      ["certains", t.certains],
    ];
    return html`<div class="champ-envie pour-qui">
      <span class="etiquette-champ" id="${this._id}-cible">${t.pourQui}</span>
      <span class="segment-fiche choix-pour" role="radiogroup" aria-labelledby="${this._id}-cible">
        ${choix.map(
          ([valeur, libelle]) => html`<button
            type="button"
            role="radio"
            data-pour=${valeur}
            aria-checked=${b.pour === valeur ? "true" : "false"}
            @click=${() => this._maj({ pour: valeur })}
          >
            ${libelle}
          </button>`,
        )}
      </span>
      ${b.pour === "certains"
        ? html`<span class="enfants-envie" role="group" aria-labelledby="${this._id}-cible">
            ${enfantsActifs(this.ctx.etat).map(
              (m) => html`<button
                type="button"
                class="enfant-envie"
                data-membre=${m.id}
                aria-pressed=${b.enfants.includes(m.id) ? "true" : "false"}
                @click=${() => this._basculerEnfant(m.id)}
              >
                <kf-avatar .membre=${m} .taille=${28}></kf-avatar>${m.prenom}
              </button>`,
            )}
          </span>`
        : nothing}
      ${this._erreurs.enfants || this._erreurs.pour
        ? html`<span class="erreur-champ">${this._erreurs.enfants || this._erreurs.pour}</span>`
        : nothing}
    </div>`;
  }

  private _libelleBouton(): string {
    const t = textes.parametres.envies;
    const { etat } = this.ctx;
    const b = this.brouillon;
    if (sansEnfant(b, etat)) return t.auMoinsUn;
    if (this.envie) return t.enregistrer;
    const prix = bornerPrix(b.prix);
    if (!this.compact) return t.boutonAjouter(prix);
    const noms =
      b.pour === "tous"
        ? null
        : enfantsCoches(b, etat).map((id) => etat.membres.get(id)?.prenom ?? id);
    return textes.enviesParents.ajouterPour(prix, noms);
  }

  override render() {
    const t = textes.parametres.envies;
    const b = this.brouillon;
    const { etat, actif } = this.ctx;
    const prix = bornerPrix(b.prix);
    const bloque = sansEnfant(b, etat);
    return html`<form
      class="formulaire-envie ${this.compact ? "compact" : ""}"
      aria-labelledby="${this._id}-titre-form"
      @submit=${(e: Event) => void this._enregistrer(e)}
    >
      <h3 id="${this._id}-titre-form" class=${this.compact ? "visuellement-cache" : ""}>
        ${this.envie ? t.modifier(this.envie.titre) : t.nouvelle}
      </h3>
      ${this._global ? html`<div class="bandeau erreur" role="alert">${this._global}</div>` : nothing}
      ${this.envie ? nothing : this._idees()}
      <div class="ligne-picto-titre">
        <div class="champ-envie champ-picto-envie">
          <span class="etiquette-champ" aria-hidden="true">${t.pictoLibelle}</span>
          <button
            type="button"
            class="bouton-picto-envie"
            aria-label=${t.picto(b.picto)}
            aria-expanded=${this._pictoOuvert ? "true" : "false"}
            @click=${() => (this._pictoOuvert = !this._pictoOuvert)}
          >
            ${pictoEnvie(b.picto, 48)}
          </button>
        </div>
        <label class="champ-envie champ-titre-envie">
          <span class="etiquette-champ">${this.compact ? t.champTitreCourt : t.champTitre}</span>
          <input
            id="${this._id}-titre"
            class="champ"
            name="titre-envie"
            maxlength=${TITRE_ENVIE_PROPOSEE_MAX}
            placeholder=${t.exemple}
            aria-invalid=${this._erreurs.titre ? "true" : "false"}
            .value=${live(b.titre)}
            @input=${(e: Event) => this._maj({ titre: (e.target as HTMLInputElement).value })}
          />
          ${this._erreurs.titre ? html`<span class="erreur-champ">${this._erreurs.titre}</span>` : nothing}
        </label>
      </div>
      ${this._pictoOuvert
        ? html`<kf-selecteur-picto
            .valeur=${b.picto}
            .origine=${this.envie?.picto ?? null}
            .erreur=${this._erreurs.picto ?? ""}
            .surChoisir=${(p: string | null) => {
              if (p) this._maj({ picto: p });
              this._pictoOuvert = false;
            }}
          ></kf-selecteur-picto>`
        : this._erreurs.picto
          ? html`<span class="erreur-champ">${this._erreurs.picto}</span>`
          : nothing}
      <div class="ligne-prix-pour">
        <div class="champ-envie prix-envie-form" role="group" aria-labelledby="${this._id}-prix">
          <span class="etiquette-champ" id="${this._id}-prix">${this.compact ? t.champPrixCourt : t.champPrix}</span>
          <span class="stepper-prix">
            <button
              type="button"
              class="bouton-icone"
              aria-label=${textes.parametres.options.moinsCher}
              ?disabled=${prix <= PRIX_ENVIE_PROPOSEE_MIN}
              @click=${() => this._maj({ prix: bornerPrix(prix - 1) })}
            >
              −
            </button>
            <output class="valeur-prix" aria-live="polite">${textes.parametres.options.prixEtoiles(prix)}</output>
            <button
              type="button"
              class="bouton-icone"
              aria-label=${textes.parametres.options.plusCher}
              ?disabled=${prix >= PRIX_ENVIE_PROPOSEE_MAX}
              @click=${() => this._maj({ prix: bornerPrix(prix + 1) })}
            >
              +
            </button>
          </span>
          ${this._erreurs.prix ? html`<span class="erreur-champ">${this._erreurs.prix}</span>` : nothing}
        </div>
        ${this._pourQui()}
      </div>
      <label class="case-une-fois">
        <input
          type="checkbox"
          name="une-seule-fois"
          .checked=${live(b.une_seule_fois)}
          @change=${(e: Event) => this._maj({ une_seule_fois: (e.target as HTMLInputElement).checked })}
        />
        <span class="texte-une-fois"
          ><strong>${t.uneSeuleFois}</strong><span class="aide">${t.uneSeuleFoisAide}</span></span
        >
      </label>
      <div class="boutons-envie">
        <button type="submit" class="bouton primaire enregistrer-envie" ?disabled=${bloque || this._envoi || !actif}>
          ${this._envoi ? t.envoi : this._libelleBouton()}
        </button>
        <button type="button" class="bouton annuler-envie" @click=${() => this.surAnnuler()}>${t.fermer}</button>
      </div>
    </form>`;
  }
}

definir("kf-formulaire-envie", KfFormulaireEnvie);
