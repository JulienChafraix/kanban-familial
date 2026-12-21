import { html, nothing } from "lit";
import type { CandidatAssistant, EtatAssistants, GesteAssistant, ModeAssistants, ReglagesAssistants } from "../api/types.ts";
import { definir } from "../definir.ts";
import { formaterHorodatageCourt, heureLocale } from "../etat/temps.ts";
import { textes } from "../textes.ts";
import type { Contexte } from "./contexte.ts";
import { ElementLeger } from "./element-leger.ts";
import type { Appel } from "./parametres-commun.ts";
import { erreursFormulaire } from "./parametres-commun.ts";
import { classeRepliable, contenuRepliable, teteRepliable } from "./repliable.ts";
import "./kf-avatar.ts";

/** Pages du guide pas à pas (une par langue), ancres fixées par leurs titres. */
export const GUIDE_ASSISTANTS = "https://github.com/JulienChafraix/kanban-familial/blob/main/docs/guide/";

/** Lignes du journal montrées d'abord, avant « Voir les 100 ». */
export const JOURNAL_COURT = 10;

/** Lien du guide pas à pas d'un client, dans la langue du panneau. */
export function lienGuide(ancre: "claude" | "gemini" | "assist"): string {
  return `${GUIDE_ASSISTANTS}${textes.parametres.assistants.guidePage}#${ancre}`;
}

/**
 * P3-n : bloc « Assistants IA » des Paramètres (maquettes
 * ParametresAssistants et ParametresMobile), parents seulement, entre la
 * ligne des modèles et les archives. Le réglage vient de l'état (instantané
 * et collection « assistants ») ; les comptes candidats, l'état du serveur
 * MCP, l'adresse et le journal viennent de assistants/etat, relu à chaque
 * changement de la collection (un geste journalisé la republie).
 */
export class KfParamAssistants extends ElementLeger {
  static override properties = {
    ctx: { attribute: false },
    _infos: { state: true },
    _erreurLecture: { state: true },
    _erreur: { state: true },
    _envoi: { state: true },
    _copiee: { state: true },
    _tout: { state: true },
  };

  declare ctx: Contexte;
  declare _infos: EtatAssistants | null;
  declare _erreurLecture: boolean;
  declare _erreur: string | null;
  declare _envoi: boolean;
  declare _copiee: boolean;
  /** Journal entier (100) plutôt que les 10 derniers. */
  declare _tout: boolean;
  appel: Appel = () => Promise.resolve();
  /** Presse-papiers (remplaçable par les tests). */
  copierTexte: (texte: string) => Promise<void> = (texte) => navigator.clipboard.writeText(texte);
  /** Réglage dont l'état a été lu en dernier (relecture quand il change). */
  private _lu: ReglagesAssistants | null | undefined = undefined;
  private _lecture = 0;

  constructor() {
    super();
    this._infos = null;
    this._erreurLecture = false;
    this._erreur = null;
    this._envoi = false;
    this._copiee = false;
    this._tout = false;
  }

  protected override updated(): void {
    const reglages = this.ctx?.etat.assistants ?? null;
    if (reglages && reglages !== this._lu) {
      this._lu = reglages;
      void this.relire();
    }
  }

  /** Relit assistants/etat ; une réponse dépassée par une autre est ignorée. */
  async relire(): Promise<void> {
    const numero = ++this._lecture;
    try {
      const infos = (await this.appel("assistants/etat")) as EtatAssistants;
      if (numero !== this._lecture) return;
      this._infos = infos;
      this._erreurLecture = false;
    } catch {
      if (numero !== this._lecture) return;
      this._erreurLecture = true;
    }
  }

  private async _modifier(champs: Record<string, unknown>): Promise<void> {
    const reglages = this.ctx.etat.assistants;
    if (!reglages || this._envoi) return;
    this._envoi = true;
    this._erreur = null;
    try {
      await this.appel("assistants/modifier", { version: reglages.version, ...champs });
    } catch (erreur) {
      this._erreur = erreursFormulaire(erreur, []).global ?? "";
    } finally {
      this._envoi = false;
    }
  }

  private async _copier(url: string): Promise<void> {
    try {
      await this.copierTexte(url);
      this._copiee = true;
    } catch {
      this._copiee = false;
    }
  }

