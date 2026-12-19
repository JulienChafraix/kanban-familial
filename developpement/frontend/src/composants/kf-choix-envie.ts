import { html, nothing } from "lit";
import type { PropertyValues } from "lit";
import { repeat } from "lit/directives/repeat.js";
import { manqueErreur, traduireErreur } from "../api/erreurs.ts";
import type { EnviesDuJour } from "../etat/etoiles.ts";
import type { CompteEtoiles, EnvieProposee, Membre } from "../api/types.ts";
import { definir } from "../definir.ts";
import { peutProposerEnvie } from "../etat/droits.ts";
import { demandeEnCours, enviesPour } from "../etat/envies.ts";
import {
  compteVisible,
  disponibleAffiche,
  enviesDuJour,
  manque,
  reserveAffiche,
  semaineAffichee,
} from "../etat/etoiles.ts";
import { textes } from "../textes.ts";
import type { Contexte } from "./contexte.ts";
import { ouvrirDialogue } from "./dialogue.ts";
import { ElementLeger } from "./element-leger.ts";
import {
  etoile,
  etoileEnvie,
  iconeAmpoule,
  iconeEnvoi,
  iconeHausse,
  iconeRetour,
  iconeSablier,
} from "./icones-enfants.ts";
import { annonceFini, jetonsEnvies } from "./limite-envies.ts";
import { pictoEnvie } from "./picto-envie.ts";
import "./kf-avatar.ts";

/** Cases de la tirelire : 6 par rangée, au moins 12. */
export function casesTirelire(dispo: number, reserve: number): number {
  return Math.min(60, Math.max(12, Math.ceil((dispo + reserve) / 6) * 6));
}

/** État d'une tuile : à portée, trop chère, déjà demandée, au repos (P3-k : c'est tout pour aujourd'hui). */
export type EtatTuile = "portee" | "loin" | "demandee" | "repos";

/** Étoiles d'une envie : celles que l'enfant a, puis celles qui manquent (pointillé). */
function etoilesDe(prix: number, dispo: number, demandee: boolean, taille: number) {
  return Array.from({ length: Math.max(0, prix) }, (_, i) =>
    etoileEnvie(taille, demandee ? "reservee" : i < dispo ? "pleine" : "manquante"),
  );
}

/**
 * « Choisis une envie » (P3-h, analyse 6.2 ; maquette EnviesEnfant), plein
 * écran, sur la tablette, la carte murale et le téléphone d'un enfant : à
 * gauche « Ma tirelire » ; à droite les envies proposées par les parents
 * qui visent cet enfant, de la moins chère à la plus chère. À portée : vive ;
 * trop chère : grisée, avec « encore N » et les étoiles qui manquent en
 * pointillé (rien à lire) ; déjà demandée : « Demandée », inerte. En bas,
 * « J'ai une autre envie » (l'écriture libre, au prix d'une envie écrite).
 *
 * Toucher une envie à portée ouvre la confirmation ; « Je la demande ! »
 * envoie son identifiant seul (le serveur prend titre, picto et prix). Un
 * parent voit le même écran en lecture.
 *
 * P3-k : avec une limite d'envies par jour, une rangée de jetons dit combien
 * il en reste ; limite atteinte, un bandeau le dit et tout est au repos.
 */
export class KfChoixEnvie extends ElementLeger {
  static override properties = {
    ctx: { attribute: false },
    membre: { attribute: false },
    _choisie: { state: true },
    _fait: { state: true },
    _envoi: { state: true },
    _erreur: { state: true },
  };

  declare ctx: Contexte;
  declare membre: Membre;
  /** Envie dont la confirmation est ouverte. */
  declare _choisie: string | null;
  /** Envie demandée (« Demandé ! »), gardée telle qu'elle était à la demande. */
  declare _fait: EnvieProposee | null;
  declare _envoi: boolean;
  /** Message d'erreur, recalculé au rendu dans la langue courante. */
  declare _erreur: (() => string) | null;
  /** « Je la demande ! » : envie/proposer avec envie_proposee_id. */
  demander: (envieId: string) => Promise<unknown> = () => Promise.resolve();
  surRetour: () => void = () => undefined;
  /** P3-k : le bandeau est affiché dans la confirmation ouverte. */
  private _finiConfirme = false;
  /** « J'ai une autre envie » : l'écriture libre. */
  surAutre: () => void = () => undefined;

