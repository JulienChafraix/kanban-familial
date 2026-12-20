import { html, nothing } from "lit";
import type { Reglages, UtilisateurHA } from "../api/types.ts";
import { definir } from "../definir.ts";
import type { ReglageLangue } from "../i18n/codes.ts";
import { estCodeLangue, langueDeEtiquette, resoudreLangue } from "../i18n/codes.ts";
import { LANGUES, langueCourante } from "../i18n/langue.ts";
import { textes } from "../textes.ts";
import type { Contexte } from "./contexte.ts";
import { ElementLeger } from "./element-leger.ts";
import type { Appel } from "./parametres-commun.ts";
import { erreursFormulaire } from "./parametres-commun.ts";
import "./kf-confirmation-inline.ts";
import "./kf-param-envies.ts";
import "./kf-param-limite-envies.ts";
import "./kf-param-verification.ts";
import { classeRepliable, contenuRepliable, teteRepliable } from "./repliable.ts";

/** Bornes acceptées par le serveur (const.py, P1-d). */
export const BORNES = {
  limite_en_cours: [1, 20],
  archiver_fait_apres_jours: [1, 365],
  /** P3-b : prix d'une envie (const.PRIX_ENVIE_MAX). */
  prix_envie: [1, 20],
} as const;

type ReglageEntier = keyof typeof BORNES;
/** P3-f : le choix « Langue » (« Comme Home Assistant », puis chaque langue). */
type ChoixLangue = { valeur: ReglageLangue; nom: string; lang: string };

type ReglageBooleen =
  | "enfants_creent_directement"
  | "archiver_fait"
  | "limite_en_cours_active"
  | "boite_a_idees"
  | "etoiles_actives";

/**
 * Écrans partagés et options (P1-d, 8.5). Un interrupteur envoie sa commande
 * au changement ; un nombre à la validation (Entrée ou perte du focus),
 * après le contrôle des bornes. La valeur affichée vient toujours de l'état
 * (événement reglages), jamais de la réponse.
 */
export class KfParamOptions extends ElementLeger {
  static override properties = {
    ctx: { attribute: false },
    utilisateurs: { attribute: false },
    erreurComptes: { type: Boolean },
    _ecranDemande: { state: true },
    _erreurEcrans: { state: true },
    _erreurs: { state: true },
    _envoi: { state: true },
  };

  declare ctx: Contexte;
  declare utilisateurs: UtilisateurHA[] | null;
  declare erreurComptes: boolean;
  /** Compte dont on confirme l'ajout ou le retrait. */
  declare _ecranDemande: { id: string; ajout: boolean } | null;
  declare _erreurEcrans: string | null;
  declare _erreurs: Partial<Record<ReglageBooleen | ReglageEntier | "langue", string>>;
  declare _envoi: boolean;
  appel: Appel = () => Promise.resolve();
  /** Relit les comptes HA juste avant d'écrire la liste des écrans (M5). */
  lireComptes: () => Promise<UtilisateurHA[] | null> = () => Promise.resolve(this.utilisateurs);

  constructor() {
    super();
    this.utilisateurs = null;
    this.erreurComptes = false;
    this._ecranDemande = null;
    this._erreurEcrans = null;
    this._erreurs = {};
    this._envoi = false;
  }

  /** Démonstration : ouvre la confirmation pour le premier compte éligible. */
  demanderEcran(id: string, ajout: boolean): void {
    this._ecranDemande = { id, ajout };
  }

  private async _reglage(
    champs: Partial<Reglages>,
    cle: ReglageBooleen | ReglageEntier | "langue",
  ): Promise<void> {
    this._erreurs = { ...this._erreurs, [cle]: undefined };
    try {
      await this.appel("reglages/modifier", champs as Record<string, unknown>);
    } catch (erreur) {
      this._erreurs = { ...this._erreurs, [cle]: erreursFormulaire(erreur, []).global ?? "" };
      // La valeur revient à celle du serveur.
      this.requestUpdate();
    }
  }

