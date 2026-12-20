/**
 * P3-l : styles de « Filtrer » (maquettes FiltresBureau, FiltresMobile et
 * PanneauxMobile). Couleurs mêlées à celles du thème : lisibles en clair
 * comme en sombre. Absents de la carte murale, qui ne filtre pas.
 */
import { css } from "lit";

export const stylesFiltres = css`
  :host {
    --kf-filtre-fond: color-mix(in srgb, var(--kf-primaire) 12%, var(--kf-surface));
    --kf-filtre-bord: color-mix(in srgb, var(--kf-primaire) 75%, var(--kf-texte));
    --kf-filtre-lien: color-mix(in srgb, var(--kf-primaire) 50%, var(--kf-texte));
  }
  /* Bouton, compteur, panneau et puces sont placés par la barre qui les contient. */
  kf-filtres {
    display: contents;
  }
  .bouton-filtrer {
    display: inline-flex;
    align-items: center;
    gap: 7px;
    min-height: 44px;
    margin-left: auto;
    padding: 0 14px;
    border: 1px solid var(--kf-bordure);
    border-radius: 10px;
    background: var(--kf-surface);
    color: var(--kf-texte);
    font-size: 14px;
    font-weight: 700;
    white-space: nowrap;
  }
  .bouton-filtrer.actif {
    border-color: var(--kf-filtre-bord);
    background: var(--kf-filtre-fond);
  }
  .bouton-filtrer svg,
  .puce-active svg {
    flex: none;
  }
  .bouton-filtrer[aria-expanded="true"] .chevron-filtrer {
    transform: rotate(180deg);
  }
  kf-filtres .compteur {
    margin-left: 0;
  }
  /* Vide, il reste une zone d'annonce, mais ne décale plus le bouton. */
  kf-filtres .compteur:empty {
    position: absolute;
  }
  /* Le bouton seul sur son rang : pas de cadre vide autour. */
  .rang-filtrer:not(:has(.panneau-filtres, .puces-actives)) {
    padding: 0;
    border-color: transparent;
    background: transparent;
  }
  .panneau-filtres {
    flex: 1 1 100%;
    display: flex;
    flex-wrap: wrap;
    gap: 12px 28px;
    padding-top: 12px;
    border-top: 1px solid var(--kf-bordure);
  }
  .critere {
    display: flex;
    flex-direction: column;
    gap: 6px;
    min-width: 0;
  }
  .puces-actives {
    flex: 1 1 100%;
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px;
  }
  .puce-active {
    max-width: 100%;
    border-color: var(--kf-filtre-bord);
    background: var(--kf-filtre-fond);
    color: var(--kf-texte);
    font-weight: 700;
  }
  .nom-puce {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .lien-filtres {
    min-height: 44px;
    padding: 0 8px;
    border: 0;
    background: transparent;
    color: var(--kf-filtre-lien);
    font-size: 14px;
    font-weight: 700;
  }
  .vide-filtres {
    flex: 1 1 100%;
    margin: 0;
    font-weight: 600;
  }

  /* Téléphone : le bouton à droite du titre, le compteur et les puces dessous. */
  .rang-filtrer-mobile {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0 12px;
  }
  .rang-filtrer-mobile .titre-mes-taches {
    flex: 1;
    min-width: 0;
  }
  .rang-filtrer-mobile .compteur {
    flex: 1;
    order: -1;
    font-size: 14px;
  }
  .rang-filtrer-mobile.avec-titre .compteur {
    flex: 1 1 100%;
    order: 0;
    margin-top: 4px;
  }
  .rang-filtrer-mobile .puces-actives {
    gap: 8px;
    margin-top: 8px;
  }
  .rang-filtrer-mobile .lien-filtres {
    padding: 0 4px;
  }
  .liste-mobile .vide .lien-filtres {
    display: block;
    margin: 4px auto 0;
  }

  /* Téléphone : feuille du bas, pied fixe, corps qui défile. */
  dialog.feuille-filtres {
    position: fixed;
    inset: auto 0 0;
    width: 100%;
    max-width: none;
    max-height: calc(100dvh - 48px);
    margin: 0;
    border: 0;
    border-radius: 20px 20px 0 0;
    overflow: hidden;
    box-shadow: 0 -8px 24px rgba(20, 32, 48, 0.2);
  }
  .cadre-feuille-filtres {
    display: flex;
    flex-direction: column;
    max-height: calc(100dvh - 48px);
  }
  .tete-filtres {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 10px 16px 6px;
  }
  .tete-filtres h2 {
    flex: 1;
    min-width: 0;
    margin: 0;
    font-size: 20px;
    overflow-wrap: anywhere;
  }
  .tete-filtres h2:focus {
    outline: none;
  }
  .corps-filtres {
    flex: 1;
    min-height: 0;
    overflow-y: auto;
    display: flex;
    flex-direction: column;
    gap: 12px;
    padding: 4px 16px 12px;
  }
  .corps-filtres > * {
    flex: none;
  }
  .corps-filtres .recherche input {
    flex: 1;
    width: auto;
    min-width: 0;
    font-size: 16px;
  }
  .corps-filtres .etiquette-filtre {
    font-size: 13px;
    letter-spacing: 0;
    text-transform: none;
  }
  .corps-filtres .groupe-puces {
    gap: 8px;
  }
  .corps-filtres .puce {
    padding: 0 14px;
    font-size: 14px;
  }
  .corps-filtres .puce[aria-pressed="true"] {
    border-color: var(--kf-filtre-bord);
  }
  .pied-filtres {
    padding: 12px 16px max(18px, env(safe-area-inset-bottom));
    border-top: 1px solid var(--kf-bordure);
  }
  .voir-filtres {
    width: 100%;
    min-height: 50px;
    border-radius: 14px;
    font-size: 16px;
  }
`;