  constructor() {
    super();
    this._choisie = null;
    this._fait = null;
    this._envoi = false;
    this._erreur = null;
  }

  protected override updated(changes: PropertyValues<this>): void {
    super.updated(changes);
    const dialogue = this.querySelector<HTMLDialogElement>("dialog.confirmer-envie");
    const fini = dialogue?.querySelector(".bandeau-fini") != null;
    // P3-k : la limite tombe, « Je la demande ! » (qui avait le focus) disparaît.
    const tombe = fini && !this._finiConfirme;
    this._finiConfirme = fini;
    if (!dialogue) return;
    const ouverture = !dialogue.open;
    if (ouverture) ouvrirDialogue(dialogue);
    // À l'ouverture, et quand « Demandé ! » remplace la confirmation.
    if (ouverture || tombe || (changes.has("_fait") && this._fait)) {
      dialogue.querySelector<HTMLElement>("[data-focus]")?.focus();
    }
  }

  /** Peut-il demander ? L'enfant lui-même, boîte à idées ouverte et étoiles actives. */
  private _peutDemander(): boolean {
    const { acteur, etat } = this.ctx;
    return peutProposerEnvie(acteur, etat.reglages) && acteur.membreId === this.membre.id;
  }

  private _envieChoisie(): EnvieProposee | null {
    if (this._fait) return this._fait;
    if (!this._choisie) return null;
    return enviesPour(this.ctx.etat, this.membre.id).find((e) => e.id === this._choisie) ?? null;
  }

  /**
   * P3-k : envies d'aujourd'hui ; null sans limite, ou quand la boîte à idées
   * est fermée (son message l'emporte).
   */
  private _jour(compte: CompteEtoiles | null): EnviesDuJour | null {
    return this.ctx.etat.reglages.boite_a_idees ? enviesDuJour(compte, this.ctx.maintenant) : null;
  }

  private _toucher(e: EnvieProposee, etat: EtatTuile): void {
    if (!this._peutDemander() || etat === "demandee" || etat === "repos") return;
    this._erreur = null;
    this._fait = null;
    this._choisie = e.id;
  }

  private _fermer(): void {
    this._choisie = null;
    this._fait = null;
    this._erreur = null;
  }

  private async _demander(e: EnvieProposee): Promise<void> {
    if (this._envoi || !this.ctx.actif) return;
    this._envoi = true;
    this._erreur = null;
    try {
      await this.demander(e.id);
      this._fait = e;
    } catch (erreur) {
      const n = manqueErreur(erreur);
      this._erreur = () =>
        n !== null ? textes.enfants.mesEtoiles.insuffisantes(n) : traduireErreur(erreur, false).texte;
    } finally {
      this._envoi = false;
    }
  }

  private _etatTuile(
    e: EnvieProposee,
    compte: CompteEtoiles | null,
    fini: boolean,
  ): { etat: EtatTuile; manque: number } {
    if (demandeEnCours(this.ctx.etat, this.membre.id, e.id)) return { etat: "demandee", manque: 0 };
    // P3-k : gagner des étoiles n'y changerait rien aujourd'hui.
    if (fini) return { etat: "repos", manque: 0 };
    const il = manque(compte, e.prix);
    return { etat: il > 0 ? "loin" : "portee", manque: il };
  }

  private _tuile(e: EnvieProposee, compte: CompteEtoiles | null, peut: boolean, fini: boolean) {
    const t = textes.enfants.envies;
    const { etat, manque: il } = this._etatTuile(e, compte, fini);
    // Au repos, les étoiles du prix sont normales : aucune n'est « manquante ».
    const dispo = etat === "repos" ? e.prix : disponibleAffiche(compte);
    // Trop chère : grisée mais touchable (la confirmation courte dit « encore N »).
    const inerte = !peut || etat === "demandee" || etat === "repos";
    const taille = e.prix > 12 ? 16 : 22;
    return html`<button
      type="button"
      class="tuile-envie ${etat}"
      data-envie=${e.id}
      aria-disabled=${inerte ? "true" : "false"}
      aria-label=${etat === "repos"
        ? textes.enfants.limite.tuile(e.titre, e.prix)
        : t.tuile(e.titre, e.prix, etat === "demandee", il)}
      @click=${() => this._toucher(e, etat)}
    >
      <span class="haut-tuile">
        ${pictoEnvie(e.picto, 84, etat === "loin" ? "terne" : "")}
        <span class="prix-tuile" aria-hidden="true">
          <span class="nombre-prix">${e.prix}${etoileEnvie(30, etat === "loin" ? "manquante" : "pleine")}</span>
          ${etat === "loin"
            ? html`<span class="encore-tuile">${t.encore(il)}${etoileEnvie(18, "manquante")}</span>`
            : nothing}
          ${etat === "demandee"
            ? html`<span class="badge-demandee">${iconeSablier(16)}${t.demandee}</span>`
            : nothing}
        </span>
      </span>
      <span class="titre-tuile">${e.titre}</span>
      <span class="etoiles-tuile" aria-hidden="true">${etoilesDe(e.prix, dispo, etat === "demandee", taille)}</span>
    </button>`;
  }