  private _interrupteur(libelle: string, valeur: boolean, cle: string, aide: unknown) {
    return html`<div class="ligne-option" data-reglage=${cle}>
      <span class="texte-option"><strong>${libelle}</strong><span class="aide">${aide}</span></span>
      <button
        type="button"
        role="switch"
        class="interrupteur"
        aria-checked=${valeur ? "true" : "false"}
        aria-label=${libelle}
        ?disabled=${!this.ctx.actif || this._envoi}
        @click=${() => void this._modifier({ [cle]: !valeur })}
      >
        <span></span>
      </button>
    </div>`;
  }

  private _modes(r: ReglagesAssistants) {
    const t = textes.parametres.assistants;
    const modes: [ModeAssistants, string, string][] = [
      ["lire", t.lire, t.lireTexte],
      ["agir", t.agir, t.agirTexte],
    ];
    return html`<section class="section-assistants" aria-labelledby="kf-assistants-peuvent">
      <h3 id="kf-assistants-peuvent" class="sous-titre-param">${t.peuvent}</h3>
      <div class="modes-assistants" role="radiogroup" aria-labelledby="kf-assistants-peuvent">
        ${modes.map(
          ([mode, titre, texte]) => html`<button
            type="button"
            role="radio"
            class="mode-assistants ${r.mode === mode ? "choisi" : ""}"
            data-mode=${mode}
            aria-checked=${r.mode === mode ? "true" : "false"}
            ?disabled=${!this.ctx.actif || this._envoi}
            @click=${() => (r.mode === mode ? undefined : void this._modifier({ mode }))}
          >
            <span class="pastille-radio" aria-hidden="true"></span>
            <span><strong>${titre}</strong><span class="aide">${texte}</span></span>
          </button>`,
        )}
      </div>
      <p class="aide jamais-assistants">${t.jamais}</p>
    </section>`;
  }

  private _effet(r: ReglagesAssistants, coche: boolean): string {
    const t = textes.parametres.assistants;
    if (!coche) return t.effetNon;
    return r.mode === "agir" ? t.effetAgir : t.effetLire;
  }

  private _case(r: ReglagesAssistants, c: CandidatAssistant) {
    const t = textes.parametres.assistants;
    const membre = c.membre_id ? this.ctx.etat.membres.get(c.membre_id) : undefined;
    const coche = r.comptes.includes(c.id);
    // Seuls les candidats visibles sont renvoyés : un compte coché devenu non
    // candidat (parent délié, administrateur rétrogradé) ne bloque pas la case.
    const visibles = new Set((this._infos?.candidats ?? []).map((x) => x.id));
    const gardes = r.comptes.filter((id) => visibles.has(id));
    const comptes = coche ? gardes.filter((id) => id !== c.id) : [...gardes, c.id];
    return html`<button
      type="button"
      role="checkbox"
      class="case-assistants ${coche ? "cochee" : ""}"
      data-compte=${c.id}
      aria-checked=${coche ? "true" : "false"}
      aria-describedby=${`kf-effet-assistant-${c.id}`}
      ?disabled=${!this.ctx.actif || this._envoi}
      @click=${() => void this._modifier({ comptes })}
    >
      <span class="boite-case" aria-hidden="true">${coche ? "✓" : nothing}</span>
      ${membre ? html`<kf-avatar .membre=${membre} .taille=${32}></kf-avatar>` : nothing}
      <span class="nom-case">
        <strong>${membre ? membre.prenom : t.adminSansMembre(c.nom)}</strong>
        <span class="effet-case" id=${`kf-effet-assistant-${c.id}`}>${this._effet(r, coche)}</span>
      </span>
    </button>`;
  }

  private _qui(r: ReglagesAssistants) {
    const t = textes.parametres.assistants;
    const candidats = this._infos?.candidats ?? [];
    const lies = new Set(candidats.map((c) => c.membre_id));
    const enfants = [...this.ctx.etat.membres.values()].filter((m) => !m.archive && m.role === "enfant" && !lies.has(m.id));
    return html`<section class="section-assistants" aria-labelledby="kf-assistants-qui">
      <h3 id="kf-assistants-qui" class="sous-titre-param">${t.qui}</h3>
      <p class="aide">${t.quiAide}</p>
      <div class="cases-assistants" role="group" aria-labelledby="kf-assistants-qui">
        ${candidats.map((c) => this._case(r, c))}
        ${enfants.map(
          (m) => html`<div class="case-assistants grisee" data-membre=${m.id}>
            <span class="boite-case" aria-hidden="true"></span>
            <kf-avatar .membre=${m} .taille=${32}></kf-avatar>
            <span class="nom-case"><strong>${m.prenom}</strong><span class="effet-case">${t.nonConcerne}</span></span>
          </div>`,
        )}
      </div>
      ${this._infos && !candidats.length ? html`<p class="aide">${t.aucunCandidat}</p>` : nothing}
    </section>`;
  }