  private _nombre(cle: ReglageEntier, e: Event): void {
    const champ = e.target as HTMLInputElement;
    const valeur = Number(champ.value);
    const [min, max] = BORNES[cle];
    const actuelle = this.ctx.etat.reglages[cle];
    if (!Number.isInteger(valeur) || valeur < min || valeur > max) {
      this._erreurs = { ...this._erreurs, [cle]: textes.parametres.options.borne(min, max) };
      champ.value = String(actuelle);
      return;
    }
    if (valeur === actuelle) return;
    void this._reglage({ [cle]: valeur }, cle);
  }

  /**
   * ecrans/modifier remplace toute la liste. Elle est donc calculée sur les
   * comptes relus juste avant l'envoi, et non sur ceux affichés, qui peuvent
   * dater (un autre parent, ou le flux d'options, a pu changer la liste entre
   * l'affichage et la confirmation). Sans relecture, rien n'est envoyé.
   */
  private async _confirmerEcran(): Promise<void> {
    const demande = this._ecranDemande;
    if (!demande || this._envoi) return;
    this._envoi = true;
    this._erreurEcrans = null;
    try {
      const comptes = await this.lireComptes();
      if (!comptes) {
        this._erreurEcrans = textes.parametres.erreurComptes;
        return;
      }
      const actuels = comptes.filter((u) => u.ecran).map((u) => u.id);
      if (actuels.includes(demande.id) === demande.ajout) {
        // Déjà dans l'état demandé (changé ailleurs entre-temps) : rien à envoyer.
        this._ecranDemande = null;
        return;
      }
      const liste = demande.ajout
        ? [...actuels, demande.id]
        : actuels.filter((id) => id !== demande.id);
      await this.appel("ecrans/modifier", { ecrans_partages: liste });
      this._ecranDemande = null;
    } catch (erreur) {
      this._erreurEcrans = erreursFormulaire(erreur, []).global;
    } finally {
      this._envoi = false;
    }
  }

  /**
   * Texte de confirmation d'un retrait (I1) : un écran devenu non conforme ne
   * redevient pas lecteur, il retrouve les droits que le serveur donne à son
   * compte (ceux du membre lié, ou d'un parent pour un administrateur non lié).
   */
  private _texteRetrait(compte: UtilisateurHA | undefined, nom: string): { texte: string; danger: boolean } {
    const t = textes.parametres.options;
    if (compte?.membre_id) {
      const membre = this.ctx.etat.membres.get(compte.membre_id)?.prenom ?? compte.membre_id;
      return { texte: t.confirmerRetraitLie(nom, membre), danger: true };
    }
    if (compte?.admin) return { texte: t.confirmerRetraitAdmin(nom), danger: true };
    return { texte: t.confirmerRetrait(nom), danger: false };
  }

  private _interrupteur(cle: ReglageBooleen, libelle: string, aide: string, suite: unknown = nothing) {
    const valeur = this.ctx.etat.reglages[cle];
    return html`<div class="ligne-option" data-reglage=${cle}>
      <span class="texte-option"><strong>${libelle}</strong><span class="aide">${aide}</span>${suite}</span>
      <button
        type="button"
        role="switch"
        class="interrupteur"
        aria-checked=${valeur ? "true" : "false"}
        aria-label=${libelle}
        ?disabled=${!this.ctx.actif}
        @click=${() => void this._reglage({ [cle]: !valeur }, cle)}
      >
        <span></span>
      </button>
      ${this._erreurs[cle] ? html`<span class="erreur-champ">${this._erreurs[cle]}</span>` : nothing}
    </div>`;
  }

