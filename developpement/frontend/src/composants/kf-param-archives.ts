import { html, nothing } from "lit";
import { definir } from "../definir.ts";
import { textes } from "../textes.ts";
import type { Contexte } from "./contexte.ts";
import { ElementLeger } from "./element-leger.ts";
import type { Appel } from "./parametres-commun.ts";
import { erreursFormulaire } from "./parametres-commun.ts";
import "./kf-avatar.ts";

/**
 * Carte « Archivés » des Paramètres (P2-a, 7.3) : membres et groupes
 * archivés, avec « Réactiver ». Visible seulement s'il y en a ; repliée par
 * défaut, avec le nombre dans son titre. La réactivation est sans risque et
 * réversible : pas de confirmation. Le résultat n'est pas appliqué,
 * l'événement du serveur fait foi.
 */
export class KfParamArchives extends ElementLeger {
  static override properties = {
    ctx: { attribute: false },
    _ouvert: { state: true },
    _erreur: { state: true },
    _envoi: { state: true },
  };

  declare ctx: Contexte;
  declare _ouvert: boolean;
  declare _erreur: string | null;
  declare _envoi: string | null;
  appel: Appel = () => Promise.resolve();

  constructor() {
    super();
    this._ouvert = false;
    this._erreur = null;
    this._envoi = null;
  }

  /** Page de démonstration : carte dépliée. */
  deplier(): void {
    this._ouvert = true;
  }

  private async _reactiver(commande: string, champs: Record<string, unknown>, cle: string): Promise<void> {
    this._envoi = cle;
    this._erreur = null;
    try {
      await this.appel(commande, { ...champs, archive: false });
    } catch (erreur) {
      this._erreur = erreursFormulaire(erreur, []).global;
    } finally {
      this._envoi = null;
    }
  }

  override render() {
    const t = textes.parametres.archives;
    const { etat } = this.ctx;
    const membres = [...etat.membres.values()].filter((m) => m.archive);
    const groupes = [...etat.groupes.values()].filter((g) => g.archive);
    const total = membres.length + groupes.length;
    if (!total) return nothing;
    const roles = textes.parametres.membres;
    return html`<section class="carte-param archives" aria-labelledby="kf-param-archives">
      <div class="tete-param">
        <h2 id="kf-param-archives">${t.titre}</h2>
        <span class="nombre">${total}</span>
        <span class="espace"></span>
        <button
          type="button"
          class="bouton petit"
          aria-expanded=${this._ouvert ? "true" : "false"}
          aria-controls="kf-param-archives-liste"
          @click=${() => (this._ouvert = !this._ouvert)}
        >
          ${this._ouvert ? t.masquer : t.afficher}
        </button>
      </div>
      ${this._ouvert
        ? html`<div id="kf-param-archives-liste" class="liste-archives">
            <p class="aide">${t.aide}</p>
            ${this._erreur ? html`<div class="bandeau erreur" role="alert">${this._erreur}</div>` : nothing}
            ${membres.length
              ? html`<h3 class="sous-titre-param">${t.membres}</h3>
                  ${membres.map(
                    (m) => html`<div class="ligne-param archive-grise" data-membre-archive=${m.id}>
                      <kf-avatar .membre=${m} .taille=${32}></kf-avatar>
                      <span class="nom-param"
                        >${m.prenom}<span class="badge-role ${m.role}">${m.role === "parent" ? roles.parent : roles.enfant}</span></span
                      >
                      <button
                        type="button"
                        class="bouton petit reactiver"
                        aria-label=${t.reactiverNom(m.prenom)}
                        ?disabled=${this._envoi !== null || !this.ctx.actif}
                        @click=${() => void this._reactiver("membre/archiver", { membre_id: m.id }, `membre:${m.id}`)}
                      >
                        ${textes.parametres.reactiver}
                      </button>
                    </div>`,
                  )}`
              : nothing}
            ${groupes.length
              ? html`<h3 class="sous-titre-param">${t.groupes}</h3>
                  ${groupes.map(
                    (g) => html`<div class="ligne-param archive-grise" data-groupe-archive=${g.id}>
                      <span class="nom-param">${g.nom}</span>
                      <button
                        type="button"
                        class="bouton petit reactiver"
                        aria-label=${t.reactiverNom(g.nom)}
                        ?disabled=${this._envoi !== null || !this.ctx.actif}
                        @click=${() => void this._reactiver("groupe/archiver", { groupe_id: g.id }, `groupe:${g.id}`)}
                      >
                        ${textes.parametres.reactiver}
                      </button>
                    </div>`,
                  )}`
              : nothing}
          </div>`
        : nothing}
    </section>`;
  }
}

definir("kf-param-archives", KfParamArchives);
