import { html, nothing } from "lit";
import type { TemplateResult } from "lit";
import { definir } from "../definir.ts";
import type { Bloc, EnLigne } from "../etat/markdown.ts";
import { analyserMarkdown } from "../etat/markdown.ts";
import { textes } from "../textes.ts";
import { ElementLeger } from "./element-leger.ts";

function enLigne(noeuds: readonly EnLigne[]): TemplateResult {
  return html`${noeuds.map((n) => {
    switch (n.t) {
      case "texte":
        return n.v;
      case "saut":
        return html`<br />`;
      case "gras":
        return html`<strong>${enLigne(n.enfants)}</strong>`;
      case "italique":
        return html`<em>${enLigne(n.enfants)}</em>`;
      case "code":
        return html`<code>${n.v}</code>`;
      case "lien":
        // href toujours en https:// (analyseur) ; nouvel onglet, sans référent.
        return html`<a href=${n.href} target="_blank" rel="noopener noreferrer">${enLigne(n.enfants)}</a>`;
    }
  })}`;
}

function bloc(b: Bloc): TemplateResult {
  switch (b.t) {
    case "paragraphe":
      return html`<p>${enLigne(b.enfants)}</p>`;
    case "titre":
      return html`<p class="md-titre md-titre-${b.niveau}"><strong>${enLigne(b.enfants)}</strong></p>`;
    case "liste": {
      const elements = b.elements.map(
        (e) => html`<li class=${e.coche === null ? "" : "case"}>
          ${e.coche === null
            ? nothing
            : html`<span class="md-case" role="img" aria-label=${e.coche ? textes.markdown.coche : textes.markdown.nonCoche}
                >${e.coche ? "☑" : "☐"}</span
              >`}${enLigne(e.enfants)}
        </li>`,
      );
      return b.ordonnee ? html`<ol>${elements}</ol>` : html`<ul>${elements}</ul>`;
    }
  }
}

/** Description en markdown (sous-ensemble sûr, rendu en gabarits Lit). */
export class KfMarkdown extends ElementLeger {
  static override properties = {
    texte: { type: String },
  };

  declare texte: string;

  constructor() {
    super();
    this.texte = "";
  }

  override render() {
    return html`<div class="markdown">${analyserMarkdown(this.texte ?? "").map(bloc)}</div>`;
  }
}

definir("kf-markdown", KfMarkdown);