  private _champNombre(cle: ReglageEntier, libelle: string, unite: string, actif: boolean) {
    const [min, max] = BORNES[cle];
    return html`<span class="ligne-nombre"
        ><input
          type="number"
          class="champ nombre-option"
          data-reglage=${cle}
          min=${min}
          max=${max}
          step="1"
          aria-label=${libelle}
          aria-invalid=${this._erreurs[cle] ? "true" : "false"}
          ?disabled=${!actif || !this.ctx.actif}
          .value=${String(this.ctx.etat.reglages[cle])}
          @change=${(e: Event) => this._nombre(cle, e)}
          @keydown=${(e: KeyboardEvent) => e.key === "Enter" && (e.target as HTMLInputElement).blur()}
        />
        ${unite}</span
      >${this._erreurs[cle] ? html`<span class="erreur-champ">${this._erreurs[cle]}</span>` : nothing}`;
  }

  private _ecrans() {
    const t = textes.parametres.options;
    const comptes = (this.utilisateurs ?? []).filter((u) => u.eligible_ecran || u.ecran);
    const demande = this._ecranDemande;
    const compteDemande = demande ? this.utilisateurs?.find((u) => u.id === demande.id) : undefined;
    const nomDemande = demande ? (compteDemande?.nom ?? demande.id) : "";
    const retrait = this._texteRetrait(compteDemande, nomDemande);
    // Relecture des comptes en échec à la confirmation : la racine lève aussi
    // erreurComptes. Un seul bandeau pour le même message.
    const erreurEcrans =
      this.erreurComptes && this._erreurEcrans === textes.parametres.erreurComptes ? null : this._erreurEcrans;
    const p = this.ctx.panneaux;
    const id = "param:ecrans";
    const contenu = html`${this.erreurComptes ? html`<div class="bandeau erreur" role="alert">${textes.parametres.erreurComptes}</div>` : nothing}
      ${erreurEcrans ? html`<div class="bandeau erreur" role="alert">${erreurEcrans}</div>` : nothing}
      <span id="kf-lbl-ecrans" class="etiquette-champ">${t.comptesDeclares}</span>
      <div class="liste-ecrans" role="group" aria-labelledby="kf-lbl-ecrans">
        ${this.utilisateurs === null && !this.erreurComptes
          ? html`<span class="aide">${textes.parametres.chargement}</span>`
          : comptes.length
            ? comptes.map((u) => {
                const nonConforme = u.ecran && !u.eligible_ecran;
                return html`<button
                  type="button"
                  role="checkbox"
                  class="case-ecran ${nonConforme ? "non-conforme" : ""}"
                  data-compte=${u.id}
                  aria-checked=${u.ecran ? "true" : "false"}
                  ?disabled=${!this.ctx.actif || this._envoi}
                  @click=${() => (this._ecranDemande = { id: u.id, ajout: !u.ecran })}
                >
                  <span class="boite" aria-hidden="true"></span>
                  <span class="nom-param">${u.nom}</span>
                  <span class="aide"
                    >${nonConforme
                      ? t.nonConforme(u.raisons.map((r) => t.raisons[r] ?? r).join(", "))
                      : u.ecran
                        ? t.compteEcran
                        : t.compteLecteur}</span
                  >
                </button>`;
              })
            : html`<span class="aide">${t.aucunCompte}</span>`}
      </div>
      ${demande
        ? html`<kf-confirmation-inline
            .texte=${demande.ajout ? t.confirmerAjout(nomDemande) : retrait.texte}
            .libelle=${t.confirmer}
            .danger=${!demande.ajout && retrait.danger}
            .occupe=${this._envoi}
            .surConfirmer=${() => void this._confirmerEcran()}
            .surAnnuler=${() => (this._ecranDemande = null)}
          ></kf-confirmation-inline>`
        : nothing}
      <dl class="explication-ecran">
        <dt>${t.droits}</dt>
        <dd>${t.droitsTexte}</dd>
        <dt>${t.quiAgit}</dt>
        <dd>${t.quiAgitTexte}</dd>
      </dl>
      <p class="aide">${t.rappel}</p>`;
    return html`<section class="carte-param ecrans${classeRepliable(p, id)}" aria-labelledby="kf-param-ecrans">
      ${teteRepliable(p, {
        id,
        classe: "tete-param",
        titreId: "kf-param-ecrans",
        titre: t.ecrans,
        // Vide pendant la lecture des comptes.
        resume: this.utilisateurs ? textes.panneaux.ecrans(this.utilisateurs.filter((u) => u.ecran).length) : "",
        erreur: this.erreurComptes,
      })}
      ${contenuRepliable(p, id, contenu)}
    </section>`;
  }

