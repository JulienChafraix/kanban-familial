import { html, nothing } from "lit";
import type { PropertyValues } from "lit";
import { repeat } from "lit/directives/repeat.js";
import type { AppelEnvies } from "../api/envies.ts";
import { archiverEnvieProposee } from "../api/envies.ts";
import { texteServeur } from "../api/erreurs.ts";
import type { EnvieProposee, Ticket } from "../api/types.ts";
import { definir } from "../definir.ts";
import type { BrouillonEnvie } from "../etat/envies.ts";
import { brouillonNouveau, cibleTexte, enfantsVises, enviesParPrix } from "../etat/envies.ts";
import { textes } from "../textes.ts";
import type { Contexte } from "./contexte.ts";
import { clicHorsDialogue, ouvrirDialogue } from "./dialogue.ts";
import { ElementLeger } from "./element-leger.ts";
import { ideesAValider, prenomsDesAuteurs } from "./kf-idees-a-valider.ts";
import { pictoEnvie } from "./picto-envie.ts";
import type { KfFormulaireEnvie } from "./kf-formulaire-envie.ts";
import "./kf-formulaire-envie.ts";
import "./kf-idees-a-valider.ts";
import { classeRepliable, contenuRepliable, teteRepliable } from "./repliable.ts";

/** P3-m : identifiants des deux blocs (etat/panneaux.ts). */
const A_REPONDRE = "envies:a-repondre";
const PROPOSEES = "envies:proposees";

/** Action d'un message (« Annuler »), libellé relu dans la langue courante. */
export interface ActionMessage {
  libelle: () => string;
  faire: () => void;
}

/** Envies en attente d'une réponse (réservées, dans Idées), la plus ancienne d'abord. */
export function enviesARepondre(tickets: Iterable<Ticket>): Ticket[] {
  return ideesAValider(tickets).filter((t) => t.envie?.etat === "reservee");
}

/**
 * Écran « Envies » d'un parent (P3-h, analyse 6.5 ; maquette EnviesMobile),
 * ouvert par le bouton « Envies » de « À valider » : « À répondre » (les
 * envies demandées, « Oui » / « Pas maintenant »), la liste des envies
 * proposées triée par prix avec « Gérer » (Paramètres), et « Ajouter une
 * envie » (feuille du bas, formulaire compact ; message avec « Annuler »).
 */
export class KfEnviesParents extends ElementLeger {
  static override properties = {
    ctx: { attribute: false },
    _feuille: { state: true },
    _initial: { state: true },
  };

  declare ctx: Contexte;
  /** Feuille « Ajouter une envie » ouverte. */
  declare _feuille: boolean;
  declare _initial: BrouillonEnvie | null;
  appel: AppelEnvies = () => Promise.resolve();
  informer: (texte: () => string, action?: ActionMessage) => void = () => undefined;
  surRetour: () => void = () => undefined;
  surGerer: () => void = () => undefined;

  constructor() {
    super();
    this._feuille = false;
    this._initial = null;
  }

  protected override updated(changes: PropertyValues<this>): void {
    super.updated(changes);
    const feuille = this.querySelector<HTMLDialogElement>("dialog.feuille-envie");
    if (feuille && !feuille.open) {
      ouvrirDialogue(feuille);
      // Le titre reçoit le focus une fois le formulaire rendu.
      const form = feuille.querySelector<KfFormulaireEnvie>("kf-formulaire-envie");
      void form?.updateComplete.then(() => form.querySelector<HTMLInputElement>("input[name=titre-envie]")?.focus());
    }
  }

  /** Ouvre la feuille « Ajouter une envie » (aussi pour la démonstration). */
  ouvrirFeuille(): void {
    this._initial = brouillonNouveau(this.ctx.etat);
    this._feuille = true;
  }

  private _fermerFeuille(): void {
    this._feuille = false;
    this._initial = null;
    void this.updateComplete.then(() => this.querySelector<HTMLElement>(".ajouter-envie-flottant")?.focus());
  }

  private _ajoutee(e: EnvieProposee): void {
    const etat = this.ctx.etat;
    const noms = enfantsVises(e, etat).map((m) => m.prenom);
    const { titre, prix } = e;
    this._fermerFeuille();
    this.informer(() => textes.enviesParents.ajouteeVue(titre, prix, noms), {
      libelle: () => textes.parametres.envies.annuler,
      faire: () => void this._annuler(e),
    });
  }

  /** « Annuler » : l'envie ajoutée est retirée (archivée). */
  private async _annuler(e: EnvieProposee): Promise<void> {
    const actuelle = this.ctx.etat.enviesProposees?.get(e.id) ?? e;
    try {
      await archiverEnvieProposee(this.appel, e.id, Math.max(actuelle.version, e.version), true);
    } catch (erreur) {
      const texte = texteServeur(erreur) ?? textes.erreurs.inattendue;
      this.informer(() => texte);
    }
  }

