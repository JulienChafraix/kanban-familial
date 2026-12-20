import { html, nothing } from "lit";
import type { Destinataire, Membre, ResultatTest, TypeNotification } from "../api/types.ts";
import { TYPES_NOTIFICATION } from "../api/types.ts";
import { definir } from "../definir.ts";
import { textes } from "../textes.ts";
import type { Contexte } from "./contexte.ts";
import { ElementLeger } from "./element-leger.ts";
import type { Appel } from "./parametres-commun.ts";
import { erreursFormulaire } from "./parametres-commun.ts";
import "./kf-avatar.ts";
import { classeRepliable, contenuRepliable, teteRepliable } from "./repliable.ts";

/** Réglage de la famille d'un type de notification. */
export function cleReglage(type: TypeNotification) {
  return `notifier_${type}` as const;
}

/** Un réglage absent (serveur plus ancien) vaut « activé », comme le défaut. */
export function notifierFamille(ctx: Contexte, type: TypeNotification): boolean {
  return ctx.etat.reglages[cleReglage(type)] !== false;
}

interface EtatTest {
  envoi: boolean;
  message: string | null;
  erreur: boolean;
}

/**
 * Carte « Notifications aux parents » des Paramètres (lot P2-b, 3.14).
 *
 * Quatre interrupteurs pour toute la famille (``reglages/modifier``), puis,
 * pour chaque parent actif, ses téléphones (``notifications/destinataires``,
 * lu à l'ouverture), quatre cases (``membre/modifier`` avec la liste complète
 * des types coupés) et « Envoyer un test ». Les valeurs affichées viennent
 * toujours de l'état (événements), jamais des réponses.
 */
export class KfParamNotifications extends ElementLeger {
  static override properties = {
    ctx: { attribute: false },
    destinataires: { attribute: false },
    erreurDestinataires: { type: Boolean },
    _erreurs: { state: true },
    _tests: { state: true },
  };

  declare ctx: Contexte;
  /** Téléphones des parents ; null pendant la lecture. */
  declare destinataires: Destinataire[] | null;
  declare erreurDestinataires: boolean;
  /** Refus du serveur, par réglage (notifier_*) ou par membre. */
  declare _erreurs: Record<string, string | undefined>;
  declare _tests: Record<string, EtatTest | undefined>;
  appel: Appel = () => Promise.resolve();
  /** Envoie le test (puis la racine relit les téléphones). */
  tester: (membreId: string) => Promise<ResultatTest> = () =>
    Promise.resolve({ envoyees: [], erreurs: [] });

  constructor() {
    super();
    this.destinataires = null;
    this.erreurDestinataires = false;
    this._erreurs = {};
    this._tests = {};
  }

  private async _envoyer(cle: string, nom: string, champs: Record<string, unknown>): Promise<void> {
    this._erreurs = { ...this._erreurs, [cle]: undefined };
    try {
      await this.appel(nom, champs);
    } catch (erreur) {
      this._erreurs = { ...this._erreurs, [cle]: erreursFormulaire(erreur, []).global ?? "" };
      // La valeur affichée reste celle du serveur.
      this.requestUpdate();
    }
  }

  private _basculerFamille(type: TypeNotification): void {
    const cle = cleReglage(type);
    void this._envoyer(cle, "reglages/modifier", { [cle]: !notifierFamille(this.ctx, type) });
  }

  /** La liste complète des types coupés, dans l'ordre des types. */
  private _basculerParent(membre: Membre, type: TypeNotification): void {
    const coupees = new Set(membre.notifications_coupees ?? []);
    if (coupees.has(type)) coupees.delete(type);
    else coupees.add(type);
    void this._envoyer(membre.id, "membre/modifier", {
      membre_id: membre.id,
      notifications_coupees: TYPES_NOTIFICATION.filter((t) => coupees.has(t)),
    });
  }

  private async _tester(membre: Membre): Promise<void> {
    const t = textes.parametres.notifications;
    if (this._tests[membre.id]?.envoi) return;
    this._tests = { ...this._tests, [membre.id]: { envoi: true, message: null, erreur: false } };
    let etat: EtatTest;
    try {
      const r = await this.tester(membre.id);
      etat = r.erreurs.length
        ? {
            envoi: false,
            message: t.testErreur(r.erreurs.map((e) => `${e.service} (${e.message})`).join(", ")),
            erreur: true,
          }
        : { envoi: false, message: t.testEnvoye(r.envoyees.length), erreur: false };
    } catch (erreur) {
      etat = { envoi: false, message: erreursFormulaire(erreur, []).global, erreur: true };
    }
    this._tests = { ...this._tests, [membre.id]: etat };
  }