  /**
   * P3-b : encadré « Prix d'une envie » (− et +, de 1 à 20). P3-h : il
   * devient « Prix d'une envie écrite par un enfant » ; la section
   * « Envies proposées par les parents » suit la ligne des étoiles.
   */
  private _prixEnvie() {
    const t = textes.parametres.options;
    const prix = this.ctx.etat.reglages.prix_envie;
    const [min, max] = BORNES.prix_envie;
    const changer = (n: number) => {
      if (n < min || n > max || n === prix) return;
      void this._reglage({ prix_envie: n }, "prix_envie");
    };
    return html`<span class="prix-envie-param" role="group" aria-labelledby="kf-lbl-prix-envie">
      <span id="kf-lbl-prix-envie" class="etiquette-champ">${t.prixEnvie}</span>
      <span class="stepper-prix">
        <button
          type="button"
          class="bouton-icone"
          aria-label=${t.moinsCher}
          ?disabled=${!this.ctx.actif || prix <= min}
          @click=${() => changer(prix - 1)}
        >
          −
        </button>
        <output class="valeur-prix" aria-live="polite">${t.prixEtoiles(prix)}</output>
        <button
          type="button"
          class="bouton-icone"
          aria-label=${t.plusCher}
          ?disabled=${!this.ctx.actif || prix >= max}
          @click=${() => changer(prix + 1)}
        >
          +
        </button>
      </span>
      <span class="aide">${t.prixEnvieAide}</span>
      ${this._erreurs.prix_envie ? html`<span class="erreur-champ">${this._erreurs.prix_envie}</span>` : nothing}
    </span>`;
  }

  // ------------------------------------------------------------------
  // P3-f : le choix « Langue » (maquettes Parametres et ParametresEN)

  /** Valeur affichée : celle de l'état ; absente ou inconnue (version future) : « Comme Home Assistant ». */
  private _langueActuelle(): ReglageLangue {
    const reglage = this.ctx.etat.reglages.langue;
    return estCodeLangue(reglage) ? reglage : "auto";
  }

  private _choixLangues(): ChoixLangue[] {
    return [
      { valeur: "auto", nom: textes.parametres.options.langueAuto, lang: langueCourante() },
      ...LANGUES.map((l) => ({ valeur: l.code, nom: l.nom, lang: l.code })),
    ];
  }

  /** Aide sous le choix, dans la langue de l'interface (repli Q3 : la langue des notifications). */
  private _aideLangue(actuelle: ReglageLangue): string {
    const t = textes.parametres.options;
    const noms = textes.langues.noms;
    if (actuelle !== "auto") return t.langueAideForcee(noms[actuelle]);
    const profil = noms[resoudreLangue("auto", this.ctx.langueProfil)];
    // Le serveur suit la langue du système (anglais si elle n'a pas de dictionnaire).
    const systeme = langueDeEtiquette(this.ctx.langueSysteme);
    return systeme ? `${t.langueAideAuto(profil)} ${t.langueAideNotifications(noms[systeme])}` : t.langueAideAuto(profil);
  }

  private _choisirLangue(valeur: ReglageLangue): void {
    if (valeur === this._langueActuelle() || !this.ctx.actif) return;
    void this._reglage({ langue: valeur }, "langue");
  }