  private _tirelire(compte: CompteEtoiles | null) {
    const t = textes.enfants.envies;
    const m = textes.enfants.mesEtoiles;
    const dispo = disponibleAffiche(compte);
    const reserve = reserveAffiche(compte);
    const cases = casesTirelire(dispo, reserve);
    return html`<section class="tirelire-envies" aria-labelledby="kf-titre-tirelire-envies">
      <span class="sur-titre">${t.tirelire}</span>
      <h2 id="kf-titre-tirelire-envies" class="solde-envies">
        ${dispo}<span role="img" aria-label=${textes.enfants.etoiles.etoiles}>${etoile(52)}</span>
      </h2>
      <span class="grille-tirelire" role="img" aria-label=${m.grille(dispo, reserve)}>
        ${Array.from({ length: cases }, (_, i) =>
          etoileEnvie(34, i < dispo ? "pleine" : i < dispo + reserve ? "reservee" : "manquante"),
        )}
      </span>
      ${reserve
        ? html`<span class="reserve-envies">${iconeSablier(20)}${textes.enfants.etoiles.misesDeCote(reserve)}</span>`
        : nothing}
      <span class="semaine-envies">${iconeHausse()}${m.semaine(semaineAffichee(compte, this.ctx.maintenant))}</span>
      <span class="regle-envies"><span class="cadre-etoile">${etoile(26)}</span>${m.regleCoup}</span>
    </section>`;
  }

  private _confirmation(e: EnvieProposee, compte: CompteEtoiles | null, jour: EnviesDuJour | null) {
    const t = textes.enfants.envies;
    const fait = this._fait !== null;
    // P3-k : pendant l'envoi, la limite atteinte est sans doute la sienne :
    // « Demandé ! » ou le refus va suivre.
    const fini = jour !== null && jour.fini && !this._envoi;
    const dispo = fini ? e.prix : disponibleAffiche(compte);
    const il = fait || fini ? 0 : manque(compte, e.prix);
    const corps = fait
      ? html`<span class="rond-demande" aria-hidden="true">${iconeSablier(70)}</span>
          <h2 id="kf-titre-confirmer-envie">${t.demande}</h2>
          <p class="dire-oui">${t.direOui}</p>
          <span class="rappel-demande">
            ${pictoEnvie(e.picto, 56)}
            <span class="titre-rappel">${e.titre}</span>
            <span class="etoiles-rappel" role="img" aria-label=${t.misesDeCote(e.prix)}
              >${etoilesDe(e.prix, 0, true, 24)}</span
            >
          </span>
          <button type="button" class="retour-envies" data-focus @click=${() => this._fermer()}>${t.retourListe}</button>`
      : html`${pictoEnvie(e.picto, 150, "grand")}
          <h2 id="kf-titre-confirmer-envie">${e.titre}</h2>
          <span class="etoiles-confirmer" role="img" aria-label=${t.coute(e.prix, il)}
            >${etoilesDe(e.prix, dispo, false, e.prix > 20 ? 22 : e.prix > 10 ? 30 : 38)}</span
          >
          ${this._erreur && !fini ? html`<div class="bandeau erreur" role="alert">${this._erreur()}</div>` : nothing}
          ${jour ? annonceFini(fini) : nothing}
          ${fini || il > 0
            ? html`${fini
                  ? nothing
                  : html`<span class="encore-confirmer" aria-hidden="true">${t.encore(il)}${etoileEnvie(26, "manquante")}</span>`}
                <button type="button" class="retour-confirmer seul" data-focus @click=${() => this._fermer()}>
                  ${t.retour}
                </button>`
            : html`<div class="boutons-confirmer">
                <button type="button" class="retour-confirmer" @click=${() => this._fermer()}>${t.retour}</button>
                <button
                  type="button"
                  class="je-la-demande"
                  data-focus
                  ?disabled=${this._envoi || !this.ctx.actif}
                  @click=${() => void this._demander(e)}
                >
                  ${iconeEnvoi()}${this._envoi ? t.envoi : t.confirmer}
                </button>
              </div>`}`;
    return html`<dialog
      class="confirmer-envie ${fait ? "fait" : ""}"
      aria-labelledby="kf-titre-confirmer-envie"
      @cancel=${(ev: Event) => {
        ev.preventDefault();
        this._fermer();
      }}
    >
      <div class="corps-confirmer">${corps}</div>
    </dialog>`;
  }