  private _recoit(r: ReglagesAssistants) {
    const t = textes.parametres.assistants;
    return html`<section class="section-assistants" aria-labelledby="kf-assistants-recoit">
      <h3 id="kf-assistants-recoit" class="sous-titre-param">${t.recoit}</h3>
      <p class="aide">${t.recoitAide}</p>
      ${this._interrupteur(t.etoiles, r.etoiles, "etoiles", r.etoiles ? t.etoilesOui : t.etoilesNon)}
      <div class="envoye-assistants">
        <div class="encadre-assistants envoye"><strong>${t.envoye}</strong><p>${t.envoyeTexte}</p></div>
        <div class="encadre-assistants jamais"><strong>${t.jamaisEnvoye}</strong><p>${t.jamaisEnvoyeTexte}</p></div>
      </div>
    </section>`;
  }

  /** Avertissements sur le serveur MCP (ce que HA en dit). */
  private _etatMcp(r: ReglagesAssistants) {
    const t = textes.parametres.assistants;
    const infos = this._infos;
    if (!infos) return nothing;
    const mcp = infos.serveur_mcp;
    const messages: [string, string][] = [];
    if (!mcp.trouve) messages.push(["alerte", t.mcpAbsent]);
    else {
      if (mcp.plusieurs) messages.push(["alerte", t.mcpPlusieurs]);
      if (mcp.tous_outils) messages.push(["alerte", t.mcpTous]);
      else if (mcp.kanban_servi === false) messages.push(["alerte", t.mcpNonServi]);
      else messages.push(["ok", t.mcpOk(infos.gestes_proposes)]);
      if (mcp.lecture_seule && r.mode === "agir") messages.push(["info", t.mcpLectureSeule]);
      if (mcp.exiger_admin || mcp.tous_outils) {
        const noms = infos.candidats
          .filter((c) => !c.admin && r.comptes.includes(c.id))
          .map((c) => (c.membre_id ? this.ctx.etat.membres.get(c.membre_id)?.prenom : undefined) ?? c.nom);
        if (noms.length) messages.push(["alerte", t.nonAdmin(noms)]);
      }
    }
    return messages.map(([classe, texte]) => html`<p class="etat-mcp ${classe}" role="status">${texte}</p>`);
  }

  private _brancher(r: ReglagesAssistants) {
    const t = textes.parametres.assistants;
    const adresse = this._infos?.adresse;
    const clients: ["claude" | "gemini" | "assist", string, string][] = [
      ["claude", t.claude, t.claudeTexte],
      ["gemini", t.gemini, t.geminiTexte],
      ["assist", t.assist, t.assistTexte],
    ];
    return html`<section class="section-assistants" aria-labelledby="kf-assistants-brancher">
      <h3 id="kf-assistants-brancher" class="sous-titre-param">${t.brancher}</h3>
      <p class="aide">${t.brancherAide}</p>
      ${adresse
        ? html`<div class="adresse-assistants">
              <code aria-label=${t.adresse}>${adresse.url}</code>
              <button type="button" class="bouton petit copier-adresse" @click=${() => void this._copier(adresse.url)}>
                ${this._copiee ? t.copiee : t.copier}
              </button>
            </div>
            ${adresse.externe ? nothing : html`<p class="etat-mcp alerte adresse-locale">${t.adresseLocale}</p>`}`
        : this._infos
          ? html`<p class="etat-mcp alerte">${t.sansAdresse}</p>`
          : nothing}
      ${this._etatMcp(r)}
      ${this._infos
        ? html`<button type="button" class="lien reverifier" @click=${() => void this.relire()}>${t.reverifier}</button>`
        : nothing}
      <ul class="clients-assistants" aria-label=${t.clients}>
        ${clients.map(
          ([ancre, nom, texte]) => html`<li>
            <strong>${nom}</strong>
            <span class="aide">${texte}</span>
            <a href=${lienGuide(ancre)} target="_blank" rel="noopener noreferrer" aria-label=${t.guideLien(nom)}
              >${t.clients}</a
            >
          </li>`,
        )}
      </ul>
    </section>`;
  }

