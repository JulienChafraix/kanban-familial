/**
 * Styles propres à la carte Lovelace (lot P3-c, analyse 3.6) : l'hôte sans
 * fond propre, la ha-card sur toute la hauteur, l'en-tête fixe et le contenu
 * qui défile, la taille compacte, la pause des animations quand la carte est
 * cachée, les écrans pleins en dialogue. Uniquement des variables du thème de
 * HA, comme le panneau (theme.ts et theme-enfants.ts s'appliquent aussi).
 */
import { css } from "lit";

export const stylesCarte = css`
  :host {
    /* Pas de fond propre : celui de la carte du tableau de bord. */
    --kf-fond: var(--ha-card-background, var(--card-background-color, #ffffff));
    display: block;
    height: 100%;
    min-height: 0;
    background: transparent;
  }
  ha-card {
    display: flex;
    flex-direction: column;
    height: 100%;
    min-height: 0;
    overflow: hidden;
    border-radius: var(--ha-card-border-radius, 12px);
    background: var(--ha-card-background, var(--card-background-color, #ffffff));
    color: var(--kf-texte);
  }
  /* Démonstration (ha-card non défini) : les mêmes règles la dessinent. */
  ha-card:not(:defined) {
    border: var(--ha-card-border-width, 1px) solid var(--ha-card-border-color, var(--kf-bordure));
    box-shadow: var(--ha-card-box-shadow, none);
  }
  .panneau.carte-murale {
    flex: 1;
    min-height: 0;
    gap: 10px;
    padding: 12px 14px;
    background: transparent;
  }
  .panneau.carte-murale.mode-enfants {
    background: color-mix(in srgb, var(--kf-primaire) 6%, var(--kf-fond));
  }
  .carte-murale > kf-entete,
  .carte-murale > .bandeau {
    flex: none;
  }
  /* Le contenu défile à l'intérieur de la carte (et le glisser le fait défiler). */
  .carte-murale > .contenu {
    flex: 1;
    min-height: 0;
    overflow: auto;
    overscroll-behavior: contain;
  }
  .carte-murale .entete h1 {
    font-size: 22px;
  }
  .lien-panneau,
  .lien-edition {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    text-decoration: none;
  }
  .lien-panneau .icone-lien {
    display: inline-flex;
  }
  .bandeau.apercu-editeur {
    font-weight: 600;
  }

  /* Taille compacte (3.6.5) */
  .compacte.carte-murale {
    gap: 6px;
    padding: 6px 8px;
    font-size: 13px;
  }
  .compacte .entete {
    gap: 6px 10px;
  }
  .compacte .entete h1 {
    font-size: 18px;
  }
  .compacte .contenu,
  .compacte kf-vue-projet,
  .compacte kf-vue-personne,
  .compacte kf-mobile {
    gap: 7px;
  }
  .compacte .carte {
    gap: 4px;
    padding: 6px 8px;
    font-size: 13px;
  }
  .compacte .carte .mention {
    display: none;
  }
  .compacte .carte .avatar {
    width: 20px !important;
    height: 20px !important;
    font-size: 9px !important;
  }
  .compacte .colonne {
    gap: 6px;
    padding: 6px;
  }
  /* Mode enfants compact : pictos de 40 px, avatars de couloir de 56 px ;
     les cibles gardent 48 × 48 px (règle de theme-enfants.ts). */
  .compacte .picto-enfant {
    width: 40px;
    height: 40px;
    border-radius: 12px;
    font-size: 24px;
    --mdc-icon-size: 24px;
  }
  .compacte .tete-couloir-enfant .avatar {
    width: 56px !important;
    height: 56px !important;
  }
  .compacte .entete-enfants h1 {
    font-size: 22px;
  }

  /* Cachée (hors de l'écran ou page cachée) : animations en pause. */
  :host([data-cachee]) *,
  :host([data-cachee]) *::before,
  :host([data-cachee]) *::after {
    animation-play-state: paused !important;
  }

  /* « J'ai une idée » et « Mes étoiles » : dialogue plein écran, au-dessus
     du tableau de bord (couche supérieure). */
  dialog.ecran-plein-carte {
    width: 100vw;
    max-width: 100vw;
    height: 100dvh;
    max-height: 100dvh;
    margin: 0;
    padding: 0;
    border: 0;
    border-radius: 0;
    background: var(--kf-fond);
  }
  dialog.ecran-plein-carte > .panneau {
    min-height: 100%;
    background: color-mix(in srgb, var(--kf-primaire) 6%, var(--primary-background-color, #f3f5f8));
  }
`;