  override render() {
    const t = textes.enfants.envies;
    const { etat, acteur } = this.ctx;
    const compte = compteVisible(acteur, etat, this.membre.id);
    const dispo = disponibleAffiche(compte);
    const peut = this._peutDemander();
    const parent = acteur.profil === "parent";
    const envies = enviesPour(etat, this.membre.id);
    const fermee = !etat.reglages.boite_a_idees;
    const choisie = this._envieChoisie();
    const prixEcrite = etat.reglages.prix_envie;
    const jour = this._jour(compte);
    // Un parent voit les jetons en lecture, avec son propre message.
    const fini = peut && jour !== null && jour.fini;
    return html`<section class="ecran-envies" aria-labelledby="kf-titre-choix-envie" data-membre=${this.membre.id}>
      <div class="tete-envies">
        <button type="button" class="retour-envies-tete" @click=${() => this.surRetour()}>
          ${iconeRetour()}${t.retour}
        </button>
        <h1 id="kf-titre-choix-envie">${t.titre}</h1>
        <span class="espace"></span>
        <span class="qui-envies">
          <kf-avatar .membre=${this.membre} .taille=${64}></kf-avatar>
          <span class="prenom-envies">${this.membre.prenom}</span>
          <span
            class="pastille-solde"
            role="img"
            aria-label=${textes.enfants.mesEtoiles.grille(dispo, reserveAffiche(compte))}
            >${etoile(30)}${dispo}</span
          >
        </span>
      </div>
      <div class="corps-envies">
        ${this._tirelire(compte)}
        <section class="region-envies${jour ? " limitee" : ""}" aria-label=${t.region}>
          ${parent ? html`<p class="aide">${textes.enfants.mesEtoiles.parentSansBouton}</p>` : nothing}
          ${fermee && !parent ? html`<p class="aide fermee-envies">${textes.enfants.idee.fermee}</p>` : nothing}
          ${jour
            ? html`<div class="rangee-limite">${jetonsEnvies(jour)}${peut ? annonceFini(fini) : nothing}</div>`
            : nothing}
          ${envies.length
            ? html`<div class="grille-envies">
                ${repeat(
                  envies,
                  (e) => e.id,
                  (e) => this._tuile(e, compte, peut, fini),
                )}
              </div>`
            : html`<p class="aide aucune-envie">${t.aucune}</p>`}
          ${peut
            ? html`<button
                type="button"
                class="autre-envie-bas${fini ? " repos" : ""}"
                aria-disabled=${fini ? "true" : nothing}
                @click=${() => {
                  // Au repos, le même bouton reste là (il garde le focus), inerte.
                  if (!fini) this.surAutre();
                }}
              >
                ${iconeAmpoule(26)}<span>${t.autre}</span>
                ${fini
                  ? html`<span class="visuellement-cache">, ${textes.enfants.limite.finiCourt}</span>`
                  : html`<span class="puce-prix-ecrite" aria-hidden="true">${prixEcrite}${etoile(20)}</span>
                      <span class="visuellement-cache">${t.autreAide(prixEcrite)}</span>`}
              </button>`
            : nothing}
        </section>
      </div>
      ${choisie ? this._confirmation(choisie, compte, jour) : nothing}
    </section>`;
  }
}

definir("kf-choix-envie", KfChoixEnvie);