  /** Flèches : le choix voisin (motif « Radio Group » de l'APG), qui prend le focus. */
  private _clavierLangue(e: KeyboardEvent, index: number): void {
    const pas = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
    if (!pas) return;
    e.preventDefault();
    const choix = this._choixLangues();
    const suivant = (index + pas + choix.length) % choix.length;
    const groupe = (e.currentTarget as HTMLElement).parentElement;
    groupe?.querySelectorAll<HTMLButtonElement>("[role=radio]")[suivant]?.focus();
    this._choisirLangue((choix[suivant] as ChoixLangue).valeur);
  }

  private _langue() {
    const t = textes.parametres.options;
    const actuelle = this._langueActuelle();
    return html`<div class="ligne-langue" data-reglage="langue">
      <span class="texte-option"
        ><strong id="kf-lbl-langue">${t.langue}</strong><span class="aide" id="kf-aide-langue"
          >${this._aideLangue(actuelle)}</span
        ></span
      >
      <div
        class="segment-fiche choix-langue"
        role="radiogroup"
        aria-labelledby="kf-lbl-langue"
        aria-describedby="kf-aide-langue"
      >
        ${this._choixLangues().map(
          (c, i) => html`<button
            type="button"
            role="radio"
            lang=${c.lang}
            data-langue=${c.valeur}
            aria-checked=${c.valeur === actuelle ? "true" : "false"}
            tabindex=${c.valeur === actuelle ? "0" : "-1"}
            ?disabled=${!this.ctx.actif}
            @click=${() => this._choisirLangue(c.valeur)}
            @keydown=${(e: KeyboardEvent) => this._clavierLangue(e, i)}
          >
            ${c.nom}
          </button>`,
        )}
      </div>
      ${this._erreurs.langue ? html`<span class="erreur-champ">${this._erreurs.langue}</span>` : nothing}
    </div>`;
  }

  override render() {
    const t = textes.parametres.options;
    const r = this.ctx.etat.reglages;
    const p = this.ctx.panneaux;
    const id = "param:options";
    const contenu = html`${this._langue()}
        ${this._interrupteur("boite_a_idees", t.boite, t.boiteAide)}
        ${this._interrupteur("enfants_creent_directement", t.enfantsCreent, t.enfantsCreentAide)}
        ${this._interrupteur(
          "archiver_fait",
          t.faitsVisibles,
          r.archiver_fait ? t.faitsVisiblesAide : t.faitsTousVisibles,
          this._champNombre("archiver_fait_apres_jours", t.faitsVisibles, t.jours(r.archiver_fait_apres_jours), r.archiver_fait),
        )}
        ${this._interrupteur(
          "limite_en_cours_active",
          t.limite,
          t.limiteAide,
          this._champNombre("limite_en_cours", t.limite, t.parEnfant, r.limite_en_cours_active),
        )}
        ${this._interrupteur(
          "etoiles_actives",
          t.etoiles,
          t.etoilesAide,
          r.etoiles_actives ? this._prixEnvie() : nothing,
        )}
        ${r.etoiles_actives ? html`<kf-param-envies .ctx=${this.ctx} .appel=${this.appel}></kf-param-envies>` : nothing}
        ${r.etoiles_actives
          ? html`<kf-param-limite-envies .ctx=${this.ctx} .appel=${this.appel}></kf-param-limite-envies>`
          : nothing}
        ${r.etoiles_actives
          ? html`<kf-param-verification .ctx=${this.ctx} .appel=${this.appel}></kf-param-verification>`
          : nothing}`;
    return html`${this._ecrans()}
      <section class="carte-param options${classeRepliable(p, id)}" aria-labelledby="kf-param-options">
        ${teteRepliable(p, {
          id,
          classe: "tete-param",
          titreId: "kf-param-options",
          titre: t.titre,
          resume: textes.panneaux.options,
        })}
        ${contenuRepliable(p, id, contenu)}
      </section>`;
  }
}

definir("kf-param-options", KfParamOptions);
