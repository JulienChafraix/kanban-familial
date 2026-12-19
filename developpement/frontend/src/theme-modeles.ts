/**
 * P3-e : styles des modèles de tâches (maquettes ModelesMobile et
 * ParametresModeles). Couleurs, rayons et hauteurs en variables ; repli sur
 * les valeurs des maquettes.
 */
import { css } from "lit";

export const stylesModeles = css`
  :host {
    --kf-modele-bleu: var(--primary-color, #1f62c4);
    --kf-modele-voile: rgba(15, 23, 42, 0.38);
    --kf-modele-filet: #eef1f5;
    --kf-modele-message: #17212c;
    --kf-modele-action: #93c5fd;
    /* Fonds mêlés à celui du thème : le texte du thème y reste lisible, en clair comme en sombre. */
    --kf-modele-encadre: color-mix(in srgb, #3b82f6 5%, var(--kf-surface));
    --kf-modele-encadre-bord: #c7d7f2;
    --kf-modele-segments: var(--kf-surface-2);
    /* Encadré « En clair » et modèle ouvert : fond mêlé à celui du thème, lisible aussi en thème sombre. */
    --kf-modele-clair: color-mix(in srgb, #3b82f6 10%, var(--kf-surface));
    --kf-modele-cree: color-mix(in srgb, #3b82f6 5%, var(--kf-surface));
    --kf-modele-cree-bord: #9ec0ef;
    --kf-modele-danger: color-mix(in srgb, #a8203f 50%, var(--kf-texte));
    --kf-modele-danger-bord: #f0c4cf;
    --kf-modele-bouton-bas: 52px;
    --kf-modele-ligne: 56px;
  }

  /* Titres qui reçoivent le focus à l'ouverture : pas d'anneau (ce ne sont pas des commandes). */
  .titre-feuille:focus,
  .titre-choisir:focus,
  .page-modeles h1:focus,
  #kf-fiche-modele-titre:focus {
    outline: none;
  }

  /* Boutons « Modèles » (en-tête) et paire du bas (téléphone) */
  .bouton-modeles-entete,
  .bouton-modeles {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    border: 1.5px solid var(--kf-modele-bleu);
    background: var(--kf-surface);
    color: var(--kf-modele-bleu);
    font-weight: 700;
  }
  .boutons-bas {
    position: fixed;
    right: 16px;
    bottom: max(20px, env(safe-area-inset-bottom));
    z-index: 800;
    display: flex;
    gap: 10px;
  }
  /* La dernière carte peut remonter au-dessus des boutons du bas. */
  .etroit .liste-mobile {
    padding-bottom: 160px;
  }
  .boutons-bas button {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    min-height: var(--kf-modele-bouton-bas);
    padding: 0 18px;
    border-radius: 16px;
    font-size: 16px;
    font-weight: 700;
    box-shadow: 0 6px 18px rgba(20, 32, 48, 0.22);
  }
  .boutons-bas .bouton-nouveau {
    border: 0;
    background: var(--kf-modele-bleu);
    color: var(--kf-sur-primaire);
  }

  /* Feuille « Ajouter depuis un modèle » */
  .voile-modeles {
    position: fixed;
    inset: 0;
    z-index: 950;
    background: var(--kf-modele-voile);
  }
  .voile-modeles.transparent {
    background: transparent;
  }
  .feuille-modeles {
    position: fixed;
    z-index: 960;
    display: flex;
    flex-direction: column;
    gap: 8px;
    max-height: calc(100dvh - 48px);
    overflow-y: auto;
    padding: 12px 16px 20px;
    background: var(--kf-surface);
    color: var(--kf-texte);
    box-shadow: 0 -8px 30px rgba(20, 32, 48, 0.25);
  }
  .feuille-bas {
    left: 0;
    right: 0;
    bottom: 0;
    border-radius: 20px 20px 0 0;
    padding-bottom: max(20px, env(safe-area-inset-bottom));
  }
  .dialogue-modeles {
    top: 64px;
    right: 24px;
    width: min(440px, calc(100vw - 32px));
    border-radius: 16px;
    box-shadow: 0 12px 40px rgba(20, 32, 48, 0.25);
  }
  .poignee-feuille {
    align-self: center;
    width: 40px;
    height: 5px;
    border-radius: 3px;
    background: #cfd6de;
  }
  .tete-feuille {
    display: flex;
    align-items: center;
    gap: 12px;
  }
  .titre-feuille {
    flex: 1;
    margin: 0;
    font-size: 20px;
  }
  .gerer-modeles {
    min-height: 44px;
    font-weight: 600;
  }
  .fermer-invisible {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
    border: 0;
    padding: 0;
  }
  .consigne-modeles {
    margin: 0;
    color: var(--kf-texte-2);
    font-size: 14px;
  }
  .liste-modeles {
    list-style: none;
    margin: 0;
    padding: 0;
  }
  .ligne-modele {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 6px 0;
    border-top: 1px solid var(--kf-modele-filet);
  }
  .ligne-modele:first-child {
    border-top: 0;
  }
  .ligne-modele.grisee {
    opacity: 0.55;
  }
  .appliquer-modele,
  .choisir-param-modele {
    flex: 1;
    min-width: 0;
    display: flex;
    align-items: center;
    gap: 12px;
    min-height: var(--kf-modele-ligne);
    padding: 6px 4px;
    border: 0;
    border-radius: 12px;
    background: transparent;
    text-align: left;
    cursor: pointer;
  }
  .vignette-modele {
    flex: none;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    border-radius: 12px;
    font-size: 22px;
  }
  .textes-modele {
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 2px;
  }
  .nom-modele {
    font-size: 16px;
    font-weight: 700;
  }
  .resume-modele {
    font-size: 13px;
    color: var(--kf-texte-2);
  }
  .avertissement-modele {
    font-size: 13px;
    color: color-mix(in srgb, var(--kf-alerte) 50%, var(--kf-texte));
  }
  .choisir-modele {
    flex: none;
    min-height: 44px;
    padding: 0 14px;
    border: 1.5px solid var(--kf-bordure);
    border-radius: 12px;
    background: var(--kf-surface);
    font-weight: 600;
  }
  .feuille-vide {
    padding: 12px 0;
    color: var(--kf-texte-2);
  }

  /* « Choisir… » */
  .encadre-choisir {
    display: flex;
    flex-direction: column;
    gap: 10px;
    padding: 14px;
    border: 1px solid var(--kf-modele-encadre-bord);
    border-radius: 14px;
    background: var(--kf-modele-encadre);
  }
  .titre-choisir {
    margin: 0;
    font-size: 17px;
  }
  .intitule-choisir {
    font-size: 13px;
    font-weight: 700;
    color: var(--kf-texte-2);
  }
  .pour-groupe {
    margin: 0;
  }
  .puces-membres {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }
  .puce-membre {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    min-height: 44px;
    padding: 4px 14px 4px 6px;
    border: 2px solid #d7dde5;
    border-radius: 999px;
    background: var(--kf-surface);
    font-weight: 600;
  }
  .puce-membre[aria-pressed="true"] {
    border-color: var(--couleur-membre, var(--kf-modele-bleu));
  }
  .segments {
    display: flex;
    gap: 4px;
    padding: 4px;
    border-radius: 12px;
    background: var(--kf-modele-segments);
  }
  .segments .segment {
    flex: 1;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    padding: 0 6px;
    color: var(--kf-texte);
    min-height: 44px;
    border: 0;
    border-radius: 9px;
    background: transparent;
    font-weight: 600;
  }
  .segments .segment[aria-checked="true"] {
    background: var(--kf-surface);
    font-weight: 700;
    box-shadow: 0 1px 3px rgba(20, 32, 48, 0.15);
  }
  .actions-choisir {
    display: flex;
    gap: 10px;
  }
  .actions-choisir .retour-choisir {
    flex: 1;
    min-height: 48px;
  }
  .actions-choisir .creer-choisi {
    flex: 2;
    min-height: 48px;
  }
  .actions-choisir .creer-choisi[aria-disabled="true"] {
    opacity: 0.5;
    cursor: not-allowed;
  }

  /* Message d'information et « Annuler » */
  .notifications-info {
    position: fixed;
    left: 50%;
    bottom: 24px;
    z-index: 900;
    transform: translateX(-50%);
    width: min(520px, calc(100vw - 32px));
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  .etroit .notifications-info {
    left: 16px;
    right: 16px;
    bottom: 92px;
    width: auto;
    transform: none;
  }
  .notification.info {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 12px 14px 12px 16px;
    border: 0;
    border-radius: 14px;
    background: var(--kf-modele-message);
    color: #ffffff;
    font-size: 14px;
    box-shadow: 0 10px 30px rgba(15, 23, 42, 0.35);
  }
  .notification.info .bouton-icone {
    flex: none;
    border-color: rgba(255, 255, 255, 0.35);
    background: transparent;
    color: #ffffff;
  }
  .action-notification {
    flex: none;
    min-height: 44px;
    padding: 0 10px;
    border: 0;
    background: transparent;
    color: var(--kf-modele-action);
    font-weight: 700;
  }

  /* Cartes créées à l'instant */
  .carte.depuis-modele {
    background: var(--kf-modele-cree);
    border-color: var(--kf-modele-cree-bord);
  }
  .pastille-modele {
    margin-left: 6px;
    padding: 1px 8px;
    border-radius: 999px;
    background: #dbe8fb;
    color: #174a94;
    font-size: 11px;
    font-weight: 700;
  }

  /* Paramètres › Modèles de tâches */
  .ligne-nav-modeles {
    display: flex;
    align-items: center;
    gap: 12px;
    width: 100%;
    min-height: 56px;
    text-align: left;
    cursor: pointer;
  }
  .ligne-nav-modeles .titre-nav {
    flex: 1;
    font-size: 16px;
    font-weight: 700;
  }
  .ligne-nav-modeles .chevron {
    font-size: 22px;
    color: var(--kf-texte-2);
  }
  .page-modeles {
    display: flex;
    flex-direction: column;
    gap: 14px;
    max-width: 760px;
  }
  .fil-param {
    display: flex;
    align-items: center;
    gap: 6px;
    color: var(--kf-texte-2);
  }
  .page-modeles h1 {
    margin: 0;
    font-size: 28px;
  }
  .intro-modeles {
    margin: 0;
    color: var(--kf-texte-2);
  }
  .liste-modeles-param {
    border-radius: 16px;
  }
  .liste-param-modeles,
  .liste-archives-modeles {
    list-style: none;
    margin: 0;
    padding: 0;
  }
  .ligne-param-modele {
    display: flex;
    align-items: center;
    gap: 6px;
    padding: 4px 0;
    border-top: 1px solid var(--kf-modele-filet);
  }
  .ligne-param-modele:first-child {
    border-top: 0;
  }
  .ligne-param-modele.courante .choisir-param-modele {
    box-shadow: inset 0 0 0 2px var(--kf-modele-bleu);
    background: var(--kf-modele-clair);
  }
  .ligne-param-modele.glissee {
    opacity: 0.6;
  }
  .ligne-param-modele.archivee {
    opacity: 0.6;
  }
  .choisir-param-modele {
    min-height: 52px;
  }
  .poignee-modele {
    flex: none;
    width: 44px;
    height: 44px;
    border: 0;
    border-radius: 10px;
    background: transparent;
    color: var(--kf-texte-2);
    cursor: grab;
    touch-action: none;
  }
  .nouveau-modele {
    width: 100%;
    min-height: 48px;
    margin-top: 8px;
    border: 1.5px dashed var(--kf-bordure);
    border-radius: 12px;
    background: transparent;
    color: var(--kf-modele-bleu);
    font-weight: 700;
  }
  .archives-modeles summary {
    min-height: 44px;
    padding: 10px 0;
    cursor: pointer;
    color: var(--kf-texte-2);
  }

  /* Fiche du modèle */
  .fiche-modele-form {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }
  .fiche-modele-form h2 {
    margin: 0;
  }
  .ligne-titre-modele {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }
  .segments-modele button {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    min-height: 52px;
  }
  .aide-segment {
    font-size: 12px;
    font-weight: 400;
    color: var(--kf-texte-2);
  }
  .grille-modele {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 12px;
  }
  .sous-champ {
    margin-top: 6px;
  }
  .etiquettes-modele {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    align-items: center;
  }
  .retirer-etiquette {
    min-width: 28px;
    min-height: 28px;
    border: 0;
    background: transparent;
  }
  .encadre-clair,
  .encadre-ha {
    padding: 12px 14px;
    border-radius: 12px;
    background: var(--kf-modele-clair);
  }
  .encadre-ha {
    background: var(--kf-surface-2);
  }
  .encadre-clair p,
  .encadre-ha p {
    margin: 4px 0 0;
  }
  .entite-bouton {
    font-size: 13px;
    overflow-wrap: anywhere;
  }
  .actions-modele {
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
    padding-top: 12px;
    border-top: 1px solid var(--kf-bordure);
  }
  .actions-modele .espace {
    flex: 1;
  }
  .supprimer-modele {
    color: var(--kf-modele-danger);
    border-color: var(--kf-modele-danger-bord);
  }
  .dialogue-fiche-modele {
    position: fixed;
    top: 50%;
    left: 50%;
    transform: translate(-50%, -50%);
    margin: 0;
    border: 0;
    color: var(--kf-texte);
    width: min(680px, calc(100vw - 24px));
    max-height: calc(100dvh - 24px);
    overflow-y: auto;
    padding: 20px;
    border-radius: 16px;
    background: var(--kf-surface);
    box-shadow: 0 12px 40px rgba(20, 32, 48, 0.3);
  }
  @media (max-width: 600px) {
    .grille-modele {
      grid-template-columns: 1fr;
    }
  }
  .dialogue-fiche-modele::backdrop {
    background: var(--kf-modele-voile);
  }
`;
