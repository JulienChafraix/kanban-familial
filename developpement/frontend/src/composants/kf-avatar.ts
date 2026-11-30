import { html } from "lit";
import { styleMap } from "lit/directives/style-map.js";
import type { Membre } from "../api/types.ts";
import { definir } from "../definir.ts";
import { urlAvatarKawaii } from "../donnees/avatars.ts";
import { couleurSure } from "../theme.ts";
import { ElementLeger } from "./element-leger.ts";
import "./kf-icone.ts";

/** Seules ces URL d'image sont acceptées (même règle que models.py). */
const RE_AVATAR_URL = /^(?:https:\/\/|\/local\/|\/api\/image\/)[^\s"'<>\\()]+$/;

export function initiales(prenom: string): string {
  const mots = prenom.trim().split(/\s+/).filter(Boolean);
  return mots
    .slice(0, 2)
    .map((m) => [...m][0]?.toUpperCase() ?? "")
    .join("");
}

/**
 * Avatar d'un membre : avatar kawaii (P3-b), image, icône mdi, ou initiales
 * sur sa couleur. Le cercle prend toujours la couleur du membre.
 */
export class KfAvatar extends ElementLeger {
  static override properties = {
    membre: { attribute: false },
    taille: { type: Number },
    pointille: { type: Boolean },
    texte: { type: String },
  };

  declare membre: Membre | null | undefined;
  declare taille: number;
  declare pointille: boolean;
  /** Texte à afficher sans membre (groupe à prendre). */
  declare texte: string;

  constructor() {
    super();
    this.membre = null;
    this.taille = 28;
    this.pointille = false;
    this.texte = "";
  }

  override render() {
    const m = this.membre;
    const taille = `${this.taille}px`;
    const police = `${Math.max(10, Math.round(this.taille * 0.38))}px`;
    if (!m) {
      return html`<span
        class="avatar ${this.pointille ? "pointille" : ""}"
        style=${styleMap({ width: taille, height: taille, fontSize: police })}
        aria-hidden="true"
        >${this.texte}</span
      >`;
    }
    const couleur = couleurSure(m.couleur);
    const style = styleMap({
      width: taille,
      height: taille,
      fontSize: police,
      background: `color-mix(in srgb, ${couleur} 22%, var(--kf-surface))`,
      boxShadow: `0 0 0 1.5px ${couleur}`,
      color: "var(--kf-texte)",
    });
    const avatar = m.avatar ?? "";
    // P3-b : l'avatar kawaii d'abord, s'il est connu du catalogue.
    const kawaii = urlAvatarKawaii(m.avatar_kawaii);
    let contenu;
    if (kawaii) {
      contenu = html`<img class="kawaii-img" src=${kawaii} alt="" />`;
    } else if (RE_AVATAR_URL.test(avatar) && !avatar.split(/[?#]/)[0].split("/").includes("..")) {
      contenu = html`<img src=${avatar} alt="" loading="lazy" />`;
    } else if (avatar.startsWith("mdi:")) {
      contenu = html`<kf-icone .icone=${avatar} .repli=${initiales(m.prenom)}></kf-icone>`;
    } else {
      contenu = initiales(m.prenom);
    }
    return html`<span class="avatar" style=${style} title=${m.prenom} aria-hidden="true"
      >${contenu}</span
    >`;
  }
}

definir("kf-avatar", KfAvatar);