  private _famille() {
    const t = textes.parametres.notifications;
    return TYPES_NOTIFICATION.map((type) => {
      const valeur = notifierFamille(this.ctx, type);
      const { libelle, aide } = t.types[type];
      const erreur = this._erreurs[cleReglage(type)];
      return html`<div class="ligne-option" data-notifier=${type}>
        <span class="texte-option"><strong>${libelle}</strong><span class="aide">${aide}</span></span>
        <button
          type="button"
          role="switch"
          class="interrupteur"
          aria-checked=${valeur ? "true" : "false"}
          aria-label=${libelle}
          ?disabled=${!this.ctx.actif}
          @click=${() => this._basculerFamille(type)}
        >
          <span></span>
        </button>
        ${erreur ? html`<span class="erreur-champ">${erreur}</span>` : nothing}
      </div>`;
    });
  }

  private _telephones(membre: Membre) {
    const t = textes.parametres.notifications;
    if (this.erreurDestinataires) return html`<span class="aide">${t.erreurLecture}</span>`;
    if (this.destinataires === null) return html`<span class="aide">${t.chargement}</span>`;
    const cibles = this.destinataires.find((d) => d.membre_id === membre.id)?.cibles ?? [];
    if (!cibles.length) return html`<span class="aide aucun-telephone">${t.aucunTelephone}</span>`;
    const infobulle = cibles.map((c) => (c.lien ? c.service : `${c.service} (${t.sansLien})`)).join("\n");
    return html`<span class="aide telephones" title=${infobulle}>${t.telephones(cibles.length)}</span>`;
  }

  private _parent(membre: Membre) {
    const t = textes.parametres.notifications;
    const coupees = new Set(membre.notifications_coupees ?? []);
    const cibles = this.destinataires?.find((d) => d.membre_id === membre.id)?.cibles ?? [];
    const test = this._tests[membre.id];
    const erreur = this._erreurs[membre.id];
    return html`<div class="ligne-notif-parent" data-parent=${membre.id}>
      <div class="tete-notif-parent">
        <kf-avatar .membre=${membre} .taille=${32}></kf-avatar>
        <span class="texte-option"><strong>${membre.prenom}</strong>${this._telephones(membre)}</span>
        <button
          type="button"
          class="bouton petit tester"
          aria-label=${t.testerDe(membre.prenom)}
          ?disabled=${!this.ctx.actif || !cibles.length || Boolean(test?.envoi)}
          @click=${() => void this._tester(membre)}
        >
          ${test?.envoi ? t.envoi : t.tester}
        </button>
      </div>
      <div class="cases-notif" role="group" aria-label=${t.choixDe(membre.prenom)}>
        ${TYPES_NOTIFICATION.map((type) => {
          const famille = notifierFamille(this.ctx, type);
          const libelle = t.types[type].court;
          return html`<button
            type="button"
            role="checkbox"
            class="case-ecran case-notif"
            data-type=${type}
            aria-checked=${!coupees.has(type) ? "true" : "false"}
            aria-label=${t.caseDe(t.types[type].libelle, membre.prenom)}
            title=${famille ? t.types[type].libelle : t.coupeFamille}
            ?disabled=${!this.ctx.actif || !famille}
            @click=${() => this._basculerParent(membre, type)}
          >
            <span class="boite" aria-hidden="true"></span>
            <span>${libelle}</span>
            ${famille ? nothing : html`<span class="aide">${t.coupeFamille}</span>`}
          </button>`;
        })}
      </div>
      ${test?.message
        ? html`<span class=${test.erreur ? "erreur-champ resultat-test" : "aide resultat-test"} role="status"
            >${test.message}</span
          >`
        : nothing}
      ${erreur ? html`<span class="erreur-champ">${erreur}</span>` : nothing}
    </div>`;
  }

  override render() {
    const t = textes.parametres.notifications;
    const parents = [...this.ctx.etat.membres.values()].filter((m) => m.role === "parent" && !m.archive);
    const p = this.ctx.panneaux;
    const id = "param:notifications";
    const contenu = html`<span class="etiquette-champ">${t.famille}</span>
      ${this._famille()}
      <span class="etiquette-champ">${t.parents}</span>
      ${parents.length
        ? parents.map((m) => this._parent(m))
        : html`<span class="aide">${t.aucunParent}</span>`}`;
    return html`<section
      class="carte-param notifications-parents${classeRepliable(p, id)}"
      aria-labelledby="kf-param-notifications"
    >
      ${teteRepliable(p, {
        id,
        classe: "tete-param",
        titreId: "kf-param-notifications",
        titre: t.titre,
        resume: textes.panneaux.parents(parents.length),
        erreur: this.erreurDestinataires,
        actions: html`<span class="mention">${t.companion}</span>`,
      })}
      ${contenuRepliable(p, id, contenu)}
    </section>`;
  }
}

definir("kf-param-notifications", KfParamNotifications);