  private _quand(le: string): string {
    const date = new Date(le);
    const jour = formaterHorodatageCourt(le);
    return `${jour} ${heureLocale(date)}`;
  }

  private _ligne(g: GesteAssistant) {
    const t = textes.parametres.assistants;
    const qui = (g.membre_id ? this.ctx.etat.membres.get(g.membre_id)?.prenom : undefined) ?? g.compte ?? t.quiInconnu;
    let quoi: string;
    if (g.resultat === "refus") {
      quoi = t.refuse((g.code ? t.motifs[g.code] : undefined) ?? t.motifAutre);
    } else {
      const verbe = t.gestes[g.geste] ?? g.geste;
      const objet = g.titre ? t.cite(g.titre) : g.tickets.length > 1 ? t.tachesN(g.tickets.length) : "";
      quoi = objet ? `${verbe} ${objet}` : verbe;
    }
    const via = g.via.client ?? (g.via.plateforme ? t.via[g.via.plateforme] : undefined) ?? g.via.agent ?? "";
    return html`<li class="geste-assistant ${g.resultat}" data-geste=${g.geste}>
      <span class="quand">${this._quand(g.le)}</span>
      <strong class="qui">${qui}</strong>
      <span class="quoi">${quoi}</span>
      ${via ? html`<span class="via">${via}</span>` : nothing}
    </li>`;
  }

  private _journal() {
    const t = textes.parametres.assistants;
    const journal = this._infos?.journal ?? [];
    const montre = this._tout ? journal : journal.slice(0, JOURNAL_COURT);
    return html`<section class="section-assistants" aria-labelledby="kf-assistants-journal">
      <div class="tete-journal-assistants">
        <h3 id="kf-assistants-journal" class="sous-titre-param">${t.journal}</h3>
        <span class="mention">${t.journalMention}</span>
      </div>
      ${journal.length
        ? html`<ol class="journal-assistants">
            ${montre.map((g) => this._ligne(g))}
          </ol>`
        : html`<p class="aide">${t.journalVide}</p>`}
      ${journal.length > JOURNAL_COURT
        ? html`<button type="button" class="lien voir-journal" @click=${() => (this._tout = !this._tout)}>
            ${this._tout ? t.voirMoins : t.voir100}
          </button>`
        : nothing}
      <p class="aide">${t.journalAide}</p>
    </section>`;
  }

  private _resume(r: ReglagesAssistants): string {
    const t = textes.parametres.assistants;
    return r.actif ? t.resume(r.mode === "agir", r.comptes.length) : t.resumeEteint;
  }

  override render() {
    const r = this.ctx.etat.assistants;
    if (!r) return nothing;
    const t = textes.parametres.assistants;
    const p = this.ctx.panneaux;
    const id = "param:assistants";
    return html`<section class="carte-param assistants${classeRepliable(p, id)}" aria-labelledby="kf-param-assistants">
      ${teteRepliable(p, {
        id,
        classe: "tete-param",
        titreId: "kf-param-assistants",
        titre: t.titre,
        resume: this._resume(r),
        erreur: this._erreur !== null,
      })}
      ${contenuRepliable(
        p,
        id,
        html`<div class="contenu-assistants">
          <p class="aide">${t.intro}</p>
          ${this._interrupteur(
            t.autoriser,
            r.actif,
            "actif",
            html`<span class="tag-nouveau">${t.nouveau}</span> ${t.aideAutoriser}`,
          )}
          ${this._erreur ? html`<div class="bandeau erreur" role="alert">${this._erreur}</div>` : nothing}
          ${this._erreurLecture
            ? html`<p class="etat-mcp alerte" role="alert">
                ${t.erreurLecture}
                <button type="button" class="lien" @click=${() => void this.relire()}>${t.reessayer}</button>
              </p>`
            : nothing}
          ${r.actif
            ? html`${this._modes(r)} ${this._qui(r)} ${this._recoit(r)} ${this._brancher(r)} ${this._journal()}`
            : html`<p class="aide eteint-assistants">${t.eteintExplication}</p>`}
        </div>`,
      )}
    </section>`;
  }
}

definir("kf-param-assistants", KfParamAssistants);