  private _ligne(e: EnvieProposee) {
    const t = textes.parametres.envies;
    const meta = `${cibleTexte(e, this.ctx.etat)}${e.une_seule_fois ? ` · ${t.uneSeuleFoisCourt}` : ""}`;
    return html`<li class="ligne-envie-parent" data-envie=${e.id}>
      ${pictoEnvie(e.picto, 40)}
      <span class="textes-envie">
        <span class="titre-envie-param">${e.titre}</span>
        <span class="cible-envie">${meta}</span>
      </span>
      <span class="puce-prix-envie" role="img" aria-label=${t.prix(e.prix)}
        >${textes.enviesParents.prixCourt(e.prix)}</span
      >
    </li>`;
  }

  private _feuilleHtml() {
    if (!this._feuille || !this._initial) return nothing;
    const t = textes.enviesParents;
    return html`<dialog
      class="feuille-envie"
      aria-labelledby="kf-titre-feuille-envie"
      @cancel=${(e: Event) => {
        e.preventDefault();
        this._fermerFeuille();
      }}
      @click=${(e: MouseEvent) => clicHorsDialogue(e) && this._fermerFeuille()}
    >
      <div class="corps-feuille-envie">
        <div class="tete-feuille-envie">
          <h2 id="kf-titre-feuille-envie">${textes.parametres.envies.ajouter}</h2>
          <button type="button" class="lien gerer-envies" @click=${() => this.surGerer()}>${t.gerer}</button>
          <button type="button" class="bouton petit fermer-feuille" @click=${() => this._fermerFeuille()}>
            ${t.fermer}
          </button>
        </div>
        <kf-formulaire-envie
          compact
          .ctx=${this.ctx}
          .envie=${null}
          .initial=${this._initial}
          .appel=${this.appel}
          .surEnregistre=${(e: EnvieProposee) => this._ajoutee(e)}
          .surAnnuler=${() => this._fermerFeuille()}
        ></kf-formulaire-envie>
      </div>
    </dialog>`;
  }

  override render() {
    const t = textes.enviesParents;
    const { etat } = this.ctx;
    const demandes = enviesARepondre(etat.tickets.values());
    const envies = enviesParPrix(etat);
    const p = this.ctx.panneaux;
    return html`<section class="envies-parents" aria-labelledby="kf-titre-envies-parents">
      <div class="tete-envies-parents">
        <h1 id="kf-titre-envies-parents">${t.titre}</h1>
        <span class="espace"></span>
        <button type="button" class="lien retour-mes-taches" @click=${() => this.surRetour()}>${t.mesTaches}</button>
      </div>
      <p class="intro-envies">${t.intro}</p>
      <section class="bloc a-repondre${classeRepliable(p, A_REPONDRE)}" aria-labelledby="kf-titre-a-repondre">
        ${teteRepliable(p, {
          id: A_REPONDRE,
          classe: "tete-colonne",
          titreId: "kf-titre-a-repondre",
          titre: t.aRepondre,
          nombre: html`<span class="nombre" role="img" aria-label=${t.aRepondreAria(demandes.length)}
            >${demandes.length}</span
          >`,
          resume: demandes.length ? prenomsDesAuteurs(demandes, etat) : t.rien,
        })}
        ${contenuRepliable(
          p,
          A_REPONDRE,
          demandes.length
            ? repeat(
                demandes,
                (d) => d.id,
                (d) => html`<kf-ligne-a-valider .ctx=${this.ctx} .ticket=${d}></kf-ligne-a-valider>`,
              )
            : html`<p class="aide">${t.rien}</p>`,
        )}
      </section>
      <section
        class="bloc liste-envies-parents${classeRepliable(p, PROPOSEES)}"
        aria-labelledby="kf-titre-envies-proposees"
      >
        ${teteRepliable(p, {
          id: PROPOSEES,
          classe: "tete-colonne",
          titreId: "kf-titre-envies-proposees",
          titre: t.proposees,
          nombre: html`<span class="mention">${textes.parametres.envies.nombre(envies.length)}</span>`,
          actions: html`<button type="button" class="lien gerer-envies" @click=${() => this.surGerer()}>
            ${t.gerer}
          </button>`,
        })}
        ${contenuRepliable(
          p,
          PROPOSEES,
          html`<p class="aide">${t.triees}</p>
            ${envies.length
              ? html`<ul class="liste-envies-parent">
                  ${repeat(
                    envies,
                    (e) => e.id,
                    (e) => this._ligne(e),
                  )}
                </ul>`
              : html`<p class="aide">${textes.parametres.envies.listeVide(etat.reglages.prix_envie)}</p>`}`,
        )}
      </section>
      <button
        type="button"
        class="bouton primaire ajouter-envie-flottant"
        aria-haspopup="dialog"
        aria-expanded=${this._feuille ? "true" : "false"}
        ?disabled=${!this.ctx.actif}
        @click=${() => this.ouvrirFeuille()}
      >
        + ${textes.parametres.envies.ajouter}
      </button>
      ${this._feuilleHtml()}
    </section>`;
  }
}

definir("kf-envies-parents", KfEnviesParents);
